import {
  BusinessActivity,
  extractActivities,
  extractExplicitBalanceDue,
  seedActivities,
} from "@/lib/arthalayer";
import { createClient } from "@supabase/supabase-js";

export const DEMO_MERCHANT_ID =
  process.env.DEMO_MERCHANT_ID ?? "00000000-0000-0000-0000-000000000001";
export const FRESH_MERCHANT_ID =
  process.env.FRESH_MERCHANT_ID ?? "00000000-0000-0000-0000-000000000002";
export const MERCHANT_IDS = new Set([DEMO_MERCHANT_ID, FRESH_MERCHANT_ID]);

type ActivityRow = {
  id: string;
  merchant_id: string;
  date: string;
  raw_text: string;
  customer: string;
  items: string[];
  amount: number;
  status: BusinessActivity["status"];
  channel: BusinessActivity["channel"];
  signal: BusinessActivity["signal"];
  confidence: number | null;
  was_corrected: boolean | null;
  created_at: string | null;
};

export function isSupabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error("Supabase environment variables are not configured.");
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function activityFromRow(row: ActivityRow): BusinessActivity {
  return {
    id: row.id,
    date: row.date,
    rawText: row.raw_text,
    customer: row.customer,
    items: row.items,
    amount: row.amount,
    status: row.status,
    channel: row.channel,
    signal: row.signal,
    balanceDue: extractExplicitBalanceDue(row.raw_text),
    confidence: row.confidence ?? undefined,
    wasCorrected: row.was_corrected ?? false,
    createdAt: row.created_at ?? undefined,
  };
}

export function activitiesFromRow(row: ActivityRow): BusinessActivity[] {
  const extracted = extractActivities(row.raw_text);
  const matchingExtraction = extracted.find(
    (activity) => activity.amount === row.amount && activity.signal === row.signal,
  );

  if (extracted.length <= 1 || matchingExtraction) {
    return [activityFromRow(row)];
  }

  return extracted.map((activity, index) => ({
    ...activityFromExtractedRow(row, activity),
    id: `${row.id}-split-${index}`,
    createdAt: row.created_at
      ? new Date(new Date(row.created_at).getTime() + index).toISOString()
      : undefined,
  }));
}

function activityFromExtractedRow(
  row: ActivityRow,
  activity: Omit<BusinessActivity, "id" | "date">,
): BusinessActivity {
  return {
    ...activity,
    id: row.id,
    date: row.date,
    wasCorrected: row.was_corrected ?? false,
    createdAt: row.created_at ?? undefined,
  };
}

export function rowFromActivity(activity: BusinessActivity, merchantId = DEMO_MERCHANT_ID) {
  return {
    id: activity.id,
    merchant_id: merchantId,
    date: activity.date,
    raw_text: activity.rawText,
    customer: activity.customer,
    items: activity.items,
    amount: activity.amount,
    status: activity.status,
    channel: activity.channel,
    signal: activity.signal,
    confidence: activity.confidence ?? null,
    was_corrected: activity.wasCorrected ?? false,
  };
}

export async function ensureDemoMerchant() {
  await ensureMerchant(DEMO_MERCHANT_ID, {
    name: "Sharma Kirana Store",
    business_type: "Kirana / Local Retail",
    location: "India",
  });
}

export async function ensureFreshMerchant() {
  await ensureMerchant(FRESH_MERCHANT_ID, {
    name: "Fresh Demo Shop",
    business_type: "Local Retail",
    location: "India",
  });
}

async function ensureMerchant(
  merchantId: string,
  profile: { name: string; business_type: string; location: string },
) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("merchants").upsert(
    {
      id: merchantId,
      ...profile,
    },
    { onConflict: "id" },
  );

  if (error) throw error;
}

export async function seedDemoActivitiesIfEmpty(merchantId = DEMO_MERCHANT_ID) {
  const supabase = getSupabaseAdmin();
  const { count, error: countError } = await supabase
    .from("business_activities")
    .select("id", { count: "exact", head: true })
    .eq("merchant_id", merchantId);

  if (countError) throw countError;
  if ((count ?? 0) > 0) return;

  const { error } = await supabase
    .from("business_activities")
    .insert(seedActivities.map((activity) => rowFromActivity(activity, merchantId)));

  if (error) throw error;
}

export function normalizeMerchantId(candidate: string | null | undefined) {
  return candidate && MERCHANT_IDS.has(candidate) ? candidate : DEMO_MERCHANT_ID;
}
