import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/database";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  const notebooks = await repository.getNotebooks(userId);
  return NextResponse.json({ notebooks });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, description } = body;
    const userId = await getAuthenticatedUserId(req);

    const newNotebook = await repository.createNotebook({
      id: `notebook_${Date.now()}`,
      userId,
      title: title || "Untitled Notebook",
      description: description || "Research workspace for multimodal analysis.",
    });

    return NextResponse.json({ notebook: newNotebook }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
