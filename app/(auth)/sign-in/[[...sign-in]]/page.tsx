import React from "react";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { ArrowLeft, User } from "lucide-react";
import { isClerkConfigured } from "@/lib/auth";
import "@/components/workspace/workspace.css";

export default function SignInPage() {
  const clerkReady = isClerkConfigured();

  return (
    <div className="tb-auth-page">
      <Link href="/" className="tb-auth-back">
        <ArrowLeft size={15} /> Back to ThoughtBubble
      </Link>

      {clerkReady ? (
        <SignIn />
      ) : (
        <div className="tb-auth-card">
          <div
            style={{
              fontFamily: "'Source Serif 4', Georgia, serif",
              fontStyle: "italic",
              fontWeight: 600,
              fontSize: "30px",
              letterSpacing: "-0.07em",
            }}
          >
            ThoughtBubble
          </div>
          <h2
            style={{
              margin: "12px 0 4px",
              fontSize: "20px",
              fontWeight: 600,
              letterSpacing: "-0.04em",
            }}
          >
            Sign in to workspace
          </h2>
          <p className="tb-muted-sm">
            Access your research notebooks, source citations, and AI podcast episodes.
          </p>

          <div
            style={{
              margin: "22px 0",
              padding: "14px",
              borderRadius: "14px",
              backgroundColor: "rgb(251, 251, 251)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              fontSize: "12px",
              color: "#6b6b6b",
              textAlign: "left",
              lineHeight: 1.5,
            }}
          >
            <strong style={{ color: "#0a0a0a", display: "block", marginBottom: "4px" }}>
              Clerk Authentication
            </strong>
            Configure <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
            <code>CLERK_SECRET_KEY</code> in <code>.env.local</code> when ready to connect Clerk.
          </div>

          <Link href="/workspace" className="tb-btn-primary" style={{ width: "100%", height: "46px" }}>
            <User size={15} />
            <span>Continue in Guest Mode</span>
          </Link>

          <p className="tb-muted-sm" style={{ marginTop: "16px" }}>
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" style={{ color: "#0a0a0a", fontWeight: 600 }}>
              Sign up
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
