import { NextRequest, NextResponse } from "next/server";
import { executeRagChat } from "@/lib/rag";
import { repository } from "@/lib/database";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { notebookId, sessionId, message, sourceIds } = await req.json();

    if (!message || !message.trim()) {
      return NextResponse.json({ error: "Message content is required" }, { status: 400 });
    }

    const userId = await getAuthenticatedUserId(req);
    const effectiveNotebookId = notebookId || "notebook-demo-1";
    let effectiveSessionId = sessionId || `session_${effectiveNotebookId}`;

    await repository.createSession({
      id: effectiveSessionId,
      notebookId: effectiveNotebookId,
      userId,
      title: message.slice(0, 48),
      zepSessionId: effectiveSessionId,
    });

    const ragResult = await executeRagChat({
      notebookId: effectiveNotebookId,
      sessionId: effectiveSessionId,
      userMessage: message,
      sourceIds: Array.isArray(sourceIds) ? sourceIds : undefined,
      userId,
    });

    return NextResponse.json({
      sessionId: effectiveSessionId,
      answer: ragResult.answer,
      citations: ragResult.citations,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const messages = await repository.getMessages(sessionId);
  return NextResponse.json({ messages });
}
