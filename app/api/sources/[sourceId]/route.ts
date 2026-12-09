import { NextRequest, NextResponse } from "next/server";
import { repository, inMemoryDb } from "@/lib/database";
import { milvusService } from "@/lib/milvus/client";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ sourceId: string }> }
) {
  const { sourceId } = await context.params;
  const userId = await getAuthenticatedUserId(req);
  const source = await repository.getSource(sourceId);

  if (!source) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  if (source.userId !== userId && source.userId !== "user_demo") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const chunks = inMemoryDb.getChunksBySource(sourceId);
  return NextResponse.json({ source, chunks });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ sourceId: string }> }
) {
  const { sourceId } = await context.params;
  const userId = await getAuthenticatedUserId(req);
  const source = await repository.getSource(sourceId);

  if (!source) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  if (source.userId !== userId && source.userId !== "user_demo") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  await milvusService.deleteBySourceId(sourceId);
  await repository.deleteSource(sourceId);

  return NextResponse.json({ deleted: true, sourceId });
}
