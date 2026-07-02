import { BusinessActivity, seedActivities } from "@/lib/arthalayer";
import {
  DEMO_MERCHANT_ID,
  activityFromRow,
  activitiesFromRow,
  ensureDemoMerchant,
  ensureFreshMerchant,
  getSupabaseAdmin,
  isSupabaseConfigured,
  normalizeMerchantId,
  rowFromActivity,
  seedDemoActivitiesIfEmpty,
} from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const merchantId = normalizeMerchantId(new URL(request.url).searchParams.get("merchantId"));
  const fallbackActivities = merchantId === DEMO_MERCHANT_ID ? seedActivities : [];

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      activities: fallbackActivities,
      source: "local-fallback",
      backendConfigured: false,
      message: "Supabase is not configured. Using local demo data.",
    });
  }

  try {
    await ensureDemoMerchant();
    await ensureFreshMerchant();
    if (merchantId === DEMO_MERCHANT_ID) {
      await seedDemoActivitiesIfEmpty(merchantId);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("business_activities")
      .select("*")
      .eq("merchant_id", merchantId)
      .order("date", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) throw error;

    return NextResponse.json({
      activities: (data ?? []).flatMap(activitiesFromRow),
      source: "supabase",
      backendConfigured: true,
    });
  } catch (caught) {
    return NextResponse.json(
      {
        activities: fallbackActivities,
        source: "local-fallback",
        backendConfigured: true,
        message: caught instanceof Error ? caught.message : "Could not load Supabase data.",
      },
      { status: 200 },
    );
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    activity?: BusinessActivity;
    merchantId?: string;
  } | null;
  const activity = body?.activity;
  const merchantId = normalizeMerchantId(body?.merchantId);

  if (!activity) {
    return NextResponse.json({ error: "Activity is required." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      activity,
      source: "local-fallback",
      backendConfigured: false,
      message: "Supabase is not configured. Record should be kept locally.",
    });
  }

  try {
    await ensureDemoMerchant();
    await ensureFreshMerchant();

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("business_activities")
      .upsert(rowFromActivity(activity, merchantId), { onConflict: "id" })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({
      activity: activityFromRow(data),
      source: "supabase",
      backendConfigured: true,
    });
  } catch (caught) {
    return NextResponse.json(
      {
        activity,
        source: "local-fallback",
        backendConfigured: true,
        message: caught instanceof Error ? caught.message : "Could not save Supabase data.",
      },
      { status: 200 },
    );
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const customer = url.searchParams.get("customer")?.trim();
  const merchantId = normalizeMerchantId(url.searchParams.get("merchantId"));
  const fallbackActivities = merchantId === DEMO_MERCHANT_ID ? seedActivities : [];

  if (!isSupabaseConfigured()) {
    if (customer) {
      return NextResponse.json({
        activities: fallbackActivities.filter((activity) => activity.customer !== customer),
        source: "local-fallback",
        backendConfigured: false,
        message: "Supabase is not configured. Customer was removed locally.",
      });
    }

    return NextResponse.json({
      activities: fallbackActivities,
      source: "local-fallback",
      backendConfigured: false,
      message: "Supabase is not configured. Reset local demo data.",
    });
  }

  try {
    await ensureDemoMerchant();
    await ensureFreshMerchant();

    const supabase = getSupabaseAdmin();
    if (customer) {
      const { error: deleteCustomerError } = await supabase
        .from("business_activities")
        .delete()
        .eq("merchant_id", merchantId)
        .eq("customer", customer);

      if (deleteCustomerError) throw deleteCustomerError;

      const { data, error: selectError } = await supabase
        .from("business_activities")
        .select("*")
        .eq("merchant_id", merchantId)
        .order("date", { ascending: true })
        .order("created_at", { ascending: true });

      if (selectError) throw selectError;

      return NextResponse.json({
        activities: (data ?? []).flatMap(activitiesFromRow),
        source: "supabase",
        backendConfigured: true,
        message: `${customer} removed.`,
      });
    }

    const { error: deleteError } = await supabase
      .from("business_activities")
      .delete()
      .eq("merchant_id", merchantId);

    if (deleteError) throw deleteError;

    if (merchantId === DEMO_MERCHANT_ID) {
      const { error: insertError } = await supabase
        .from("business_activities")
        .insert(seedActivities.map((activity) => rowFromActivity(activity, merchantId)));

      if (insertError) throw insertError;
    }

    const { data, error: selectError } = await supabase
      .from("business_activities")
      .select("*")
      .eq("merchant_id", merchantId)
      .order("date", { ascending: true })
      .order("created_at", { ascending: true });

    if (selectError) throw selectError;

    return NextResponse.json({
      activities: (data ?? []).flatMap(activitiesFromRow),
      source: "supabase",
      backendConfigured: true,
      message: "Demo data reset.",
    });
  } catch (caught) {
    return NextResponse.json(
      {
        activities: fallbackActivities,
        source: "local-fallback",
        backendConfigured: true,
        message: caught instanceof Error ? caught.message : "Could not reset Supabase data.",
      },
      { status: 200 },
    );
  }
}
