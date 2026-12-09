import { repository } from "@/lib/database";
import {
  extractPdf,
  extractDocx,
  extractPlainText,
  extractYouTubeTranscript,
  extractWebUrl,
  transcribeAudio,
  ExtractionResult,
} from "./extractors";
import { chunkDocumentText } from "./chunker";
import { getEmbedding, EMBEDDING_MODEL_NAME } from "@/lib/embeddings";
import { milvusService } from "@/lib/milvus/client";

export interface ProcessSourceInput {
  sourceId: string;
  notebookId: string;
  userId: string;
  title: string;
  type: string;
  fileBuffer?: Buffer;
  sourceUrl?: string;
  rawText?: string;
}

export async function orchestrateSourceIngestion(input: ProcessSourceInput): Promise<void> {
  const { sourceId, notebookId, userId, title, type, fileBuffer, sourceUrl, rawText } = input;

  try {
    await updateStatus(sourceId, "extracting", "Extracting document content and metadata...");

    let extraction: ExtractionResult;

    if (type === "pdf" && fileBuffer) {
      extraction = await extractPdf(fileBuffer);
    } else if (type === "docx" && fileBuffer) {
      extraction = await extractDocx(fileBuffer);
    } else if ((type === "txt" || type === "md") && fileBuffer) {
      await updateStatus(sourceId, "parsing", "Parsing text and markdown structure...");
      extraction = await extractPlainText(fileBuffer.toString("utf-8"));
    } else if (type === "youtube" && sourceUrl) {
      await updateStatus(sourceId, "transcribing", "Extracting YouTube transcripts and timestamps...");
      extraction = await extractYouTubeTranscript(sourceUrl);
    } else if (type === "web" && sourceUrl) {
      extraction = await extractWebUrl(sourceUrl);
    } else if ((type === "audio" || type === "video") && (fileBuffer || sourceUrl)) {
      await updateStatus(sourceId, "transcribing", "Transcribing media stream via AssemblyAI...");
      extraction = await transcribeAudio(fileBuffer || sourceUrl!);
    } else {
      extraction = await extractPlainText(rawText || "No content provided");
    }

    await updateStatus(sourceId, "chunking", "Structuring content into semantic passages...");
    const chunks = chunkDocumentText(sourceId, extraction.pages);

    await updateStatus(sourceId, "embedding", `Generating vector embeddings for ${chunks.length} chunks...`);

    const chunkRecordsForMilvus = [];
    for (const chunk of chunks) {
      const vector = await getEmbedding(chunk.content);

      await repository.createChunk({
        id: chunk.id,
        sourceId,
        notebookId,
        userId,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        pageNumber: chunk.pageNumber,
        timestampSec: chunk.timestampSec,
        tokenCount: chunk.tokenCount,
        embeddingId: chunk.id,
      });

      chunkRecordsForMilvus.push({
        chunk_id: chunk.id,
        source_id: sourceId,
        notebook_id: notebookId,
        user_id: userId,
        content: chunk.content,
        vector,
        page_number: chunk.pageNumber,
        timestamp_sec: chunk.timestampSec,
        source_title: title,
        source_url: sourceUrl,
        embedding_model: EMBEDDING_MODEL_NAME,
      });
    }

    await updateStatus(sourceId, "indexing", "Indexing vector embeddings into Milvus...");
    await milvusService.insertChunks(chunkRecordsForMilvus);

    await repository.updateSource(sourceId, {
      status: "ready",
      statusMessage: `Ready. Successfully indexed ${chunks.length} passages.`,
      rawText: extraction.pages.map((p) => p.text).join("\n\n"),
      metadata: {
        ...extraction.metadata,
        embeddingModel: EMBEDDING_MODEL_NAME,
        chunkCount: chunks.length,
        extractedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error("Ingestion failed for source:", sourceId, error);
    await repository.updateSource(sourceId, {
      status: "failed",
      statusMessage: error.message || "Failed to process source.",
    });
  }
}

async function updateStatus(sourceId: string, status: string, statusMessage: string) {
  await repository.updateSource(sourceId, { status, statusMessage });
}
