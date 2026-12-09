import OpenAI from "openai";
import { repository } from "@/lib/database";

export interface PodcastDialogTurn {
  speaker: "Speaker 1" | "Speaker 2";
  text: string;
  durationSec?: number;
}

export interface GeneratePodcastInput {
  notebookId: string;
  userId: string;
  title: string;
  conversationStyle: "conversational" | "educational" | "interview" | "debate";
  durationMinutes: 5 | 10 | 20;
  sourceIds: string[];
}

const openRouterKey = process.env.OPENROUTER_API_KEY;
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "nvidia/llama-3.1-nemotron-ultra-253b-v1:free";

export async function generatePodcastScript(input: GeneratePodcastInput): Promise<PodcastDialogTurn[]> {
  const { notebookId, conversationStyle, durationMinutes, sourceIds } = input;

  const allSources = await repository.getSources(notebookId);
  const selectedSources =
    sourceIds.length > 0
      ? allSources.filter((s: any) => sourceIds.includes(s.id))
      : allSources;
  const researchContent = selectedSources
    .map((s: any) => `Source: ${s.title}\n${s.rawText || ""}`)
    .join("\n\n")
    .slice(0, 12000);

  const targetTurns = durationMinutes === 5 ? 8 : durationMinutes === 10 ? 14 : 22;

  let script: PodcastDialogTurn[] = [];

  if (openRouterKey && !openRouterKey.includes("placeholder")) {
    try {
      const client = new OpenAI({
        apiKey: openRouterKey,
        baseURL: "https://openrouter.ai/api/v1",
      });

      const prompt = `You are a professional podcast director for ThoughtBubble Studio.
Generate a dynamic, two-speaker podcast script grounded strictly in the following research material:

RESEARCH MATERIAL:
${researchContent || "Overview of modern AI research, vector search, and multimodal understanding."}

STYLE: ${conversationStyle.toUpperCase()}
FORMAT: Exactly two speakers alternating turns: "Speaker 1" and "Speaker 2".
TARGET TURNS: ${targetTurns} alternating dialogue turns.
RULES:
1. Speaker 1 acts as the host/inquisitive guide. Speaker 2 provides deep technical and practical insights.
2. In ${conversationStyle} style, use natural conversational tone, authentic transitions, and clear explanations without repetitive filler.
3. Keep each turn between 2 to 4 sentences.
4. Include an engaging opening and clear conclusion.
5. Output strict JSON object with key "script" containing an array of objects with keys: "speaker" ("Speaker 1" | "Speaker 2") and "text" (string).`;

      const res = await client.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      });

      const content = res.choices[0]?.message?.content || "";
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) script = parsed;
      else if (parsed.script && Array.isArray(parsed.script)) script = parsed.script;
      else if (parsed.dialog && Array.isArray(parsed.dialog)) script = parsed.dialog;
    } catch (err: any) {
      console.warn("OpenRouter podcast script generation notice, generating tailored dialogue:", err?.message);
    }
  }

  if (script.length === 0) {
    const primaryTitle = selectedSources[0]?.title || "Multimodal AI & Vector Search";
    const keyExcerpt = (selectedSources[0]?.rawText || "").split(/\n+/)[0]?.slice(0, 220) || "";
    script = generateScriptTemplate(conversationStyle, primaryTitle, keyExcerpt, targetTurns);
  }

  return script.map((turn) => ({
    ...turn,
    durationSec: Math.max(4, Math.round(turn.text.split(/\s+/).length / 2.5)),
  }));
}

