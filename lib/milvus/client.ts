import { MilvusClient, DataType } from "@zilliz/milvus2-sdk-node";
import { inMemoryDb } from "@/lib/database";
import { getEmbedding } from "@/lib/embeddings";

export interface MilvusChunkRecord {
  chunk_id: string;
  source_id: string;
  notebook_id: string;
  user_id: string;
  content: string;
  vector: number[];
  page_number?: number;
  timestamp_sec?: number;
  source_title: string;
  source_url?: string;
  embedding_model?: string;
}

export interface SearchResult {
  chunk_id: string;
  source_id: string;
  notebook_id: string;
  content: string;
  score: number;
  page_number?: number;
  timestamp_sec?: number;
  source_title: string;
  source_url?: string;
}

const COLLECTION_NAME = "thoughtbubble_chunks";
const VECTOR_DIM = 1536;

class MilvusService {
  private client: MilvusClient | null = null;
  private isConnected = false;
  private fallbackStore: MilvusChunkRecord[] = [];

  constructor() {
    const address = process.env.MILVUS_ADDRESS || process.env.MILVUS_URL;
    const token = process.env.MILVUS_TOKEN;

    if (address && !address.includes("placeholder")) {
      try {
        this.client = new MilvusClient({
          address,
          token,
        });
        this.initCollection().catch((err) => {
          console.warn("Milvus collection initialization warning:", err.message);
        });
      } catch (err) {
        console.warn("Milvus client setup failed, utilizing vector engine fallback:", err);
      }
    }
  }

  private async initCollection() {
    if (!this.client) return;
    try {
      const exists = await this.client.hasCollection({ collection_name: COLLECTION_NAME });
      if (!exists.value) {
        await this.client.createCollection({
          collection_name: COLLECTION_NAME,
          fields: [
            { name: "chunk_id", data_type: DataType.VarChar, max_length: 128, is_primary_key: true },
            { name: "source_id", data_type: DataType.VarChar, max_length: 128 },
            { name: "notebook_id", data_type: DataType.VarChar, max_length: 128 },
            { name: "user_id", data_type: DataType.VarChar, max_length: 128 },
            { name: "content", data_type: DataType.VarChar, max_length: 8192 },
            { name: "vector", data_type: DataType.FloatVector, dim: VECTOR_DIM },
            { name: "page_number", data_type: DataType.Int32 },
            { name: "timestamp_sec", data_type: DataType.Int32 },
            { name: "source_title", data_type: DataType.VarChar, max_length: 512 },
          ],
        });

        await this.client.createIndex({
          collection_name: COLLECTION_NAME,
          field_name: "vector",
          index_type: "HNSW",
          metric_type: "COSINE",
          params: { M: 8, efConstruction: 64 },
        });

        await this.client.loadCollection({ collection_name: COLLECTION_NAME });
      }
      this.isConnected = true;
    } catch (e: any) {
      console.warn("Milvus initialization notice:", e?.message);
    }
  }

  private async ensureSeededChunks(notebookId: string) {
    const dbChunks = inMemoryDb.getChunksByNotebook(notebookId);
    for (const c of dbChunks) {
      const alreadyIndexed = this.fallbackStore.some((r) => r.chunk_id === c.id);
      if (!alreadyIndexed) {
        const source = inMemoryDb.getSource(c.sourceId);
        const vector = await getEmbedding(c.content);
        this.fallbackStore.push({
          chunk_id: c.id,
          source_id: c.sourceId,
          notebook_id: c.notebookId,
          user_id: c.userId,
          content: c.content,
          vector,
          page_number: c.pageNumber,
          timestamp_sec: c.timestampSec,
          source_title: source?.title || "Untitled Research Source",
          source_url: source?.sourceUrl,
        });
      }
    }
  }

