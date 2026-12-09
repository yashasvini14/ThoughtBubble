import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/database";
import { getAuthenticatedUserId } from "@/lib/auth";
import { generatePodcastScript } from "@/lib/podcast";
import { synthesizePodcastAudio } from "@/lib/podcast/tts";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const notebookId = searchParams.get("notebookId");

  if (!notebookId) {
    return NextResponse.json({ error: "notebookId is required" }, { status: 400 });
  }

  const podcasts = await repository.getPodcasts(notebookId);
  return NextResponse.json({ podcasts });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { notebookId, title, conversationStyle, durationMinutes, sourceIds } = body;

    const podcastId = `podcast_${Date.now()}`;
    const userId = await getAuthenticatedUserId(req);

    const newPodcast = await repository.createPodcast({
      id: podcastId,
      notebookId: notebookId || "notebook-demo-1",
      userId,
      title: title || "Research Deep Dive Episode",
      conversationStyle: conversationStyle || "educational",
      durationMinutes: durationMinutes || 5,
      sourceIds: sourceIds || [],
      status: "generating_script",
    });

    const script = await generatePodcastScript({
      notebookId: newPodcast.notebookId,
      userId,
      title: newPodcast.title,
      conversationStyle: newPodcast.conversationStyle as any,
      durationMinutes: newPodcast.durationMinutes as any,
      sourceIds: newPodcast.sourceIds || [],
    });

    await repository.updatePodcast(podcastId, {
      status: "generating_audio",
      script,
    });

    const audioResult = await synthesizePodcastAudio(script);

    const completed = await repository.updatePodcast(podcastId, {
      status: "ready",
      audioUrl: audioResult.audioUrl,
      durationSeconds: audioResult.totalDurationSeconds,
    });

    return NextResponse.json({ podcast: completed }, { status: 201 });
  } catch (error: any) {
    console.error("Podcast generation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