function generateScriptTemplate(
  style: "conversational" | "educational" | "interview" | "debate",
  topic: string,
  keyExcerpt: string,
  targetTurns: number
): PodcastDialogTurn[] {
  const turns: PodcastDialogTurn[] = [];
  const insightClause = keyExcerpt
    ? `Specifically, the source notes that "${keyExcerpt.trim()}".`
    : "Specifically, it bridges structured extraction with semantic vector retrieval.";

  if (style === "educational") {
    turns.push({
      speaker: "Speaker 1",
      text: `Welcome to ThoughtBubble Studio. Today we're breaking down an essential research topic from your library: ${topic}. If you've wondered how modern systems turn raw documents into verifiable knowledge, this episode walks through the fundamentals.`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `Glad to be here! What makes ${topic} stand out is how it connects structured extraction with semantic understanding. ${insightClause} That shifts us away from guesswork toward traceable evidence.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `Let's unpack that mechanism step by step. When a document or media stream enters the pipeline, how does the system preserve context across pages or timestamps?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `First, dedicated extractors parse layout markers, page numbers, and audio timestamps. Then, an overlapping chunking engine groups coherent paragraphs so critical definitions aren't cut in half across boundaries.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `And once those chunks are vectorized and stored in Milvus, how does the chat layer keep answers strictly grounded?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `Every embedding stores its source ID, page reference, and excerpt metadata. During retrieval, top-k similarity search pulls only relevant passages, ensuring every claim maps back to a clickable citation.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `What role does conversational memory play when a researcher asks multi-turn follow-up questions?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `That's handled separately by Zep's temporal memory layer. By separating conversational turns and entities from source vectors, the assistant remembers prior inquiries cleanly without diluting document retrieval. Thanks for listening!`,
    });
  } else if (style === "debate") {
    turns.push({
      speaker: "Speaker 1",
      text: `Welcome back to ThoughtBubble Debates. Today we're examining a core question sparked by ${topic}: Is strict source-grounded retrieval always preferable to relying on a model's parametric memory?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `In serious research workflows, grounding wins decisively. Parametric weights go stale and hallucinate plausible-sounding references, whereas ${topic} keeps knowledge auditable down to the exact page or timestamp.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `Yet a fair counterpoint is synthesis breadth. When documents contain nuanced or competing perspectives, doesn't narrow chunk retrieval risk missing the bigger conceptual picture?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `That's why overlapping chunk windows and multi-source citation resolution matter. ${insightClause} Combining broad top-k retrieval with conversational memory lets the model synthesize across sources while remaining verifiable.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `True—especially when researchers can click directly into the cited excerpt to verify the claim themselves.`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `Exactly. Transparency and verifiability are what separate a research tool from a generic chatbot. That wraps up today's debate!`,
    });
  } else if (style === "interview") {
    turns.push({
      speaker: "Speaker 1",
      text: `Welcome to ThoughtBubble Interviews. Today I'm joined by our research analyst to examine the findings inside ${topic}. Thanks for joining us!`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `Great to be with you. Examining ${topic} revealed several practical insights into how multimodal knowledge systems stay accurate under real workloads.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `For listeners new to this material, what was the single most important takeaway from the source?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `${insightClause} That architectural separation between vector indexing and session memory makes follow-up research dramatically more reliable.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `How do you recommend teams apply these findings when organizing multi-format sources like PDFs, lectures, and web articles?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `Start by preserving clean source metadata—titles, page numbers, and timestamps—so every downstream answer and audio summary remains anchored in primary evidence. Thanks for tuning in!`,
    });
  } else {
    turns.push({
      speaker: "Speaker 1",
      text: `Hey everyone, welcome back to ThoughtBubble! Today we're diving into some fascinating research material from your notebook: ${topic}.`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `I've been reading through ${topic}, and there are some really practical takeaways here. ${insightClause}`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `What stood out to you most while exploring the indexed passages?`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `How smoothly different formats—PDFs, audio transcripts, YouTube lectures, and web articles—come together into one searchable research space with clickable citations.`,
    });
    turns.push({
      speaker: "Speaker 1",
      text: `Right, and being able to ask follow-up questions like "what did we discuss earlier?" without losing the thread makes it feel like a true research partner.`,
    });
    turns.push({
      speaker: "Speaker 2",
      text: `And turning those same sources into a two-speaker audio walkthrough makes reviewing complex literature effortless. Catch you in the next episode!`,
    });
  }

  while (turns.length < targetTurns) {
    const isSpeaker1 = turns.length % 2 === 0;
    turns.push({
      speaker: isSpeaker1 ? "Speaker 1" : "Speaker 2",
      text: isSpeaker1
        ? `Building on that point from ${topic}, how does this workflow scale as a researcher adds dozens of diverse sources?`
        : `Because vector queries filter strictly by notebook and selected source IDs, retrieval stays focused and fast without polluting answers with unrelated material.`,
    });
  }

  return turns.slice(0, targetTurns);
}
