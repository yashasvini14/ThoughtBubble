"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Headphones,
  Radio,
  FileCheck,
  Loader2,
  Volume2,
  Square,
} from "lucide-react";

interface DialogTurn {
  speaker: "Speaker 1" | "Speaker 2";
  text: string;
  durationSec?: number;
}

interface PodcastProject {
  id: string;
  title: string;
  conversationStyle: string;
  durationMinutes: number;
  status: string;
  script?: DialogTurn[];
  audioUrl?: string;
  durationSeconds?: number;
}

export function PodcastStudio({
  notebookId,
  selectedSourceIds,
}: {
  notebookId: string;
  selectedSourceIds: string[];
}) {
  const [style, setStyle] = useState<"conversational" | "educational" | "interview" | "debate">("educational");
  const [durationMinutes, setDurationMinutes] = useState<5 | 10 | 20>(5);
  const [title, setTitle] = useState("Research Deep Dive Episode");
  const [isGenerating, setIsGenerating] = useState(false);
  const [podcasts, setPodcasts] = useState<PodcastProject[]>([]);
  const [activePodcast, setActivePodcast] = useState<PodcastProject | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [speakingTurnIdx, setSpeakingTurnIdx] = useState<number | null>(null);
  const speechActiveRef = useRef(false);

  const stopSpeechPreview = useCallback(() => {
    speechActiveRef.current = false;
    setSpeakingTurnIdx(null);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeechPreview();
    };
  }, [stopSpeechPreview]);

  const fetchPodcasts = useCallback(async () => {
    try {
      const res = await fetch(`/api/podcasts?notebookId=${notebookId}`);
      if (res.ok) {
        const data = await res.json();
        const list: PodcastProject[] = data.podcasts || [];
        setPodcasts(list);
        setActivePodcast((prev) => prev || (list.length > 0 ? list[list.length - 1] : null));
      }
    } catch (err) {
      console.error("Error fetching podcasts:", err);
    }
  }, [notebookId]);

  useEffect(() => {
    fetchPodcasts();
  }, [fetchPodcasts]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    stopSpeechPreview();
    setIsGenerating(true);

    try {
      const res = await fetch("/api/podcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notebookId,
          title,
          conversationStyle: style,
          durationMinutes,
          sourceIds: selectedSourceIds,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setActivePodcast(data.podcast);
        await fetchPodcasts();
      }
    } catch (err) {
      console.error("Podcast generation error:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    setCurrentTime(audioRef.current.currentTime);
    setTotalDuration(audioRef.current.duration || 0);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const startSpeechPreview = () => {
    if (!activePodcast?.script?.length || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    if (speakingTurnIdx !== null) {
      stopSpeechPreview();
      return;
    }

    speechActiveRef.current = true;
    const script = activePodcast.script;
    const voices = window.speechSynthesis.getVoices();

    const speakTurn = (idx: number) => {
      if (!speechActiveRef.current || idx >= script.length) {
        stopSpeechPreview();
        return;
      }
      setSpeakingTurnIdx(idx);
      const turn = script[idx];
      const utterance = new SpeechSynthesisUtterance(turn.text);
      utterance.pitch = turn.speaker === "Speaker 1" ? 1.08 : 0.92;
      utterance.rate = 1.02;
      if (voices.length > 1) {
        utterance.voice = turn.speaker === "Speaker 1" ? voices[0] : voices[1];
      }
      utterance.onend = () => speakTurn(idx + 1);
      utterance.onerror = () => stopSpeechPreview();
      window.speechSynthesis.speak(utterance);
    };

    speakTurn(0);
  };

  return (
    <div className="tb-studio-container">
      {/* Header */}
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
            <Radio size={18} />
            <h2 className="tb-section-title" style={{ fontSize: "24px" }}>
              AI <span className="tb-section-serif">Podcast</span> Studio
            </h2>
          </div>
          <p className="tb-muted-sm">
            Generate grounded, two-speaker audio discussions using Kokoro TTS speech synthesis.
          </p>
        </div>

        {activePodcast && activePodcast.audioUrl && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <audio
              ref={audioRef}
              src={activePodcast.audioUrl}
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleAudioEnded}
              onLoadedMetadata={handleTimeUpdate}
            />
            <button
              type="button"
              onClick={startSpeechPreview}
              className="tb-btn-secondary"
            >
              {speakingTurnIdx !== null ? <Square size={14} /> : <Volume2 size={15} />}
              <span>{speakingTurnIdx !== null ? "Stop Voice Readout" : "Preview Voices"}</span>
            </button>
            <button type="button" onClick={togglePlay} className="tb-btn-primary">
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              <span>{isPlaying ? "Pause Audio" : "Play Generated WAV"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Studio 2-Column Grid */}
      <div className="tb-studio-grid">
        {/* Left: Controls & Episode List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <form
            onSubmit={handleGenerate}
            className="tb-card"
            style={{ display: "flex", flexDirection: "column", gap: "18px" }}
          >
            <h3 className="tb-section-title" style={{ fontSize: "16px" }}>
              Create New Episode
            </h3>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                Episode Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Exploring Vector Search & RAG"
                className="tb-input"
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "8px" }}>
                Conversation Style
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                {[
                  { id: "conversational", label: "Conversational" },
                  { id: "educational", label: "Educational" },
                  { id: "interview", label: "Interview" },
                  { id: "debate", label: "Debate" },
                ].map((item) => {
                  const active = style === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStyle(item.id as any)}
                      style={{
                        padding: "9px 12px",
                        borderRadius: "12px",
                        border: active ? "1px solid #0a0a0a" : "1px solid var(--border-soft)",
                        backgroundColor: active ? "#0a0a0a" : "var(--surface-soft)",
                        color: active ? "#ffffff" : "#0a0a0a",
                        fontSize: "12.5px",
                        fontWeight: 500,
                        cursor: "pointer",
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "8px" }}>
                Target Duration
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                {[5, 10, 20].map((dur) => {
                  const active = durationMinutes === dur;
                  return (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDurationMinutes(dur as any)}
                      style={{
                        padding: "9px 10px",
                        borderRadius: "12px",
                        border: active ? "1px solid #0a0a0a" : "1px solid var(--border-soft)",
                        backgroundColor: active ? "#0a0a0a" : "var(--surface-soft)",
                        color: active ? "#ffffff" : "#0a0a0a",
                        fontSize: "12.5px",
                        fontWeight: 500,
                        cursor: "pointer",
                      }}
                    >
                      {dur} min
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: "10px 14px",
                borderRadius: "12px",
                backgroundColor: "var(--surface-soft)",
                border: "1px solid var(--border-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "12px",
              }}
            >
              <span style={{ color: "var(--muted)" }}>Selected Sources</span>
              <span className="tb-pill-badge" style={{ color: "var(--text)", fontWeight: 600 }}>
                <span className="tb-ws-green-dot" />
                {selectedSourceIds.length} active
              </span>
            </div>

            <button
              type="submit"
              disabled={isGenerating || selectedSourceIds.length === 0}
              className="tb-btn-primary"
              style={{ width: "100%", height: "46px" }}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Synthesizing Kokoro Dialogue...</span>
                </>
              ) : (
                <span>Generate AI Podcast</span>
              )}
            </button>
          </form>

          {podcasts.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--muted)" }}>
                Generated Episodes ({podcasts.length})
              </div>
              {podcasts.map((p) => {
                const active = activePodcast?.id === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      stopSpeechPreview();
                      setActivePodcast(p);
                    }}
                    style={{
                      padding: "12px 14px",
                      borderRadius: "16px",
                      border: active ? "1px solid #0a0a0a" : "1px solid var(--border-soft)",
                      backgroundColor: active ? "#ffffff" : "var(--surface-soft)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 600 }}>{p.title}</div>
                      <div style={{ fontSize: "11px", color: "var(--muted)", marginTop: "2px" }}>
                        {p.conversationStyle} · {p.durationMinutes}m
                      </div>
                    </div>
                    <span className="tb-pill-badge">
                      <span className="tb-ws-green-dot" />
                      {p.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Audio Player & Synchronized Script */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {activePodcast ? (
            <>
              <div className="tb-card">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: "14px",
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", color: "var(--muted)", textTransform: "capitalize" }}>
                      {activePodcast.conversationStyle} Edition
                    </div>
                    <h3 className="tb-section-title" style={{ marginTop: "2px" }}>
                      {activePodcast.title}
                    </h3>
                  </div>
                  <span className="tb-pill-badge">
                    <span className="tb-ws-green-dot" />
                    Kokoro Two-Speaker TTS
                  </span>
                </div>

                <div className="tb-wave-bars">
                  {Array.from({ length: 36 }).map((_, i) => {
                    const active = isPlaying || speakingTurnIdx !== null;
                    const heightPercent = active
                      ? 24 + Math.abs(Math.sin((i + currentTime * 6) * 0.6)) * 46
                      : 18 + (i % 5) * 6;
                    return (
                      <span
                        key={i}
                        className="tb-wave-bar"
                        style={{
                          height: `${Math.max(10, Math.min(68, heightPercent))}px`,
                          backgroundColor: i % 2 === 0 ? "#0a0a0a" : "rgba(0, 0, 0, 0.25)",
                        }}
                      />
                    );
                  })}
                </div>

                <div>
                  <input
                    type="range"
                    min="0"
                    max={totalDuration || 15}
                    step="0.1"
                    value={currentTime}
                    onChange={handleSeek}
                    style={{ width: "100%", accentColor: "#0a0a0a", cursor: "pointer" }}
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "11px",
                      color: "var(--muted)",
                      marginTop: "4px",
                    }}
                  >
                    <span>
                      {Math.floor(currentTime / 60)}:
                      {Math.floor(currentTime % 60).toString().padStart(2, "0")}
                    </span>
                    <span>
                      {Math.floor((totalDuration || 15) / 60)}:
                      {Math.floor((totalDuration || 15) % 60).toString().padStart(2, "0")}
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "center", gap: "12px", paddingTop: "14px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (audioRef.current) audioRef.current.currentTime = 0;
                    }}
                    className="tb-ws-icon-btn"
                  >
                    <RotateCcw size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="tb-btn-primary"
                    style={{ width: "52px", height: "52px", padding: 0 }}
                  >
                    {isPlaying ? <Pause size={20} /> : <Play size={20} style={{ marginLeft: "2px" }} />}
                  </button>
                </div>
              </div>

              <div className="tb-card">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: "12px",
                    borderBottom: "1px solid var(--border-soft)",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 600 }}>
                    <FileCheck size={15} />
                    <span>Two-Speaker Script</span>
                  </div>
                  <div style={{ display: "flex", gap: "12px", fontSize: "11px", color: "var(--muted)" }}>
                    <span>Speaker 1 (Host)</span>
                    <span>Speaker 2 (Analyst)</span>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "380px", overflowY: "auto" }}>
                  {activePodcast.script?.map((turn, tIdx) => {
                    const isSpeaker1 = turn.speaker === "Speaker 1";
                    const isSpeaking = speakingTurnIdx === tIdx;
                    return (
                      <div
                        key={tIdx}
                        style={{
                          padding: "14px 16px",
                          borderRadius: "16px",
                          border: isSpeaking ? "1px solid #0a0a0a" : "1px solid var(--border-soft)",
                          backgroundColor: isSpeaking
                            ? "#ffffff"
                            : isSpeaker1
                            ? "var(--surface-soft)"
                            : "#ffffff",
                          boxShadow: isSpeaking ? "0 4px 16px rgba(0,0,0,0.06)" : "none",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                          <span style={{ fontSize: "11.5px", fontWeight: 600, color: "#0a0a0a" }}>
                            {turn.speaker}
                          </span>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>
                            ~{turn.durationSec || 5}s
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.55, color: "#0a0a0a" }}>
                          {turn.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div
              style={{
                minHeight: "420px",
                borderRadius: "24px",
                border: "1px dashed rgba(0, 0, 0, 0.16)",
                backgroundColor: "var(--surface-soft)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "36px",
                textAlign: "center",
                gap: "10px",
              }}
            >
              <Headphones size={28} color="#6b6b6b" />
              <div style={{ fontSize: "15px", fontWeight: 600 }}>Podcast Studio Ready</div>
              <p className="tb-muted-sm" style={{ maxWidth: "320px" }}>
                Select research sources and choose a conversation style to generate a natural two-speaker audio episode.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