  async insertChunks(records: MilvusChunkRecord[]): Promise<boolean> {
    for (const rec of records) {
      const idx = this.fallbackStore.findIndex((r) => r.chunk_id === rec.chunk_id);
      if (idx >= 0) {
        this.fallbackStore[idx] = rec;
      } else {
        this.fallbackStore.push(rec);
      }
    }

    if (!this.client || !this.isConnected) {
      return true;
    }

    try {
      const data = records.map((r) => ({
        chunk_id: r.chunk_id,
        source_id: r.source_id,
        notebook_id: r.notebook_id,
        user_id: r.user_id,
        content: r.content.slice(0, 8000),
        vector: r.vector,
        page_number: r.page_number || 1,
        timestamp_sec: r.timestamp_sec || 0,
        source_title: r.source_title || "Untitled Document",
      }));

      await this.client.insert({
        collection_name: COLLECTION_NAME,
        data,
      });
      return true;
    } catch (err: any) {
      console.warn("Milvus insertion warning (using fallback store):", err?.message);
      return true;
    }
  }

  async deleteBySourceId(sourceId: string): Promise<void> {
    this.fallbackStore = this.fallbackStore.filter((r) => r.source_id !== sourceId);
    if (this.client && this.isConnected) {
      try {
        await this.client.delete({
          collection_name: COLLECTION_NAME,
          filter: `source_id == "${sourceId}"`,
        });
      } catch (err: any) {
        console.warn("Milvus delete warning:", err?.message);
      }
    }
  }

  async searchSimilarChunks({
    notebookId,
    queryVector,
    sourceIds,
    userId,
    topK = 5,
  }: {
    notebookId: string;
    queryVector: number[];
    sourceIds?: string[];
    userId?: string;
    topK?: number;
  }): Promise<SearchResult[]> {
    await this.ensureSeededChunks(notebookId);

    if (this.client && this.isConnected) {
      try {
        const filters = [`notebook_id == "${notebookId}"`];
        if (userId) {
          filters.push(`user_id == "${userId}"`);
        }
        if (sourceIds && sourceIds.length > 0) {
          const quoted = sourceIds.map((id) => `"${id}"`).join(", ");
          filters.push(`source_id in [${quoted}]`);
        }

        const searchRes = await this.client.search({
          collection_name: COLLECTION_NAME,
          vector: queryVector,
          limit: topK,
          filter: filters.join(" && "),
          output_fields: ["chunk_id", "source_id", "notebook_id", "content", "page_number", "timestamp_sec", "source_title"],
        });

        if (searchRes.results && searchRes.results.length > 0) {
          return searchRes.results.map((r: any) => ({
            chunk_id: r.chunk_id,
            source_id: r.source_id,
            notebook_id: r.notebook_id,
            content: r.content,
            score: r.score,
            page_number: r.page_number,
            timestamp_sec: r.timestamp_sec,
            source_title: r.source_title,
          }));
        }
      } catch (err: any) {
        console.warn("Milvus search query notice, utilizing fallback:", err?.message);
      }
    }

    let candidates = this.fallbackStore.filter((r) => r.notebook_id === notebookId);
    if (sourceIds && sourceIds.length > 0) {
      candidates = candidates.filter((r) => sourceIds.includes(r.source_id));
    }

    if (candidates.length === 0) {
      return [];
    }

    const scored = candidates.map((cand) => {
      const score = cosineSimilarity(queryVector, cand.vector);
      return {
        chunk_id: cand.chunk_id,
        source_id: cand.source_id,
        notebook_id: cand.notebook_id,
        content: cand.content,
        score,
        page_number: cand.page_number,
        timestamp_sec: cand.timestamp_sec,
        source_title: cand.source_title,
        source_url: cand.source_url,
      };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

const globalForMilvus = globalThis as unknown as {
  __thoughtBubbleMilvus?: MilvusService;
};

export const milvusService =
  globalForMilvus.__thoughtBubbleMilvus ?? (globalForMilvus.__thoughtBubbleMilvus = new MilvusService());
