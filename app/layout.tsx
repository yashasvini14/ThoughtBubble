import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { isClerkConfigured } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "ThoughtBubble — Your Knowledge. Connected. Understood.",
  description:
    "A minimal, source-grounded AI research workspace for PDFs, audio, YouTube lectures, web sources, and two-speaker AI podcasts.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const body = (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cedarville+Cursive&family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,wght@0,400;0,600;1,400;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="tb-body">{children}</body>
    </html>
  );

  if (isClerkConfigured()) {
    return <ClerkProvider>{body}</ClerkProvider>;
  }

  return body;
}
