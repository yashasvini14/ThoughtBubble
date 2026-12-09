"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, User, Plus, ChevronDown, Loader2 } from "lucide-react";

export interface NotebookSummary {
  id: string;
  title: string;
  description?: string;
}

export function WorkspaceHeader({
  notebookId,
  notebookTitle,
  notebooks,
  onNotebookCreated,
  activeTab,
  setActiveTab,
}: {
  notebookId: string;
  notebookTitle: string;
  notebooks: NotebookSummary[];
  onNotebookCreated: (nb: NotebookSummary) => void;
  activeTab: "chat" | "podcast" | "sources" | "memory";
  setActiveTab: (tab: "chat" | "podcast" | "sources" | "memory") => void;
}) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreateNotebook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/notebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim(), description: newDesc.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.notebook) {
          onNotebookCreated(data.notebook);
          setCreateOpen(false);
          setNewTitle("");
          setNewDesc("");
          router.push(`/workspace/${data.notebook.id}`);
        }
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <header className="tb-ws-header">
        {/* Left: Back & Notebook Switcher */}
        <div className="tb-ws-brand-group">
          <Link
            href="/"
            title="Back to ThoughtBubble"
            className="tb-ws-icon-btn"
          >
            <ArrowLeft size={16} />
          </Link>

          <Link href="/" className="tb-ws-wordmark">
            ThoughtBubble
          </Link>

          <span className="tb-ws-slash">/</span>

          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            className="tb-ws-nb-trigger"
          >
            <BookOpen size={14} />
            <span className="tb-ws-nb-title">{notebookTitle}</span>
            <ChevronDown size={14} />
          </button>

          {dropdownOpen && (
            <div className="tb-ws-nb-dropdown">
              <div className="tb-ws-nb-label">Research Notebooks</div>
              <div className="tb-ws-nb-list">
                {notebooks.map((nb) => (
                  <button
                    key={nb.id}
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      router.push(`/workspace/${nb.id}`);
                    }}
                    className={`tb-ws-nb-item ${nb.id === notebookId ? "is-active" : ""}`}
                  >
                    {nb.title}
                  </button>
                ))}
              </div>
              <div className="tb-ws-nb-divider">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setCreateOpen(true);
                  }}
                  className="tb-btn-primary"
                  style={{ width: "100%" }}
                >
                  <Plus size={14} />
                  <span>New Notebook</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Center: Feature Tabs */}
        <div className="tb-ws-tabs" role="tablist">
          {(
            [
              { id: "chat", label: "Research Chat" },
              { id: "podcast", label: "Podcast Studio" },
              { id: "sources", label: "Sources" },
              { id: "memory", label: "Zep Memory" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`tb-ws-tab ${activeTab === tab.id ? "is-active" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Right: Live Model Pill & Account */}
        <div className="tb-ws-right">
          <div className="tb-ws-status-pill">
            <span className="tb-ws-green-dot" />
            <span>Nemotron 253B · Active</span>
          </div>
          <Link href="/sign-in" title="Account" className="tb-ws-icon-btn">
            <User size={15} />
          </Link>
        </div>
      </header>

      {/* Create Notebook Modal */}
      {createOpen && (
        <div className="tb-modal-backdrop">
          <div className="tb-modal" style={{ maxWidth: "440px" }}>
            <h3 className="tb-section-title">
              New <span className="tb-section-serif">research</span> notebook
            </h3>
            <p className="tb-muted-sm">
              Organize sources, vector embeddings, chat sessions, and podcasts in a dedicated notebook.
            </p>
            <form onSubmit={handleCreateNotebook} style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                  Notebook Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Distributed Systems Literature"
                  className="tb-input"
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Scope or key research questions..."
                  className="tb-input"
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", paddingTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="tb-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="tb-btn-primary">
                  {creating && <Loader2 size={14} className="animate-spin" />}
                  <span>Create Notebook</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
