"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Upload,
  FileText,
  Video,
  Globe,
  Mic,
  Plus,
  AlertCircle,
  Loader2,
  Trash2,
  ExternalLink,
  Eye,
  CheckSquare,
  Square,
} from "lucide-react";

export interface SourceItem {
  id: string;
  notebookId: string;
  title: string;
  type: string;
  status: string;
  statusMessage?: string;
  rawText?: string;
  metadata?: any;
  sourceUrl?: string;
  createdAt: string;
}

export function SourceManager({
  notebookId,
  selectedSourceIds,
  setSelectedSourceIds,
  compact = false,
}: {
  notebookId: string;
  selectedSourceIds: string[];
  setSelectedSourceIds: React.Dispatch<React.SetStateAction<string[]>>;
  compact?: boolean;
}) {
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [filterType, setFilterType] = useState<"all" | "docs" | "media" | "web">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [inspectSource, setInspectSource] = useState<SourceItem | null>(null);
  const [activeUploadType, setActiveUploadType] = useState<"file" | "youtube" | "web" | "text">("file");
  const [urlInput, setUrlInput] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSources = useCallback(async () => {
    try {
      const res = await fetch(`/api/sources?notebookId=${notebookId}`);
      if (res.ok) {
        const data = await res.json();
        const list: SourceItem[] = data.sources || [];
        setSources(list);
        setSelectedSourceIds((prev) => {
          if (prev.length === 0 && list.length > 0) {
            return list.map((s) => s.id);
          }
          return prev;
        });
      }
    } catch (err) {
      console.error("Error fetching sources:", err);
    }
  }, [notebookId, setSelectedSourceIds]);

  useEffect(() => {
    fetchSources();
    const interval = setInterval(fetchSources, 4000);
    return () => clearInterval(interval);
  }, [fetchSources]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let res: Response | null = null;
      if (activeUploadType === "file" && selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("notebookId", notebookId);
        formData.append("title", titleInput || selectedFile.name);

        res = await fetch("/api/sources", {
          method: "POST",
          body: formData,
        });
      } else if (activeUploadType === "youtube") {
        res = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            notebookId,
            type: "youtube",
            sourceUrl: urlInput,
            title: titleInput || `YouTube: ${urlInput}`,
          }),
        });
      } else if (activeUploadType === "web") {
        res = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            notebookId,
            type: "web",
            sourceUrl: urlInput,
            title: titleInput || `Web: ${urlInput}`,
          }),
        });
      } else if (activeUploadType === "text") {
        res = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            notebookId,
            type: "txt",
            rawText: textInput,
            title: titleInput || "Research Notes",
          }),
        });
      }

      if (res && res.ok) {
        const created = await res.json();
        if (created.source?.id) {
          setSelectedSourceIds((prev) => Array.from(new Set([...prev, created.source.id])));
        }
      }

      setIsModalOpen(false);
      setSelectedFile(null);
      setUrlInput("");
      setTitleInput("");
      setTextInput("");
      await fetchSources();
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSource = async (e: React.MouseEvent, sourceId: string) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/sources/${sourceId}`, { method: "DELETE" });
      if (res.ok) {
        setSelectedSourceIds((prev) => prev.filter((id) => id !== sourceId));
        setSources((prev) => prev.filter((s) => s.id !== sourceId));
      }
    } catch (err) {
      console.error("Delete source error:", err);
    }
  };

  const handleInspectSource = async (e: React.MouseEvent, source: SourceItem) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/sources/${source.id}`);
      if (res.ok) {
        const data = await res.json();
        setInspectSource(data.source || source);
        return;
      }
    } catch {
      // ignore
    }
    setInspectSource(source);
  };

  const toggleSelectSource = (id: string) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredSources = sources.filter((s) => {
    if (filterType === "all") return true;
    if (filterType === "docs") return ["pdf", "docx", "txt", "md"].includes(s.type);
    if (filterType === "media") return ["audio", "video", "youtube"].includes(s.type);
    if (filterType === "web") return s.type === "web";
    return true;
  });

  const allSelected = sources.length > 0 && selectedSourceIds.length === sources.length;

  return (
    <div className={`tb-src-container ${compact ? "is-compact" : ""}`}>
      <div className="tb-src-header">
        <div style={{ minWidth: 0 }}>
          <h2 className="tb-section-title">
            Sources <span className="tb-section-serif">({sources.length})</span>
          </h2>
          {!compact && (
            <p className="tb-muted-sm">
              Ingest PDFs, audio, video, web pages, and YouTube videos into Milvus.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="tb-btn-primary"
          style={{ padding: "8px 14px", fontSize: "12px" }}
        >
          <Plus size={14} />
          <span>Add</span>
        </button>
      </div>

      {sources.length > 0 && (
        <div className="tb-src-controls">
          <div className="tb-filter-row">
            {(
              [
                { id: "all", label: "All" },
                { id: "docs", label: "Docs" },
                { id: "media", label: "Media" },
                { id: "web", label: "Web" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`tb-filter-chip ${filterType === f.id ? "is-active" : ""}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              allSelected ? setSelectedSourceIds([]) : setSelectedSourceIds(sources.map((s) => s.id))
            }
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              border: "none",
              background: "transparent",
              color: "var(--muted)",
              fontSize: "11px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {allSelected ? <CheckSquare size={13} color="#0a0a0a" /> : <Square size={13} />}
            <span>{allSelected ? "Clear" : "Select all"}</span>
          </button>
        </div>
      )}

      <div className="tb-src-list">
        {filteredSources.length === 0 ? (
          <div
            style={{
              padding: "36px 20px",
              borderRadius: "20px",
              border: "1px dashed rgba(0, 0, 0, 0.16)",
              backgroundColor: "var(--surface-soft)",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <Upload size={22} color="#6b6b6b" />
            <div style={{ fontSize: "13px", fontWeight: 600 }}>
              {sources.length === 0 ? "No sources yet" : "No matching sources"}
            </div>
            <p className="tb-muted-sm" style={{ maxWidth: "240px", margin: 0 }}>
              Upload a PDF, YouTube lecture, audio recording, or article URL to start researching.
            </p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="tb-btn-primary"
              style={{ marginTop: "6px" }}
            >
              Add Source
            </button>
          </div>
        ) : (
          filteredSources.map((source) => {
            const isSelected = selectedSourceIds.includes(source.id);
            const isReady = source.status === "ready";
            const isFailed = source.status === "failed";
            const isProcessing = !isReady && !isFailed;

            return (
              <div
                key={source.id}
                onClick={() => toggleSelectSource(source.id)}
                className={`tb-src-item ${isSelected ? "is-selected" : ""}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    style={{ accentColor: "#0a0a0a", cursor: "pointer", flexShrink: 0 }}
                  />
                  <div className="tb-src-icon-box">
                    {(source.type === "pdf" ||
                      source.type === "docx" ||
                      source.type === "txt" ||
                      source.type === "md") && <FileText size={15} />}
                    {(source.type === "youtube" || source.type === "video") && <Video size={15} />}
                    {source.type === "web" && <Globe size={15} />}
                    {source.type === "audio" && <Mic size={15} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h4 className="tb-src-item-title">{source.title}</h4>
                    <div className="tb-src-item-meta">
                      <span style={{ textTransform: "uppercase" }}>{source.type}</span>
                      {source.metadata?.pageCount && <span>· {source.metadata.pageCount}p</span>}
                      {source.sourceUrl && (
                        <a
                          href={source.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{ color: "#0a0a0a", display: "inline-flex", alignItems: "center" }}
                        >
                          <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "4px", flexShrink: 0 }}>
                  {isReady && (
                    <span className="tb-pill-badge" title="Indexed and ready">
                      <span className="tb-ws-green-dot" />
                      {!compact && "Ready"}
                    </span>
                  )}
                  {isProcessing && (
                    <span className="tb-pill-badge">
                      <Loader2 size={11} className="animate-spin" />
                      {!compact && source.status}
                    </span>
                  )}
                  {isFailed && (
                    <span className="tb-pill-badge">
                      <AlertCircle size={11} />
                      {!compact && "Failed"}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleInspectSource(e, source)}
                    title="Inspect extracted content"
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--muted)",
                      padding: "4px",
                      cursor: "pointer",
                    }}
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSource(e, source.id)}
                    title="Remove source"
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--muted)",
                      padding: "4px",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Source Modal */}
      {isModalOpen && (
        <div className="tb-modal-backdrop">
          <div className="tb-modal">
            <h3 className="tb-section-title" style={{ fontSize: "22px" }}>
              Add <span className="tb-section-serif">research</span> source
            </h3>
            <p className="tb-muted-sm">
              Select an ingestion strategy to parse, chunk, and index into Milvus.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: "8px",
                margin: "20px 0",
              }}
            >
              {[
                { type: "file", label: "File", icon: Upload },
                { type: "youtube", label: "YouTube", icon: Video },
                { type: "web", label: "Web URL", icon: Globe },
                { type: "text", label: "Notes", icon: FileText },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeUploadType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setActiveUploadType(item.type as any)}
                    style={{
                      padding: "10px 8px",
                      borderRadius: "14px",
                      border: active ? "1px solid #0a0a0a" : "1px solid var(--border-soft)",
                      backgroundColor: active ? "#0a0a0a" : "var(--surface-soft)",
                      color: active ? "#ffffff" : "#0a0a0a",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "12px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleUploadSubmit}
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                  Source Title (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Attention Is All You Need"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  className="tb-input"
                />
              </div>

              {activeUploadType === "file" && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) setSelectedFile(file);
                  }}
                  style={{
                    border: isDragging ? "1.5px dashed #0a0a0a" : "1px dashed rgba(0, 0, 0, 0.2)",
                    borderRadius: "16px",
                    padding: "24px",
                    textAlign: "center",
                    backgroundColor: isDragging ? "rgb(248, 248, 248)" : "var(--surface-soft)",
                  }}
                >
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md,.mp3,.wav,.m4a,.ogg,.mp4,.webm,.mov"
                    id="file-upload"
                    style={{ display: "none" }}
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <label
                    htmlFor="file-upload"
                    style={{
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Upload size={24} color="#0a0a0a" />
                    <span style={{ fontSize: "13px", fontWeight: 600 }}>
                      {selectedFile ? selectedFile.name : "Drop a file here or click to browse"}
                    </span>
                    <span style={{ fontSize: "11.5px", color: "var(--muted)" }}>
                      PDF, DOCX, TXT, Markdown, Audio, Video
                    </span>
                  </label>
                </div>
              )}

              {(activeUploadType === "youtube" || activeUploadType === "web") && (
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                    {activeUploadType === "youtube" ? "YouTube Video URL" : "Web Page URL"}
                  </label>
                  <input
                    type="url"
                    required
                    placeholder={
                      activeUploadType === "youtube"
                        ? "https://www.youtube.com/watch?v=..."
                        : "https://arxiv.org/html/..."
                    }
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="tb-input"
                  />
                </div>
              )}

              {activeUploadType === "text" && (
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                    Raw Research Notes / Text
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Paste research excerpt or literature notes here..."
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    className="tb-textarea"
                  />
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                  paddingTop: "12px",
                  borderTop: "1px solid var(--border-soft)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="tb-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || (activeUploadType === "file" && !selectedFile)}
                  className="tb-btn-primary"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  <span>{isSubmitting ? "Ingesting..." : "Ingest & Index"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Source Modal */}
      {inspectSource && (
        <div className="tb-modal-backdrop">
          <div className="tb-modal" style={{ maxWidth: "640px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingBottom: "12px",
                borderBottom: "1px solid var(--border-soft)",
              }}
            >
              <div>
                <div style={{ fontSize: "11px", color: "var(--muted)", textTransform: "uppercase" }}>
                  {inspectSource.type} · {inspectSource.status}
                </div>
                <h3 className="tb-section-title" style={{ marginTop: "2px" }}>
                  {inspectSource.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectSource(null)}
                className="tb-ws-icon-btn"
              >
                ✕
              </button>
            </div>
            {inspectSource.statusMessage && (
              <p className="tb-muted-sm" style={{ marginTop: "12px" }}>
                {inspectSource.statusMessage}
              </p>
            )}
            <div
              style={{
                marginTop: "14px",
                padding: "16px",
                borderRadius: "16px",
                border: "1px solid var(--border-soft)",
                backgroundColor: "var(--surface-soft)",
                maxHeight: "320px",
                overflowY: "auto",
                fontSize: "12.5px",
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
              }}
            >
              {inspectSource.rawText || "No extracted text preview available yet."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
