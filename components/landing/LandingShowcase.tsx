"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookmarkCheck, Play, Sparkles } from "lucide-react";

const CAPABILITY_CARDS = [
  {
    tag: "01 · Multimodal Ingestion",
    title: "Bring every source into one calm library.",
    description:
      "Upload PDFs, DOCX files, audio recordings, videos, YouTube links, and web articles. ThoughtBubble extracts text, preserves page numbers and timestamps, and indexes vectors automatically.",
    image: "/images/knowledge-library.jpg",
    alt: "Books, open notebook, and reading tablet on a sunlit white desk",
    pills: ["pdfjs-dist", "mammoth", "AssemblyAI", "YouTube", "Firecrawl"],
    href: "/workspace/notebook-demo-1?tab=sources",
    cta: "Try Source Ingestion",
  },
  {
    tag: "02 · Grounded RAG Chat",
    title: "Ask complex questions with traceable citations.",
    description:
      "Retrieve top-k matching passages via Milvus cosine search and synthesize grounded answers through OpenRouter—never guessing, always linking directly back to the exact page or timestamp.",
    image: "/images/rag-collaboration.jpg",
    alt: "Two researchers reviewing charts and notes together on a laptop",
    pills: ["Milvus Vector DB", "OpenRouter LLM", "Page Excerpts"],
    href: "/workspace/notebook-demo-1?tab=chat",
    cta: "Open Research Chat",
  },
  {
    tag: "03 · Conversational Memory",
    title: "Pick up any research thread effortlessly.",
    description:
      "Zep conversational memory preserves prior questions, referenced sources, and evolving entities across sessions so follow-ups like “What did we discuss earlier?” work naturally.",
    image: "/images/research-workspace.jpg",
    alt: "Clean sunlit desk with laptop and printed research charts",
    pills: ["Zep Memory Graph", "Entity Tracking", "Session Recall"],
    href: "/workspace/notebook-demo-1?tab=memory",
    cta: "Inspect Zep Memory",
  },
  {
    tag: "04 · AI Podcast Studio",
    title: "Turn dense papers into two-speaker podcasts.",
    description:
      "Select any sources in your notebook, choose Conversational, Educational, Interview, or Debate style in 5, 10, or 20 minute editions, and listen with Kokoro TTS speech synthesis.",
    image: "/images/podcast-listening.jpg",
    alt: "Studio headphones and podcast microphone on a bright white desk",
    pills: ["4 Dialogue Styles", "2 Distinct Voices", "Kokoro TTS"],
    href: "/workspace/notebook-demo-1?tab=podcast",
    cta: "Open Podcast Studio",
  },
];

const RAG_DEMOS = [
  {
    prompt: "How does ThoughtBubble prevent hallucinations in answers?",
    sourceTitle: "RAG & Knowledge Graphs Research.pdf",
    page: "Page 1",
    answer:
      "Retrieval-Augmented Generation (RAG) grounds every response in top-k passages retrieved from Milvus before synthesis. Each claim maps back to an immutable chunk ID and exact page reference—never relying on unverified model memory alone.",
    excerpt:
      "Retrieval-Augmented Generation (RAG) optimizes the output of a large language model with authoritative external knowledge sources before generating a response.",
  },
  {
    prompt: "How are PDFs, audio, and YouTube lectures unified?",
    sourceTitle: "Multimodal Ingestion Architecture",
    page: "Page 3 · 04:18",
    answer:
      "Dedicated Node.js extractors parse PDF pages via pdfjs-dist, transcribe audio via AssemblyAI, and align YouTube captions with timestamps. Overlapping semantic chunks keep page and time metadata intact inside Milvus.",
    excerpt:
      "Document intelligence combines layout parsing and multimodal extraction to preserve page numbers, headings, and timestamp markers across formats.",
  },
  {
    prompt: "What did we discuss previously in this session?",
    sourceTitle: "Zep Temporal Memory Layer",
    page: "Session Turn 4",
    answer:
      "Earlier in this session you explored how RAG grounds answers with Milvus citations and how multimodal documents retain page and timestamp metadata. Zep tracks your active entities and prior queries separately from source embeddings.",
    excerpt:
      "Conversational memory frameworks like Zep capture temporal knowledge graphs, user preferences, and entity associations across interaction sessions.",
  },
];

