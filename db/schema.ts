import { pgTable, text, timestamp, integer, jsonb, boolean } from "drizzle-orm/pg-core";

export const notebooks = pgTable("notebooks", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const sources = pgTable("sources", {
  id: text("id").primaryKey(),
  notebookId: text("notebook_id").references(() => notebooks.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  type: text("type").notNull(), // 'pdf' | 'docx' | 'txt' | 'md' | 'audio' | 'video' | 'youtube' | 'web'
  status: text("status").notNull().default("uploading"), // 'uploading' | 'extracting' | 'transcribing' | 'parsing' | 'chunking' | 'embedding' | 'indexing' | 'ready' | 'failed'
  statusMessage: text("status_message"),
  fileUrl: text("file_url"),
  sourceUrl: text("source_url"),
  rawText: text("raw_text"),
  summary: text("summary"),
  metadata: jsonb("metadata").$type<{
    pageCount?: number;
    durationSeconds?: number;
    author?: string;
    publishedDate?: string;
    originalFileName?: string;
    extractedAt?: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chunks = pgTable("chunks", {
  id: text("id").primaryKey(),
  sourceId: text("source_id").references(() => sources.id, { onDelete: "cascade" }).notNull(),
  notebookId: text("notebook_id").references(() => notebooks.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  content: text("content").notNull(),
  pageNumber: integer("page_number"),
  timestampSec: integer("timestamp_sec"),
  tokenCount: integer("token_count"),
  embeddingId: text("embedding_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: text("id").primaryKey(),
  notebookId: text("notebook_id").references(() => notebooks.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull().default("New Research Chat"),
  zepSessionId: text("zep_session_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").references(() => chatSessions.id, { onDelete: "cascade" }).notNull(),
  notebookId: text("notebook_id").references(() => notebooks.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(),
  role: text("role").notNull(), // 'user' | 'assistant' | 'system'
  content: text("content").notNull(),
  citations: jsonb("citations").$type<Array<{
    chunkId: string;
    sourceId: string;
    sourceTitle: string;
    pageNumber?: number;
    timestampSec?: number;
    sourceUrl?: string;
    excerpt: string;
  }>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const podcasts = pgTable("podcasts", {
  id: text("id").primaryKey(),
  notebookId: text("notebook_id").references(() => notebooks.id, { onDelete: "cascade" }).notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  conversationStyle: text("conversation_style").notNull(), // 'conversational' | 'educational' | 'interview' | 'debate'
  durationMinutes: integer("duration_minutes").notNull().default(5), // 5 | 10 | 20
  status: text("status").notNull().default("draft"), // 'draft' | 'generating_script' | 'generating_audio' | 'ready' | 'failed'
  sourceIds: jsonb("source_ids").$type<string[]>(),
  script: jsonb("script").$type<Array<{
    speaker: "Speaker 1" | "Speaker 2";
    text: string;
    audioUrl?: string;
    duration?: number;
  }>>(),
  audioUrl: text("audio_url"),
  durationSeconds: integer("duration_seconds"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
