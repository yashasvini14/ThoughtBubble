import OpenAI from "openai";
import { getEmbedding } from "@/lib/embeddings";
import { milvusService } from "@/lib/milvus/client";
import { zepMemoryService } from "@/lib/zep/client";
import { repository } from "@/lib/database";

export interface CitationItem {
  chunkId: string;
  sourceId: string;
  sourceTitle: string;
  pageNumber?: number;
  timestampSec?: number;
  sourceUrl?: string;
  excerpt: string;
}

export interface RagResponse {
  answer: string;
  citations: CitationItem[];
}

const openRouterKey = process.env.OPENROUTER_API_KEY;
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "nvidia/llama-3.1-nemotron-ultra-253b-v1:free";

let openRouterClient: OpenAI | null = null;
if (openRouterKey && !openRouterKey.includes("placeholder")) {
  openRouterClient = new OpenAI({
    apiKey: openRouterKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://thoughtbubble.ai",
      "X-Title": "ThoughtBubble AI Research Platform",
    },
  });
}

export async function executeRagChat({
  notebookId,
  sessionId,
  userMessage,
  sourceIds,
  userId = "user_demo",
}: {
  notebookId: string;
  sessionId: string;
  userMessage: string;
  sourceIds?: string[];
  userId?: string;
}): Promise<RagResponse> {
  // 1. Generate query vector
  const queryVector = await getEmbedding(userMessage);

  // 2. Semantic search in Milvus (scoped by notebook and optionally selected sources)
  const retrievedChunks = await milvusService.searchSimilarChunks({
    notebookId,
    queryVector,
    sourceIds: sourceIds && sourceIds.length > 0 ? sourceIds : undefined,
    topK: 4,
  });

  // 3. Fetch conversational memory from Zep
  const memoryContext = await zepMemoryService.getSessionContext(sessionId);

  // 4. Check if query is conversational meta-inquiry (e.g. "what did we discuss earlier?")
  const isMetaInquiry =
    /earlier|previously|history|prior|what did we discuss|what was my last|which documents|explain the earlier/i.test(
      userMessage
    );

  // 5. Construct verified citations strictly from retrieved chunks
  const citations: CitationItem[] = isMetaInquiry
    ? []
    : retrievedChunks.map((chunk) => ({
        chunkId: chunk.chunk_id,
        sourceId: chunk.source_id,
        sourceTitle: chunk.source_title,
        pageNumber: chunk.page_number,
        timestampSec: chunk.timestamp_sec,
        sourceUrl: chunk.source_url,
        excerpt: chunk.content.slice(0, 280) + (chunk.content.length > 280 ? "..." : ""),
      }));

  // 6. Build grounded prompt
  const contextPassages = retrievedChunks
    .map(
      (c, idx) =>
        `[Source ${idx + 1}: ${c.source_title} (Page ${c.page_number || 1}${
          c.timestamp_sec !== undefined ? `, ${c.timestamp_sec}s` : ""
        })]\n${c.content}`
    )
    .join("\n\n");

  const conversationHistory = memoryContext.recentTurns
    .map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content}`)
    .join("\n");

  const systemPrompt = `You are ThoughtBubble's Research Intelligence Assistant, an expert research partner modeled on deep document-grounded analysis.
You provide precise, evidence-grounded answers backed by traceable citations.

CRITICAL RULES:
1. Base your knowledge strictly on the PROVIDED SOURCES below and conversational memory.
2. If evidence is not in the sources or memory, state clearly: "Based on your uploaded documents, there is insufficient evidence to address this question." Do not fabricate or invent citations.
3. When referencing information, cite the corresponding source in brackets, e.g. [Source 1, Page 2].
4. For conversational follow-ups (e.g. "what did we discuss earlier?"), reference the previous conversation history provided.

CONVERSATIONAL MEMORY SUMMARY:
${memoryContext.summary || "No prior conversation summary."}

RECENT CONVERSATION HISTORY:
${conversationHistory || "Beginning of session."}

RELEVANT RETRIEVED SOURCES:
${contextPassages || "No matching document passages found."}`;

  let answer = "";

  if (openRouterClient) {
    try {
      const completion = await openRouterClient.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.2,
      });

      answer = completion.choices[0]?.message?.content || "";
    } catch (err: any) {
      console.warn("OpenRouter invocation notice, falling back to synthesis engine:", err?.message);
    }
  }

  // Deterministic grounded synthesis fallback when OpenRouter key is absent/unavailable
  if (!answer) {
    if (isMetaInquiry) {
      if (memoryContext.recentTurns.length > 0) {
        const priorUserTurns = memoryContext.recentTurns.filter((t) => t.role === "user");
        const lastUserTurn = priorUserTurns[priorUserTurns.length - 1];
        const sourcesCited = Array.from(
          new Set(
            memoryContext.recentTurns.flatMap((t) => t.metadata?.sourcesUsed || [])
          )
        );
        answer = `From your Zep conversational memory: ${memoryContext.summary} Your previous query was: "${
          lastUserTurn ? lastUserTurn.content : "exploring document intelligence"
        }".${
          sourcesCited.length > 0
            ? ` Sources referenced in our discussion: ${sourcesCited.join(", ")}.`
            : ""
        }`;
      } else {
        answer =
          "This is the start of our current research session. You have not asked any prior questions in this notebook yet.";
      }
    } else if (retrievedChunks.length > 0 && retrievedChunks[0].score > 0.02) {
      const topMatch = retrievedChunks[0];
      const secondary = retrievedChunks[1] && retrievedChunks[1].score > 0.05 ? retrievedChunks[1] : null;
      answer = `Based on **${topMatch.source_title}** [Source 1, Page ${topMatch.page_number || 1}]:\n\n${
        topMatch.content
      }${
        secondary
          ? `\n\nAdditional supporting context from **${secondary.source_title}** [Source 2, Page ${
              secondary.page_number || 1
            }]:\n${secondary.content.slice(0, 280)}...`
          : ""
      }\n\nThis evidence is grounded directly in your indexed sources and traceable through the citation badges below.`;
    } else {
      answer = `Based on your uploaded documents, there is insufficient evidence to answer "${userMessage}". Try uploading a relevant source or selecting additional sources in the notebook drawer.`;
    }
  }

  // 7. Save user and assistant turns to Zep and relational repository
  await zepMemoryService.addMemoryTurn(sessionId, {
    role: "user",
    content: userMessage,
  });

  await zepMemoryService.addMemoryTurn(sessionId, {
    role: "assistant",
    content: answer,
    metadata: {
      sourcesUsed: citations.map((c) => c.sourceTitle),
      citationsCount: citations.length,
    },
  });

  await repository.createMessage({
    id: `msg_u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    notebookId,
    userId,
    role: "user",
    content: userMessage,
  });

  await repository.createMessage({
    id: `msg_a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    notebookId,
    userId,
    role: "assistant",
    content: answer,
    citations,
  });

  return {
    answer,
    citations,
  };
}