const PODCAST_STYLES: Record<
  "Educational" | "Conversational" | "Interview" | "Debate",
  Array<{ speaker: string; text: string }>
> = {
  Educational: [
    {
      speaker: "Speaker 1 (Host)",
      text: "Today we're unpacking how semantic chunking preserves context across long PDF papers without cutting definitions in half.",
    },
    {
      speaker: "Speaker 2 (Analyst)",
      text: "Exactly—overlapping windows keep adjacent sentences together while storing exact page numbers, so every citation links straight back to primary evidence.",
    },
  ],
  Conversational: [
    {
      speaker: "Speaker 1 (Host)",
      text: "I dropped two whitepapers and a YouTube lecture into one notebook this morning—asking questions across all three felt effortless.",
    },
    {
      speaker: "Speaker 2 (Analyst)",
      text: "That's the beauty of unifying formats in Milvus. Audio timestamps and PDF pages live side by side in the same grounded chat.",
    },
  ],
  Interview: [
    {
      speaker: "Speaker 1 (Host)",
      text: "What's the biggest practical difference between a generic chatbot and a source-grounded research workspace?",
    },
    {
      speaker: "Speaker 2 (Analyst)",
      text: "Verifiability. Every paragraph is anchored in retrieved chunks you can click and inspect, rather than black-box guesses.",
    },
  ],
  Debate: [
    {
      speaker: "Speaker 1 (Host)",
      text: "Some argue fine-tuning models on company docs is enough—why pair retrieval with temporal memory instead?",
    },
    {
      speaker: "Speaker 2 (Analyst)",
      text: "Fine-tuned weights freeze knowledge in time and can't cite exact pages. RAG plus Zep keeps facts auditable, fresh, and session-aware.",
    },
  ],
};

