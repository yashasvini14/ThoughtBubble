"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronUp } from "lucide-react";

const HORIZONTAL_LINKS = [
  { label: "Capabilities", href: "#capabilities" },
  { label: "RAG Chat", href: "#rag-preview" },
  { label: "Podcast Studio", href: "#podcast-preview" },
  { label: "Workflow", href: "#workflow" },
  { label: "Workspace", href: "/workspace" },
];

const DRAWER_LINKS = [
  { label: "Capabilities", href: "#capabilities" },
  { label: "RAG & Citations", href: "#rag-preview" },
  { label: "Podcast Studio", href: "#podcast-preview" },
  { label: "Workflow", href: "#workflow" },
  { label: "Open Workspace (Guest)", href: "/workspace" },
  { label: "Sign In", href: "/sign-in" },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <header className="tb-nav-wrapper">
        <div className="tb-nav-inner">
          <Link href="/" className="tb-logo" onClick={() => setMenuOpen(false)}>
            <span>ThoughtBubble</span>
            <span className="tb-logo-reg">®</span>
          </Link>

          {/* Horizontal Bar Links */}
          <nav className="tb-nav-links" aria-label="Horizontal navigation">
            {HORIZONTAL_LINKS.map((item) => (
              <Link key={item.label} href={item.href} className="tb-nav-link">
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right: Sign In + Menu Pill */}
          <div className="tb-nav-actions">
            <Link
              href="/sign-in"
              className="tb-signin-btn"
              onClick={() => setMenuOpen(false)}
            >
              Sign In
            </Link>

            <button
              type="button"
              className="tb-menu-btn"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span>{menuOpen ? "Close" : "Menu"}</span>
              <ChevronUp
                className={`tb-menu-chevron ${menuOpen ? "is-open" : ""}`}
                size={16}
              />
            </button>
          </div>
        </div>
      </header>

      <div
        className={`tb-drawer ${menuOpen ? "is-open" : ""}`}
        aria-hidden={!menuOpen}
      >
        <nav className="tb-drawer-nav" aria-label="Full navigation">
          {DRAWER_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="tb-drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <footer className="tb-drawer-footer">
          <span>© {new Date().getFullYear()} ThoughtBubble AI. All rights reserved.</span>
          <span>Explore everything freely — no sign-in required.</span>
        </footer>
      </div>
    </>
  );
}
