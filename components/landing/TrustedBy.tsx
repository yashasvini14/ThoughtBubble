"use client";

import React from "react";

const HORIZONTAL_ITEMS: Array<{
  name: string;
  sub: string;
  href: string;
  fontFamily: string;
  fontWeight: number;
}> = [
  { name: "Multimodal Upload", sub: "PDF · DOCX · Audio", href: "#capabilities", fontFamily: "'Inter', sans-serif", fontWeight: 600 },
  { name: "Milvus Vector DB", sub: "Semantic Search", href: "#rag-preview", fontFamily: "system-ui, sans-serif", fontWeight: 800 },
  { name: "OpenRouter RAG", sub: "Grounded Answers", href: "#rag-preview", fontFamily: "'Cedarville Cursive', cursive", fontWeight: 700 },
  { name: "Source Citations", sub: "Page & Timestamp", href: "#rag-preview", fontFamily: "'Source Serif 4', Georgia, serif", fontWeight: 600 },
  { name: "Zep Memory", sub: "Session Recall", href: "#capabilities", fontFamily: "Georgia, serif", fontWeight: 600 },
  { name: "AI Podcast Studio", sub: "2-Speaker Audio", href: "#podcast-preview", fontFamily: "'Inter', sans-serif", fontWeight: 700 },
  { name: "YouTube & Firecrawl", sub: "Web & Video Sync", href: "#capabilities", fontFamily: "system-ui, sans-serif", fontWeight: 700 },
  { name: "Kokoro TTS", sub: "Natural Speech", href: "#podcast-preview", fontFamily: "Georgia, serif", fontWeight: 500 },
];

export function TrustedBy() {
  return (
    <section className="tb-trusted" aria-label="Platform capabilities overview bar">
      <p className="tb-trusted-label">
        Everything included in your research workspace
      </p>

      <div className="tb-trusted-marquee">
        <div className="tb-trusted-track">
          {[...HORIZONTAL_ITEMS, ...HORIZONTAL_ITEMS].map((item, idx) => (
            <a
              key={idx}
              href={item.href}
              className="tb-trusted-item"
              style={{
                fontFamily: item.fontFamily,
                fontWeight: item.fontWeight,
              }}
            >
              <span>{item.name}</span>
              <span className="tb-trusted-sub">· {item.sub}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
