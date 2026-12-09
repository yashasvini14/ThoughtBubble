"use client";

import React, { useState, useEffect, useRef } from "react";
import { Send, Bot, User, BookmarkCheck, RefreshCw, PlusCircle, FileSearch } from "lucide-react";
import { CitationItem } from "@/lib/rag";

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[];
}

const WELCOME_MESSAGE: ChatMessageItem = {
  id: "welcome-1",
  role: "assistant",
  content:
    "Welcome to ThoughtBubble. Ask questions across your selected sources or follow up on earlier inquiries — every grounded response includes traceable citations.",
};

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} style={{ fontWeight: 600 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function ResearchChat({
  notebookId,
  sessionId,
  onNewSession,
  selectedSourceIds,
  onMemoryUpdated,
}: {
  notebookId: string;
  sessionId: string;
  onNewSession: () => void;
  selectedSourceIds: string[];
  onMemoryUpdated?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([WELCOME_MESSAGE]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeCitation, setActiveCitation] = useState<CitationItem | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/chat?sessionId=${encodeURIComponent(sessionId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.messages && data.messages.length > 0) {
          setMessages([WELCOME_MESSAGE, ...data.messages]);
        } else {
          setMessages([WELCOME_MESSAGE]);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const submitQuery = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;
    const userText = textToSend.trim();
    setInputMessage("");

    const userTurn: ChatMessageItem = {
      id: `usr_${Date.now()}`,
      role: "user",
      content: userText,
    };
    setMessages((prev) => [...prev, userTurn]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notebookId,
          sessionId,
          message: userText,
          sourceIds: selectedSourceIds,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const assistantTurn: ChatMessageItem = {
          id: `ast_${Date.now()}`,
          role: "assistant",
          content: data.answer,
          citations: data.citations || [],
        };
        setMessages((prev) => [...prev, assistantTurn]);
        onMemoryUpdated?.();
      } else {
        const errData = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: "assistant",
            content: `Error: ${errData.error || "Unable to complete RAG query."}`,
          },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: `Network error: ${err.message}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await submitQuery(inputMessage);
  };

  return (
    <div className="tb-chat-wrap">
      {/* Sub-header Bar */}
      <div className="tb-chat-topbar">
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <FileSearch size={14} color="#0a0a0a" />
          <span>
            {selectedSourceIds.length > 0
              ? `Grounded in ${selectedSourceIds.length} selected source${
                  selectedSourceIds.length > 1 ? "s" : ""
                }`
              : "All notebook sources"}
          </span>
        </div>

        <button
          type="button"
          onClick={onNewSession}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            border: "none",
            background: "transparent",
            color: "var(--text)",
            fontSize: "12px",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <PlusCircle size={14} />
          <span>New Chat</span>
        </button>
      </div>

      {/* Messages */}
      <div className="tb-chat-messages">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div key={msg.id} className={`tb-msg-row ${isUser ? "is-user" : ""}`}>
              <div className={`tb-msg-avatar ${isUser ? "is-user" : ""}`}>
                {isUser ? <User size={15} /> : <Bot size={15} />}
              </div>

              <div className={`tb-msg-bubble ${isUser ? "is-user" : "is-assistant"}`}>
                <div>{renderFormattedText(msg.content)}</div>

                {msg.citations && msg.citations.length > 0 && (
                  <div className="tb-citations-box">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "var(--muted)",
                        marginBottom: "8px",
                      }}
                    >
                      <BookmarkCheck size={13} />
                      <span>Citations ({msg.citations.length})</span>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                      {msg.citations.map((cite, cIdx) => (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => setActiveCitation(cite)}
                          className="tb-citation-chip"
                        >
                          <span style={{ fontWeight: 700 }}>[{cIdx + 1}]</span>
                          <span
                            style={{
                              maxWidth: "160px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {cite.sourceTitle}
                          </span>
                          {cite.pageNumber && (
                            <span style={{ opacity: 0.65 }}>p.{cite.pageNumber}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {messages.length === 1 && !isLoading && (
          <div className="tb-starter-grid">
            {[
              {
                tag: "Synthesis",
                title: "Summarize key findings",
                query: "Summarize the key findings from my uploaded research.",
              },
              {
                tag: "Zep Memory",
                title: "Recall prior context",
                query: "What did we discuss earlier?",
              },
              {
                tag: "Grounded",
                title: "Explain architecture",
                query: "How do RAG and Zep conversational memory work together?",
              },
            ].map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => submitQuery(card.query)}
                className="tb-starter-card"
              >
                <div style={{ fontSize: "11px", fontWeight: 500, color: "var(--muted)" }}>
                  {card.tag}
                </div>
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                    color: "var(--text)",
                    marginTop: "4px",
                  }}
                >
                  {card.title}
                </div>
                <p className="tb-muted-sm" style={{ marginTop: "6px" }}>
                  {card.query}
                </p>
              </button>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="tb-msg-row">
            <div className="tb-msg-avatar">
              <Bot size={15} />
            </div>
            <div
              className="tb-msg-bubble is-assistant"
              style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}
            >
              <RefreshCw size={14} className="animate-spin" />
              <span style={{ fontSize: "12.5px", color: "var(--muted)" }}>
                Retrieving Milvus vectors &amp; Zep memory...
              </span>
            </div>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Input */}
      <div className="tb-chat-input-bar">
        <form onSubmit={handleSendMessage} className="tb-chat-form">
          <input
            type="text"
            placeholder="Ask a question grounded in your sources..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={isLoading}
            className="tb-chat-input"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || isLoading}
            className="tb-chat-send-btn"
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </form>
      </div>

      {/* Citation Detail Modal */}
      {activeCitation && (
        <div className="tb-modal-backdrop">
          <div className="tb-modal">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingBottom: "12px",
                borderBottom: "1px solid var(--border-soft)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <BookmarkCheck size={16} />
                <h4 className="tb-section-title" style={{ fontSize: "15px" }}>
                  Citation Grounding
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveCitation(null)}
                className="tb-ws-icon-btn"
              >
                ✕
              </button>
            </div>

            <div style={{ margin: "16px 0", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", color: "var(--muted)" }}>Source Title</div>
                <div style={{ fontSize: "14px", fontWeight: 600, marginTop: "2px" }}>
                  {activeCitation.sourceTitle}
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", fontSize: "12px", color: "var(--muted)" }}>
                {activeCitation.pageNumber && <span>Page {activeCitation.pageNumber}</span>}
                {activeCitation.timestampSec !== undefined && (
                  <span>Timestamp {activeCitation.timestampSec}s</span>
                )}
                {activeCitation.chunkId && <span>Chunk {activeCitation.chunkId}</span>}
              </div>

              {activeCitation.sourceUrl && (
                <a
                  href={activeCitation.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: "12px", color: "#0a0a0a", textDecoration: "underline" }}
                >
                  {activeCitation.sourceUrl}
                </a>
              )}

              <div>
                <div style={{ fontSize: "11px", color: "var(--muted)", marginBottom: "6px" }}>
                  Verified Source Excerpt
                </div>
                <div
                  style={{
                    padding: "14px",
                    borderRadius: "14px",
                    border: "1px solid var(--border-soft)",
                    backgroundColor: "var(--surface-soft)",
                    fontSize: "12.5px",
                    lineHeight: 1.55,
                    maxHeight: "200px",
                    overflowY: "auto",
                  }}
                >
                  {activeCitation.excerpt}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setActiveCitation(null)}
                className="tb-btn-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