export function LandingShowcase() {
  const [selectedDemoIdx, setSelectedDemoIdx] = useState(0);
  const [selectedPodcastStyle, setSelectedPodcastStyle] =
    useState<keyof typeof PODCAST_STYLES>("Educational");

  const activeDemo = RAG_DEMOS[selectedDemoIdx];
  const activeScript = PODCAST_STYLES[selectedPodcastStyle];

  return (
    <>
      {/* =======================================================
          Section 1: Overview & Capabilities (With Approachable Photos)
         ======================================================= */}
      <section id="capabilities" className="tb-section">
        <div className="tb-section-header">
          <div>
            <div className="tb-eyebrow">
              <span className="tb-green-dot" />
              <span>Open to explore without signing in</span>
            </div>
            <h2 className="tb-h2">
              One workspace to <span className="tb-h2-serif">read, question,</span> and listen.
            </h2>
          </div>

          <p className="tb-section-copy">
            Preview every ThoughtBubble capability right here, or jump straight into the live
            notebook workspace in Guest Mode—no account required.
          </p>
        </div>

        <div className="tb-feature-grid">
          {CAPABILITY_CARDS.map((card) => (
            <article key={card.tag} className="tb-feature-card">
              <div className="tb-feature-img-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={card.alt}
                  className="tb-feature-img"
                  loading="lazy"
                />
                <span className="tb-feature-tag">{card.tag}</span>
              </div>

              <div className="tb-feature-body">
                <h3 className="tb-feature-title">{card.title}</h3>
                <p className="tb-feature-desc">{card.description}</p>

                <div className="tb-feature-meta-row">
                  <div className="tb-feature-pills">
                    {card.pills.map((pill) => (
                      <span key={pill} className="tb-mini-pill">
                        {pill}
                      </span>
                    ))}
                  </div>

                  <Link href={card.href} className="tb-inline-link">
                    <span>{card.cta}</span>
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =======================================================
          Section 2: Interactive Grounded RAG & Citations Preview
         ======================================================= */}
      <section id="rag-preview" className="tb-section">
        <div className="tb-section-header">
          <div>
            <div className="tb-eyebrow">
              <Sparkles size={13} />
              <span>Interactive RAG &amp; Zep Memory Preview</span>
            </div>
            <h2 className="tb-h2">
              Answers anchored in <span className="tb-h2-serif">verifiable</span> evidence.
            </h2>
          </div>

          <Link href="/workspace/notebook-demo-1?tab=chat" className="tb-primary-btn">
            <span>Try Live Chat</span>
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="tb-split-grid">
          {/* Left: Clickable Sample Queries */}
          <div className="tb-preview-panel">
            <div>
              <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                Select a sample research question
              </div>
              <p className="tb-muted-sm" style={{ marginBottom: "18px" }}>
                See how ThoughtBubble retrieves Milvus chunks, attaches traceable citations, and
                recalls prior context via Zep.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {RAG_DEMOS.map((item, idx) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => setSelectedDemoIdx(idx)}
                    className={`tb-prompt-btn ${selectedDemoIdx === idx ? "is-active" : ""}`}
                  >
                    <span>{item.prompt}</span>
                    <ArrowUpRight size={15} style={{ flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                paddingTop: "16px",
                borderTop: "1px solid var(--border-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "12px",
                color: "var(--muted)",
              }}
            >
              <span>Pre-loaded demo notebook ready</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#0a0a0a", fontWeight: 500 }}>
                <span className="tb-green-dot" /> Guest access active
              </span>
            </div>
          </div>

          {/* Right: Live Simulated Grounded Answer + Excerpt */}
          <div className="tb-answer-card">
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: "14px",
                  borderBottom: "1px solid var(--border-soft)",
                  marginBottom: "16px",
                }}
              >
                <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--muted)" }}>
                  Grounded Response · OpenRouter Nemotron
                </span>
                <span className="tb-cite-pill">
                  <BookmarkCheck size={13} />
                  <span>{activeDemo.page}</span>
                </span>
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: "15.5px",
                  lineHeight: 1.6,
                  letterSpacing: "-0.01em",
                  color: "var(--text)",
                }}
              >
                {activeDemo.answer}
              </p>
            </div>

            <div
              style={{
                padding: "16px",
                borderRadius: "16px",
                backgroundColor: "var(--surface-soft)",
                border: "1px solid var(--border-soft)",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted)", marginBottom: "6px" }}>
                Cited Passage · {activeDemo.sourceTitle}
              </div>
              <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.5, color: "var(--text)" }}>
                “{activeDemo.excerpt}”
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =======================================================
          Section 3: AI Podcast Studio Interactive Preview
         ======================================================= */}
      <section id="podcast-preview" className="tb-section">
        <div className="tb-section-header">
          <div>
            <div className="tb-eyebrow">
              <Play size={12} />
              <span>AI Podcast Studio · Kokoro TTS</span>
            </div>
            <h2 className="tb-h2">
              Listen to your <span className="tb-h2-serif">research</span> on the move.
            </h2>
          </div>

          <Link href="/workspace/notebook-demo-1?tab=podcast" className="tb-primary-btn">
            <span>Open Podcast Studio</span>
            <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="tb-split-grid">
          <div className="tb-feature-card">
            <div className="tb-feature-img-wrap" style={{ aspectRatio: "4 / 3" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/podcast-listening.jpg"
                alt="Studio headphones and matte black podcast microphone"
                className="tb-feature-img"
                loading="lazy"
              />
              <span className="tb-feature-tag">5 · 10 · 20 Minute Episodes</span>
            </div>
            <div className="tb-feature-body">
              <h3 className="tb-feature-title" style={{ fontSize: "19px" }}>
                Two distinct voices, grounded in your sources.
              </h3>
              <p className="tb-feature-desc">
                Choose your tone and duration—ThoughtBubble writes natural turn-taking dialogue and
                synthesizes dual-speaker audio ready for playback and seeking.
              </p>
            </div>
          </div>

          <div className="tb-answer-card">
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "10px",
                  paddingBottom: "16px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                <span style={{ fontSize: "13px", fontWeight: 600 }}>
                  Preview Dialogue Style
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {(Object.keys(PODCAST_STYLES) as Array<keyof typeof PODCAST_STYLES>).map(
                    (styleKey) => {
                      const active = selectedPodcastStyle === styleKey;
                      return (
                        <button
                          key={styleKey}
                          type="button"
                          onClick={() => setSelectedPodcastStyle(styleKey)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "9999px",
                            border: active ? "1px solid #0a0a0a" : "1px solid var(--border-soft)",
                            backgroundColor: active ? "#0a0a0a" : "var(--surface-soft)",
                            color: active ? "#ffffff" : "#0a0a0a",
                            fontSize: "12px",
                            fontWeight: 500,
                            cursor: "pointer",
                          }}
                        >
                          {styleKey}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "18px" }}>
                {activeScript.map((turn, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "16px",
                      borderRadius: "16px",
                      border: "1px solid var(--border-soft)",
                      backgroundColor: idx === 0 ? "var(--surface-soft)" : "#ffffff",
                    }}
                  >
                    <div style={{ fontSize: "11.5px", fontWeight: 600, marginBottom: "6px" }}>
                      {turn.speaker}
                    </div>
                    <p style={{ margin: 0, fontSize: "13.5px", lineHeight: 1.55, color: "var(--muted)" }}>
                      {turn.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: "14px",
                borderTop: "1px solid var(--border-soft)",
                fontSize: "12px",
                color: "var(--muted)",
              }}
            >
              <span>Includes WAV synthesis &amp; browser voice readout</span>
              <Link href="/workspace/notebook-demo-1?tab=podcast" className="tb-inline-link">
                <span>Generate yours</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =======================================================
          Section 4: 4-Step Workflow & Guest Workspace Entry
         ======================================================= */}
      <section id="workflow" className="tb-section" style={{ borderBottom: "none" }}>
        <div className="tb-section-header">
          <div>
            <div className="tb-eyebrow">
              <span>End-to-End Node.js Pipeline</span>
            </div>
            <h2 className="tb-h2">
              From raw files to <span className="tb-h2-serif">connected</span> understanding.
            </h2>
          </div>
        </div>

        <div className="tb-steps-grid" style={{ marginBottom: "56px" }}>
          {[
            {
              num: "01",
              title: "Upload or link",
              desc: "Drop PDFs, DOCX, audio, video, YouTube URLs, or articles into any notebook.",
            },
            {
              num: "02",
              title: "Extract & index",
              desc: "Boundary-aware chunking preserves page numbers & timestamps inside Milvus.",
            },
            {
              num: "03",
              title: "Chat with memory",
              desc: "Ask grounded questions backed by citations while Zep tracks session context.",
            },
            {
              num: "04",
              title: "Listen as a podcast",
              desc: "Convert selected research into two-speaker podcasts in your preferred tone.",
            },
          ].map((step) => (
            <div key={step.num} className="tb-step-card">
              <div className="tb-step-num">{step.num}</div>
              <div style={{ fontSize: "16px", fontWeight: 600, letterSpacing: "-0.03em" }}>
                {step.title}
              </div>
              <p className="tb-muted-sm" style={{ margin: 0 }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Final Guest Mode Call-to-Action Banner */}
        <div className="tb-cta-banner">
          <div>
            <h3 className="tb-h2" style={{ fontSize: "34px", maxWidth: "540px" }}>
              Explore the full workspace <span className="tb-h2-serif">right now</span>—no sign-in required.
            </h3>
            <p className="tb-muted-sm" style={{ marginTop: "10px", fontSize: "15px" }}>
              Try the pre-seeded research notebook immediately, or sign in later to isolate your own notebooks.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <Link href="/workspace" className="tb-primary-btn">
              <span>Enter Workspace (Guest)</span>
              <ArrowUpRight size={16} />
            </Link>
            <Link href="/sign-in" className="tb-signin-btn" style={{ height: "56px", padding: "0 24px" }}>
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="tb-footer">
        <div>
          <strong style={{ fontFamily: "'Source Serif 4', Georgia, serif", fontStyle: "italic", fontSize: "20px", color: "#0a0a0a" }}>
            ThoughtBubble
          </strong>{" "}
          <span>· Your knowledge. Connected. Understood.</span>
        </div>

        <div className="tb-footer-links">
          <Link href="/workspace">Workspace</Link>
          <Link href="/workspace/notebook-demo-1?tab=sources">Sources</Link>
          <Link href="/workspace/notebook-demo-1?tab=podcast">Podcast Studio</Link>
          <Link href="/workspace/notebook-demo-1?tab=memory">Zep Memory</Link>
          <Link href="/sign-in">Sign In</Link>
        </div>
      </footer>
    </>
  );
}

