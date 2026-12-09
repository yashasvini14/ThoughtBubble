import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/database";
import { getAuthenticatedUserId } from "@/lib/auth";
import { orchestrateSourceIngestion } from "@/lib/ingestion/orchestrator";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const notebookId = searchParams.get("notebookId");

  if (!notebookId) {
    return NextResponse.json({ error: "notebookId parameter is required" }, { status: 400 });
  }

  const sources = await repository.getSources(notebookId);
  return NextResponse.json({ sources });
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let notebookId = "";
    let title = "";
    let type = "";
    let sourceUrl = "";
    let rawText = "";
    let fileBuffer: Buffer | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      notebookId = (formData.get("notebookId") as string) || "notebook-demo-1";
      title = (formData.get("title") as string) || "";
      type = (formData.get("type") as string) || "pdf";
      sourceUrl = (formData.get("sourceUrl") as string) || "";
      rawText = (formData.get("rawText") as string) || "";

      const file = formData.get("file") as File | null;
      if (file) {
        if (!title) title = file.name;
        const arrayBuffer = await file.arrayBuffer();
        fileBuffer = Buffer.from(arrayBuffer);
        const ext = file.name.split(".").pop()?.toLowerCase();
        if (ext === "pdf") type = "pdf";
        else if (ext === "docx") type = "docx";
        else if (ext === "txt") type = "txt";
        else if (ext === "md") type = "md";
        else if (["mp3", "wav", "m4a", "ogg", "flac"].includes(ext || "")) type = "audio";
        else if (["mp4", "webm", "mov", "mkv"].includes(ext || "")) type = "video";
      }
    } else {
      const body = await req.json();
      notebookId = body.notebookId || "notebook-demo-1";
      title = body.title || "";
      type = body.type || "web";
      sourceUrl = body.sourceUrl || "";
      rawText = body.rawText || "";
    }

    if (!title) {
      if (sourceUrl) title = sourceUrl;
      else title = "Untitled Research Source";
    }

    const sourceId = `source_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const userId = await getAuthenticatedUserId(req);

    const sourceRecord = await repository.createSource({
      id: sourceId,
      notebookId,
      userId,
      title,
      type,
      sourceUrl,
      status: "uploading",
      statusMessage: "Received source, initializing pipeline...",
    });

    // Asynchronously orchestrate ingestion pipeline without blocking response
    orchestrateSourceIngestion({
      sourceId,
      notebookId,
      userId,
      title,
      type,
      fileBuffer,
      sourceUrl,
      rawText,
    }).catch((err) => {
      console.error("Async ingestion failed:", err);
    });

    return NextResponse.json({ source: sourceRecord }, { status: 202 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
