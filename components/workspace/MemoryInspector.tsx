"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Network, History, RefreshCw, FileText } from "lucide-react";

export function MemoryInspector({
  notebookId,
  sessionId,
}: {
  notebookId: string;
  sessionId: string;
}) {
  const [memoryData, setMemoryData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchMemory = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/memory?sessionId=${encodeURIComponent(sessionId)}`);
      if (res.ok) {
        const data = await res.json();
        setMemoryData(data.memory);
      }
    } catch (err) {
      console.error("Error fetching memory:", err);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchMemory();
  }, [fetchMemory, notebookId]);

  return (
    <div className="tb-studio-container">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "20px",
          borderBottom: "1px solid var(--border-soft)",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Network size={18} />
            <h2 className="tb-section-title" style={{ fontSize: "24px" }}>
              Zep <span className="tb-section-serif">Conversational</span> Memory
            </h2>
          </div>
          <p className="tb-muted-sm">
            Temporal knowledge graph, session synopsis, and tracked entities for {sessionId}.
          </p>
        </div>

        <button type="button" onClick={fetchMemory} className="tb-btn-secondary">
          <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          <span>Refresh Memory</span>
        </button>
      </div>

      <div className="tb-memory-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="tb-card">
            <h3 className="tb-section-title" style={{ fontSize: "15px", marginBottom: "12px" }}>
              Session Synopsis
            </h3>
            <p
              style={{
                margin: 0,
                padding: "14px",
                borderRadius: "14px",
                backgroundColor: "var(--surface-soft)",
                border: "1px solid var(--border-soft)",
                fontSize: "13px",
                lineHeight: 1.55,
              }}
            >
              {memoryData?.summary || "No conversation turns recorded yet in this research session."}
            </p>
          </div>

          <div className="tb-card">
            <h3 className="tb-section-title" style={{ fontSize: "15px", marginBottom: "12px" }}>
              Extracted Entities &amp; Facts
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {memoryData?.facts?.map((fact: string, idx: number) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "10px 12px",
                    borderRadius: "12px",
                    backgroundColor: "var(--surface-soft)",
                    border: "1px solid var(--border-soft)",
                    fontSize: "12.5px",
                  }}
                >
                  <span className="tb-ws-green-dot" />
                  <span>{fact}</span>
                </div>
              )) || <p className="tb-muted-sm">No entity graph facts extracted yet.</p>}
            </div>
          </div>
        </div>

        <div className="tb-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              paddingBottom: "12px",
              borderBottom: "1px solid var(--border-soft)",
              marginBottom: "14px",
            }}
          >
            <History size={15} />
            <h3 className="tb-section-title" style={{ fontSize: "15px" }}>
              Tracked Memory Turns
            </h3>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "440px", overflowY: "auto" }}>
            {memoryData?.recentTurns && memoryData.recentTurns.length > 0 ? (
              memoryData.recentTurns.map((turn: any, idx: number) => (
                <div
                  key={idx}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "14px",
                    backgroundColor: "var(--surface-soft)",
                    border: "1px solid var(--border-soft)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "11px",
                      fontWeight: 600,
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ textTransform: "uppercase" }}>{turn.role}</span>
                    <span style={{ color: "var(--muted)", fontWeight: 400 }}>
                      {turn.metadata?.timestamp
                        ? new Date(turn.metadata.timestamp).toLocaleTimeString()
                        : ""}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: "12.5px", lineHeight: 1.5, color: "#0a0a0a" }}>
                    {turn.content}
                  </p>
                  {turn.metadata?.sourcesUsed && turn.metadata.sourcesUsed.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        marginTop: "8px",
                        fontSize: "11px",
                        color: "var(--muted)",
                      }}
                    >
                      <FileText size={12} />
                      <span>{turn.metadata.sourcesUsed.join(", ")}</span>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="tb-muted-sm" style={{ textAlign: "center", padding: "24px 0" }}>
                Send a question in Research Chat to populate Zep memory turns.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
