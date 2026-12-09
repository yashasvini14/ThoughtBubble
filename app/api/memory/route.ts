import { NextRequest, NextResponse } from "next/server";
import { zepMemoryService } from "@/lib/zep/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const memoryContext = await zepMemoryService.getSessionContext(sessionId);
  return NextResponse.json({ memory: memoryContext });
}
