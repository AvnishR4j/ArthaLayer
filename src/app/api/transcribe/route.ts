import { NextResponse } from "next/server";

const TRANSCRIPTION_MODELS = Array.from(
  new Set([
    process.env.OPENAI_TRANSCRIBE_MODEL,
    "gpt-4o-transcribe",
    "gpt-4o-mini-transcribe",
    "whisper-1",
  ].filter((model): model is string => Boolean(model))),
);

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!isUsableOpenAiKey(apiKey)) {
    return NextResponse.json(
      {
        error:
          "OpenAI API key is missing or invalid. Set a real OPENAI_API_KEY in Vercel Production to enable AI Hindi transcription.",
      },
      { status: 503 },
    );
  }

  const formData = await request.formData().catch(() => null);
  const audio = formData?.get("audio");
  const language = formData?.get("language");

  if (!(audio instanceof File)) {
    return NextResponse.json({ error: "Audio file is required." }, { status: 400 });
  }

  const failures: string[] = [];

  for (const model of TRANSCRIPTION_MODELS) {
    const openAiForm = new FormData();
    openAiForm.append("file", audio, audio.name || "shop-activity.webm");
    openAiForm.append("model", model);
    openAiForm.append(
      "prompt",
      "This is an Indian kirana/MSME shopkeeper transaction note. Expected customer names include Avnish (अवनीश), Anshul (अंशुल), Rahul, Ramesh, Suresh, Priya, Amit, Neha, Jyoti, Farhan, Kavita, and Sharma Traders. Preserve customer names accurately and transcribe Hindi words naturally.",
    );
    if (typeof language === "string" && language.startsWith("hi")) {
      openAiForm.append("language", "hi");
    }

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: openAiForm,
    });

    const data = (await response.json().catch(() => null)) as {
      text?: string;
      error?: { message?: string };
    } | null;

    if (response.ok && data?.text) {
      return NextResponse.json({
        transcript: data.text.trim(),
        source: "openai",
        model,
      });
    }

    failures.push(`${model}: ${data?.error?.message ?? response.statusText}`);
  }

  return NextResponse.json(
    {
      error:
        failures.at(-1) ??
        "Could not transcribe audio. Try again or type the activity manually.",
    },
    { status: 502 },
  );
}

function isUsableOpenAiKey(apiKey: string | undefined) {
  const normalized = apiKey?.trim().replace(/^["']|["']$/g, "");
  return Boolean(normalized && normalized.startsWith("sk-") && normalized.length > 20);
}
