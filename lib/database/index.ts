import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc, asc } from "drizzle-orm";
import * as schema from "@/db/schema";

const databaseUrl = process.env.DATABASE_URL;

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

if (databaseUrl && !databaseUrl.includes("placeholder")) {
  try {
    const sql = neon(databaseUrl);
    dbInstance = drizzle(sql, { schema });
  } catch (err) {
    console.warn("Neon Database connection initialization warning:", err);
  }
}

export const db = dbInstance;

// In-memory fallback repository backed by globalThis so Next.js HMR and route bundles share state
class InMemoryStorage {
  private notebooks = new Map<string, any>();
  private sources = new Map<string, any>();
  private chunks = new Map<string, any>();
  private chatSessions = new Map<string, any>();
  private chatMessages = new Map<string, any>();
  private podcasts = new Map<string, any>();

  constructor() {
    const demoNotebookId = "notebook-demo-1";
    this.notebooks.set(demoNotebookId, {
      id: demoNotebookId,
      userId: "user_demo",
      title: "AI Research & Knowledge Graphs",
      description: "Research notes on multimodal extraction, RAG, and conversational memory.",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const demoSourceId = "source-demo-1";
    const demoText = `Retrieval-Augmented Generation (RAG) optimizes the output of a large language model with authoritative external knowledge sources before generating a response.
Document intelligence combines optical character recognition (OCR), layout parsing, and multimodal transformers to extract tabular data, structural headings, and semantic passages from PDF and DOCX files.
Conversational memory frameworks like Zep capture temporal knowledge graphs, user preferences, and entity associations across interaction sessions to support deep follow-up queries without hallucination.`;

    this.sources.set(demoSourceId, {
      id: demoSourceId,
      notebookId: demoNotebookId,
      userId: "user_demo",
      title: "RAG & Knowledge Graphs Research.pdf",
      type: "pdf",
      status: "ready",
      statusMessage: "Indexed successfully into Milvus",
      rawText: demoText,
      metadata: { pageCount: 12, author: "ThoughtBubble Research Lab" },
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const chunk1Id = "chunk-demo-1";
    this.chunks.set(chunk1Id, {
      id: chunk1Id,
      sourceId: demoSourceId,
      notebookId: demoNotebookId,
      userId: "user_demo",
      chunkIndex: 0,
      content: demoText,
      pageNumber: 1,
      createdAt: new Date(),
    });
  }

  getNotebooks(userId: string) {
    return Array.from(this.notebooks.values()).filter(
      (n) => n.userId === userId || n.userId === "user_demo" || userId === "guest"
    );
  }

  getNotebook(id: string) {
    return this.notebooks.get(id) || null;
  }

  createNotebook(data: any) {
    const record = { ...data, createdAt: new Date(), updatedAt: new Date() };
    this.notebooks.set(data.id, record);
    return record;
  }

  getSources(notebookId: string) {
    return Array.from(this.sources.values())
      .filter((s) => s.notebookId === notebookId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getSource(id: string) {
    return this.sources.get(id) || null;
  }

  createSource(data: any) {
    const record = { ...data, createdAt: data.createdAt || new Date(), updatedAt: data.updatedAt || new Date() };
    this.sources.set(data.id, record);
    return record;
  }

  updateSource(id: string, updates: any) {
    const existing = this.sources.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    this.sources.set(id, updated);
    return updated;
  }

  deleteSource(id: string) {
    this.sources.delete(id);
    for (const [chunkId, chunk] of this.chunks.entries()) {
      if (chunk.sourceId === id) this.chunks.delete(chunkId);
    }
  }

  createChunk(data: any) {
    const record = { ...data, createdAt: new Date() };
    this.chunks.set(data.id, record);
    return record;
  }

  getChunksByNotebook(notebookId: string) {
    return Array.from(this.chunks.values()).filter((c) => c.notebookId === notebookId);
  }

  getChunksBySource(sourceId: string) {
    return Array.from(this.chunks.values())
      .filter((c) => c.sourceId === sourceId)
      .sort((a, b) => a.chunkIndex - b.chunkIndex);
  }

  getChunk(id: string) {
    return this.chunks.get(id) || null;
  }

  getSessions(notebookId: string) {
    return Array.from(this.chatSessions.values()).filter((s) => s.notebookId === notebookId);
  }

  getSession(id: string) {
    return this.chatSessions.get(id) || null;
  }

  createSession(data: any) {
    const record = { ...data, createdAt: new Date(), updatedAt: new Date() };
    this.chatSessions.set(data.id, record);
    return record;
  }

  getMessages(sessionId: string) {
    return Array.from(this.chatMessages.values())
      .filter((m) => m.sessionId === sessionId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  createMessage(data: any) {
    const record = { ...data, createdAt: new Date() };
    this.chatMessages.set(data.id, record);
    return record;
  }

  getPodcasts(notebookId: string) {
    return Array.from(this.podcasts.values()).filter((p) => p.notebookId === notebookId);
  }

  getPodcast(id: string) {
    return this.podcasts.get(id) || null;
  }

  createPodcast(data: any) {
    const record = { ...data, createdAt: new Date(), updatedAt: new Date() };
    this.podcasts.set(data.id, record);
    return record;
  }

  updatePodcast(id: string, updates: any) {
    const existing = this.podcasts.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    this.podcasts.set(id, updated);
    return updated;
  }
}

const globalForDb = globalThis as unknown as {
  __thoughtBubbleInMemoryDb?: InMemoryStorage;
};

export const inMemoryDb =
  globalForDb.__thoughtBubbleInMemoryDb ?? (globalForDb.__thoughtBubbleInMemoryDb = new InMemoryStorage());

/**
 * Dual-mode repository: uses Neon PostgreSQL via Drizzle ORM when DATABASE_URL is configured,
 * and seamlessly falls back to globalThis in-memory storage when running without external DB credentials.
 */
export const repository = {
  async getNotebooks(userId: string) {
    if (db) {
      try {
        const rows = await db
          .select()
          .from(schema.notebooks)
          .where(eq(schema.notebooks.userId, userId))
          .orderBy(desc(schema.notebooks.updatedAt));
        if (rows.length > 0) return rows;
      } catch (err) {
        console.warn("Drizzle getNotebooks fallback:", err);
      }
    }
    return inMemoryDb.getNotebooks(userId);
  },

  async createNotebook(data: { id: string; userId: string; title: string; description?: string }) {
    const created = inMemoryDb.createNotebook(data);
    if (db) {
      try {
        await db.insert(schema.notebooks).values(data).onConflictDoNothing();
      } catch (err) {
        console.warn("Drizzle createNotebook fallback:", err);
      }
    }
    return created;
  },

  async getSources(notebookId: string) {
    if (db) {
      try {
        const rows = await db
          .select()
          .from(schema.sources)
          .where(eq(schema.sources.notebookId, notebookId))
          .orderBy(desc(schema.sources.createdAt));
        if (rows.length > 0) return rows;
      } catch (err) {
        console.warn("Drizzle getSources fallback:", err);
      }
    }
    return inMemoryDb.getSources(notebookId);
  },

  async getSource(id: string) {
    if (db) {
      try {
        const rows = await db.select().from(schema.sources).where(eq(schema.sources.id, id));
        if (rows[0]) return rows[0];
      } catch (err) {
        console.warn("Drizzle getSource fallback:", err);
      }
    }
    return inMemoryDb.getSource(id);
  },

  async createSource(data: any) {
    const created = inMemoryDb.createSource(data);
    if (db) {
      try {
        await db
          .insert(schema.sources)
          .values({
            id: data.id,
            notebookId: data.notebookId,
            userId: data.userId,
            title: data.title,
            type: data.type,
            status: data.status || "uploading",
            statusMessage: data.statusMessage,
            fileUrl: data.fileUrl,
            sourceUrl: data.sourceUrl,
            rawText: data.rawText,
            metadata: data.metadata,
          })
          .onConflictDoNothing();
      } catch (err) {
        console.warn("Drizzle createSource fallback:", err);
      }
    }
    return created;
  },

  async updateSource(id: string, updates: any) {
    const updated = inMemoryDb.updateSource(id, updates);
    if (db) {
      try {
        await db
          .update(schema.sources)
          .set({ ...updates, updatedAt: new Date() })
          .where(eq(schema.sources.id, id));
      } catch (err) {
        console.warn("Drizzle updateSource fallback:", err);
      }
    }
    return updated;
  },

  async deleteSource(id: string) {
    inMemoryDb.deleteSource(id);
    if (db) {
      try {
        await db.delete(schema.sources).where(eq(schema.sources.id, id));
      } catch (err) {
        console.warn("Drizzle deleteSource fallback:", err);
      }
    }
  },

  async createChunk(data: any) {
    const created = inMemoryDb.createChunk(data);
    if (db) {
      try {
        await db
          .insert(schema.chunks)
          .values({
            id: data.id,
            sourceId: data.sourceId,
            notebookId: data.notebookId,
            userId: data.userId,
            chunkIndex: data.chunkIndex,
            content: data.content,
            pageNumber: data.pageNumber,
            timestampSec: data.timestampSec,
            tokenCount: data.tokenCount,
            embeddingId: data.embeddingId,
          })
          .onConflictDoNothing();
      } catch (err) {
        console.warn("Drizzle createChunk fallback:", err);
      }
    }
    return created;
  },

  async createSession(data: any) {
    const created = inMemoryDb.createSession(data);
    if (db) {
      try {
        await db
          .insert(schema.chatSessions)
          .values({
            id: data.id,
            notebookId: data.notebookId,
            userId: data.userId,
            title: data.title,
            zepSessionId: data.zepSessionId || data.id,
          })
          .onConflictDoNothing();
      } catch (err) {
        console.warn("Drizzle createSession fallback:", err);
      }
    }
    return created;
  },

  async getMessages(sessionId: string) {
    if (db) {
      try {
        const rows = await db
          .select()
          .from(schema.chatMessages)
          .where(eq(schema.chatMessages.sessionId, sessionId))
          .orderBy(asc(schema.chatMessages.createdAt));
        if (rows.length > 0) return rows;
      } catch (err) {
        console.warn("Drizzle getMessages fallback:", err);
      }
    }
    return inMemoryDb.getMessages(sessionId);
  },

  async createMessage(data: any) {
    const created = inMemoryDb.createMessage(data);
    if (db) {
      try {
        await db
          .insert(schema.chatMessages)
          .values({
            id: data.id,
            sessionId: data.sessionId,
            notebookId: data.notebookId,
            userId: data.userId,
            role: data.role,
            content: data.content,
            citations: data.citations,
          })
          .onConflictDoNothing();
      } catch (err) {
        console.warn("Drizzle createMessage fallback:", err);
      }
    }
    return created;
  },

  async getPodcasts(notebookId: string) {
    if (db) {
      try {
        const rows = await db
          .select()
          .from(schema.podcasts)
          .where(eq(schema.podcasts.notebookId, notebookId))
          .orderBy(desc(schema.podcasts.createdAt));
        if (rows.length > 0) return rows;
      } catch (err) {
        console.warn("Drizzle getPodcasts fallback:", err);
      }
    }
    return inMemoryDb.getPodcasts(notebookId);
  },

  async createPodcast(data: any) {
    const created = inMemoryDb.createPodcast(data);
    if (db) {
      try {
        await db
          .insert(schema.podcasts)
          .values({
            id: data.id,
            notebookId: data.notebookId,
            userId: data.userId,
            title: data.title,
            conversationStyle: data.conversationStyle,
            durationMinutes: data.durationMinutes,
            status: data.status,
            sourceIds: data.sourceIds,
          })
          .onConflictDoNothing();
      } catch (err) {
        console.warn("Drizzle createPodcast fallback:", err);
      }
    }
    return created;
  },

  async updatePodcast(id: string, updates: any) {
    const updated = inMemoryDb.updatePodcast(id, updates);
    if (db) {
      try {
        await db
          .update(schema.podcasts)
          .set({ ...updates, updatedAt: new Date() })
          .where(eq(schema.podcasts.id, id));
      } catch (err) {
        console.warn("Drizzle updatePodcast fallback:", err);
      }
    }
    return updated;
  },
};
