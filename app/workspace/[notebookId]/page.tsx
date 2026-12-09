"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import "@/components/workspace/workspace.css";
import { WorkspaceHeader, NotebookSummary } from "@/components/workspace/WorkspaceHeader";
import { ResearchChat } from "@/components/workspace/ResearchChat";
import { SourceManager } from "@/components/workspace/SourceManager";
import { PodcastStudio } from "@/components/workspace/PodcastStudio";
import { MemoryInspector } from "@/components/workspace/MemoryInspector";
import { Radio, Network, ArrowRight } from "lucide-react";

type WorkspaceTab = "chat" | "podcast" | "sources" | "memory";

function NotebookWorkspaceInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const notebookId = (params?.notebookId as string) || "notebook-demo-1";

  const tabParam = searchParams.get("tab");
  const initialTab: WorkspaceTab =
    tabParam === "podcast" || tabParam === "sources" || tabParam === "memory"
      ? tabParam
      : "chat";

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>([]);
  const [notebooks, setNotebooks] = useState<NotebookSummary[]>([]);
  const [notebookTitle, setNotebookTitle] = useState("AI Research & Knowledge Graphs");
  const [sessionId, setSessionId] = useState(`session_${notebookId}`);
  const [memoryPreview, setMemoryPreview] = useState<{ summary?: string; turnsCount: number }>({
    turnsCount: 0,
  });

  useEffect(() => {
    if (
      tabParam === "chat" ||
      tabParam === "podcast" ||
      tabParam === "sources" ||
      tabParam === "memory"
    ) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const refreshMemoryPreview = useCallback(() => {
    fetch(`/api/memory?sessionId=${encodeURIComponent(sessionId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.memory) {
          setMemoryPreview({
            summary: data.memory.summary,
            turnsCount: data.memory.recentTurns?.length || 0,
          });
        }
      })
      .catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    setSessionId(`session_${notebookId}`);
    setSelectedSourceIds([]);
    fetch("/api/notebooks")
      .then((res) => res.json())
      .then((data) => {
        const list: NotebookSummary[] = data.notebooks || [];
        setNotebooks(list);
        const found = list.find((n) => n.id === notebookId);
        if (found) setNotebookTitle(found.title);
      })
      .catch(() => {});
  }, [notebookId]);

  useEffect(() => {
    refreshMemoryPreview();
  }, [refreshMemoryPreview]);

  const handleNewSession = () => {
    setSessionId(`session_${notebookId}_${Date.now()}`);
  };

  return (
    <div className="tb-ws-shell">
      <WorkspaceHeader
        notebookId={notebookId}
        notebookTitle={notebookTitle}
        notebooks={notebooks}
        onNotebookCreated={(nb) => setNotebooks((prev) => [nb, ...prev])}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="tb-ws-main">
        {activeTab === "chat" && (
          <div className="tb-ws-grid">
            {/* Left Pane: Sources Sidebar */}
            <div className="tb-ws-pane-left">
              <SourceManager
                notebookId={notebookId}
                selectedSourceIds={selectedSourceIds}
                setSelectedSourceIds={setSelectedSourceIds}
                compact
              />
            </div>

            {/* Center Pane: Grounded RAG Chat */}
            <div className="tb-ws-pane-center">
              <ResearchChat
                notebookId={notebookId}
                sessionId={sessionId}
                onNewSession={handleNewSession}
                selectedSourceIds={selectedSourceIds}
                onMemoryUpdated={refreshMemoryPreview}
              />
            </div>

            {/* Right Pane: Studio Quick Actions */}
            <aside className="tb-ws-pane-right">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: "10px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                <span style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "-0.02em" }}>
                  Studio
                </span>
                <span className="tb-pill-badge">
                  <span className="tb-ws-green-dot" />
                  Live
                </span>
              </div>

              <div className="tb-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                    <Radio size={14} /> Audio Overview
                  </span>
                  <span style={{ fontSize: "11px", color: "var(--muted)" }}>Kokoro TTS</span>
                </div>
                <p className="tb-muted-sm" style={{ margin: 0 }}>
                  Turn your {selectedSourceIds.length} selected source
                  {selectedSourceIds.length === 1 ? "" : "s"} into a two-speaker podcast.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("podcast")}
                  className="tb-btn-primary"
                  style={{ width: "100%" }}
                >
                  <span>Open Podcast Studio</span>
                  <ArrowRight size={14} />
                </button>
              </div>

              <div className="tb-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                    <Network size={14} /> Zep Memory
                  </span>
                  <span className="tb-pill-badge">{memoryPreview.turnsCount} turns</span>
                </div>
                <p className="tb-muted-sm" style={{ margin: 0 }}>
                  {memoryPreview.summary ||
                    "Ask a question in chat to build temporal conversational memory."}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("memory")}
                  className="tb-btn-secondary"
                  style={{ width: "100%" }}
                >
                  <span>Inspect Memory</span>
                  <ArrowRight size={14} />
                </button>
              </div>

              <div className="tb-card-soft" style={{ marginTop: "auto", fontSize: "11.5px", color: "var(--muted)", lineHeight: 1.6 }}>
                <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: "4px" }}>
                  Infrastructure
                </div>
                <div>Vector Store · Milvus HNSW</div>
                <div>Memory Layer · Zep Graph</div>
                <div>LLM · OpenRouter Nemotron</div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === "podcast" && (
          <div className="tb-ws-full">
            <PodcastStudio
              notebookId={notebookId}
              selectedSourceIds={selectedSourceIds}
            />
          </div>
        )}

        {activeTab === "sources" && (
          <div className="tb-ws-full">
            <SourceManager
              notebookId={notebookId}
              selectedSourceIds={selectedSourceIds}
              setSelectedSourceIds={setSelectedSourceIds}
            />
          </div>
        )}

        {activeTab === "memory" && (
          <div className="tb-ws-full">
            <MemoryInspector notebookId={notebookId} sessionId={sessionId} />
          </div>
        )}
      </main>
    </div>
  );
}

export default function NotebookWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            height: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#ffffff",
            color: "#6b6b6b",
            fontSize: "13px",
          }}
        >
          Loading ThoughtBubble Workspace...
        </div>
      }
    >
      <NotebookWorkspaceInner />
    </Suspense>
  );
}
