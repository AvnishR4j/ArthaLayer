import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    activityId?: string;
    rawText?: string;
    originalExtraction?: unknown;
    confirmedExtraction?: unknown;
  } | null;

  if (!body?.activityId || !body.rawText || !body.originalExtraction || !body.confirmedExtraction) {
    return NextResponse.json({ error: "Correction payload is incomplete." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      saved: false,
      source: "local-fallback",
      backendConfigured: false,
      message: "Supabase is not configured. Correction was not persisted.",
    });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("extraction_corrections").insert({
      activity_id: body.activityId,
      raw_text: body.rawText,
      original_extraction: body.originalExtraction,
      confirmed_extraction: body.confirmedExtraction,
    });

    if (error) throw error;

    return NextResponse.json({
      saved: true,
      source: "supabase",
      backendConfigured: true,
    });
  } catch (caught) {
    return NextResponse.json(
      {
        saved: false,
        source: "local-fallback",
        backendConfigured: true,
        message: caught instanceof Error ? caught.message : "Could not save correction.",
      },
      { status: 200 },
    );
  }
}
