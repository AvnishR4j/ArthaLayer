import { extractActivities } from "@/lib/arthalayer";
import { NextResponse } from "next/server";

type AiExtraction = {
  rawText?: string;
  customer?: string;
  items?: string[];
  amount?: number;
  status?: "paid" | "pending";
  channel?: "voice" | "whatsapp" | "manual";
  signal?: "credit_sale" | "cash_sale" | "upi_sale" | "due_recovery" | "inventory";
  balanceDue?: number | null;
  confidence?: number;
};

type AiExtractionResponse = {
  extractions?: AiExtraction[];
};

const EXTRACTION_MODELS = Array.from(
  new Set([
    process.env.OPENAI_EXTRACT_MODEL,
    "gpt-4o-mini",
    "gpt-5-mini",
    "gpt-5.5",
  ].filter((model): model is string => Boolean(model))),
);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { text?: string } | null;
  const text = body?.text?.trim();

  if (!text) {
    return NextResponse.json(
      { error: "Business activity text is required." },
      { status: 400 },
    );
  }

  const aiExtractions = await extractWithAi(text);
  if (aiExtractions?.length) {
    return NextResponse.json({
      extraction: aiExtractions[0],
      extractions: aiExtractions,
      source: "openai",
    });
  }

  const extractions = extractActivities(text);
  return NextResponse.json({ extraction: extractions[0], extractions, source: "rules" });
}

async function extractWithAi(text: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!isUsableOpenAiKey(apiKey)) return null;

  const prompt = [
    "Extract Indian kirana/MSME shopkeeper activity records from Hindi, Hinglish, or English text.",
    "Handle imperfect speech-recognition Hindi. Correct obvious ASR errors using context, but do not invent missing facts.",
    "Transliterate customer names to clean Latin title case, e.g. अंशुल -> Anshul, अवनीश -> Avnish, ज्योति -> Jyoti.",
    "Translate item names to simple English lowercase, e.g. मैगी -> maggi, चावल -> rice, तेल -> oil.",
    "For amounts, understand Hindi number words and digits. 'दस के उधर लिया' means amount 10 and pending credit sale.",
    "Use status pending for उधार, बाकी, बकाया, उधर, लिया without payment. Use paid for paid/cash/UPI/दे दिया/चुकाया.",
    "If no item is clearly present, use ['general sale'].",
    "Return only JSON matching this shape: {\"extractions\":[{\"rawText\":\"original text\",\"customer\":\"Name\",\"items\":[\"item\"],\"amount\":0,\"status\":\"paid|pending\",\"channel\":\"voice\",\"signal\":\"credit_sale|cash_sale|upi_sale|due_recovery|inventory\",\"balanceDue\":null,\"confidence\":0.0}]}",
  ].join("\n");

  for (const model of EXTRACTION_MODELS) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt },
          { role: "user", content: text },
        ],
      }),
    }).catch(() => null);

    if (!response?.ok) {
      const errorData = (await response?.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      console.warn("OpenAI extraction failed", {
        model,
        status: response?.status,
        message: errorData?.error?.message ?? response?.statusText ?? "request failed",
      });
      continue;
    }

    const data = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;
    const content = data?.choices?.[0]?.message?.content;
    if (!content) continue;

    const parsed = parseAiExtraction(content, text);
    if (parsed?.length) return parsed;
  }

  return null;
}

function isUsableOpenAiKey(apiKey: string | undefined) {
  const normalized = apiKey?.trim().replace(/^["']|["']$/g, "");
  return Boolean(normalized && normalized.startsWith("sk-") && normalized.length > 20);
}

function parseAiExtraction(content: string, rawText: string) {
  const parsed = safeParseJson(content);
  if (!parsed) return null;

  const extractions = parsed.extractions;
  if (!Array.isArray(extractions)) return null;

  return extractions
    .map((extraction) => {
      const customer = sanitizeCustomer(extraction.customer);
      const amount = Math.max(0, Number(extraction.amount) || 0);
      const status = extraction.status === "pending" ? "pending" : "paid";
      const signal = sanitizeSignal(extraction.signal, status);

      return {
        rawText,
        customer,
        items: sanitizeItems(extraction.items),
        amount,
        status,
        channel: extraction.channel === "manual" || extraction.channel === "whatsapp" ? extraction.channel : "voice",
        signal,
        balanceDue:
          typeof extraction.balanceDue === "number" && extraction.balanceDue >= 0
            ? extraction.balanceDue
            : undefined,
        confidence: clampConfidence(extraction.confidence),
        riskNote:
          clampConfidence(extraction.confidence) < 0.75
            ? "Needs owner review before adding to business records."
            : "Ready to confirm after owner review.",
      };
    })
    .filter((extraction) => extraction.customer && extraction.amount >= 0);
}

function safeParseJson(content: string) {
  try {
    return JSON.parse(content) as AiExtractionResponse;
  } catch {
    return null;
  }
}

function sanitizeCustomer(customer: string | undefined) {
  const value = customer?.trim().replace(/\s+/g, " ");
  return value || "Unknown Customer";
}

function sanitizeItems(items: string[] | undefined) {
  const cleaned = (items ?? [])
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return cleaned.length ? cleaned : ["general sale"];
}

function sanitizeSignal(signal: AiExtraction["signal"], status: "paid" | "pending") {
  const allowed = new Set(["credit_sale", "cash_sale", "upi_sale", "due_recovery", "inventory"]);
  if (signal && allowed.has(signal)) return signal;
  return status === "pending" ? "credit_sale" : "cash_sale";
}

function clampConfidence(confidence: number | undefined) {
  if (typeof confidence !== "number" || Number.isNaN(confidence)) return 0.82;
  return Math.min(1, Math.max(0, confidence));
}
