"use client";

import React from "react";
import Link from "next/link";

const TICKER_ITEMS = [
  "PDF & DOCX Ingestion",
  "Grounded RAG Chat",
  "Traceable Citations",
  "Zep Session Memory",
  "AI Podcast Studio",
  "YouTube & Web Sync",
];

const CURVE_COUNT = 20;

export function HeroSection() {
  const curves = Array.from({ length: CURVE_COUNT }, (_, i) => i);

  return (
    <section className="tb-hero">
      {/* Left 20 Curved Pulsing Lines */}
      <div className="tb-lines-left" aria-hidden="true">
        {curves.map((i) => (
          <div
            key={`l-${i}`}
            className="tb-curve-line-left"
            style={{
              width: `${60 + i * 10}px`,
              animationDelay: `${i * 0.25}s`,
            }}
          />
        ))}
      </div>

      {/* Right 20 Curved Pulsing Lines */}
      <div className="tb-lines-right" aria-hidden="true">
        {curves.map((i) => (
          <div
            key={`r-${i}`}
            className="tb-curve-line-right"
            style={{
              width: `${60 + i * 10}px`,
              animationDelay: `${i * 0.25}s`,
            }}
          />
        ))}
      </div>

      {/* Mobile (<810px) Top Horizontal Curved Lines */}
      <div className="tb-lines-mobile" aria-hidden="true">
        {curves.map((i) => (
          <div
            key={`m-${i}`}
            className="tb-curve-line-top"
            style={{
              height: `${40 + i * 10}px`,
              animationDelay: `${i * 0.25}s`,
            }}
          />
        ))}
      </div>

      {/* Centered Foreground Content */}
      <div className="tb-hero-content">
        {/* Horizontal Ticker Marquee (4x duplicated for seamless loop) */}
        <div className="tb-ticker-wrap" aria-label="Core capabilities">
          <div className="tb-ticker-track">
            {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map(
              (label, idx) => (
                <span key={idx} className="tb-ticker-item">
                  {label}
                </span>
              )
            )}
          </div>
        </div>

        {/* Display Headline */}
        <h1 className="tb-hero-title">
          Knowledge that{" "}
          <span className="tb-hero-serif">thoughtfully</span>
          <sup className="tb-hero-reg">®</sup> makes sense.
        </h1>

        {/* Supporting Subtitle */}
        <p className="tb-hero-subtitle">
          A multimodal AI research workspace for PDFs, audio, YouTube lectures, and web
          sources—open to explore and try without signing in.
        </p>

        {/* Primary & Secondary CTA Row */}
        <div className="tb-cta-row">
          <Link href="/workspace" className="tb-primary-btn">
            Try Workspace Free
          </Link>

          <a href="#capabilities" className="tb-book-btn">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://framerusercontent.com/images/hfneFL6CHBi5BnNvCeOaqU9HqE4.png"
              alt="ThoughtBubble Research Guide"
              className="tb-book-avatar"
              width={40}
              height={40}
            />
            <span className="tb-book-text">
              <span className="tb-book-primary">Overview Features</span>
              <span className="tb-book-secondary">
                <span className="tb-green-dot" />
                <span>No sign-in required</span>
              </span>
            </span>
          </a>
        </div>
      </div>

      {/* Progressive Bottom Blur */}
      <div className="tb-progressive-blur" aria-hidden="true" />
    </section>
  );
}
