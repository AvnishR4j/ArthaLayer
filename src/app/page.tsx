"use client";

import {
  BusinessActivity,
  ExtractedActivity,
  ShopProfile,
  calculateMetrics,
  formatCurrency,
  formatWorkingCapitalRange,
  generateShopLenderSummary,
  seedActivities,
  summarizeCustomerLedgers,
} from "@/lib/arthalayer";
import { FileText, ListChecks, Mic, PackageSearch, UsersRound } from "lucide-react";
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";

const sampleInputs = [
  "Ramesh bought 2 kg rice and 1 oil packet, INR 450 pending.",
  "Priya paid INR 720 by UPI for milk, sugar and biscuits.",
  "Amit cleared INR 900 old due today.",
  "Neha paid 890 rupees pending dues.",
  "Suresh clear baaki 640.",
];

const inventorySignals = [
  { item: "Rice", stock: "Low", movement: "Fast moving", action: "Reorder 25 kg" },
  { item: "Oil", stock: "Stable", movement: "Repeat demand", action: "Watch next 3 days" },
  { item: "Dal", stock: "Medium", movement: "Wholesale demand", action: "Bundle offer" },
];

type ActivitiesResponse = {
  activities?: BusinessActivity[];
  source?: "supabase" | "local-fallback";
  backendConfigured?: boolean;
  message?: string;
};

const LOCAL_ACTIVITIES_KEY = "arthalayer.activities.v1";
const LOCAL_SHOP_MODE_KEY = "arthalayer.shopMode.v1";
const LOCAL_SHOP_PROFILES_KEY = "arthalayer.shopProfiles.v1";
const DEMO_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
const FRESH_MERCHANT_ID = "00000000-0000-0000-0000-000000000002";
const defaultShopProfiles: Record<ShopMode, ShopProfile> = {
  demo: {
    id: DEMO_MERCHANT_ID,
    name: "Sharma Kirana Store",
    ownerName: "Demo Owner",
    businessType: "Kirana / Local Retail",
    location: "India",
    contact: "",
  },
  fresh: {
    id: FRESH_MERCHANT_ID,
    name: "Fresh Demo Shop",
    ownerName: "Shop Owner",
    businessType: "Local Retail",
    location: "India",
    contact: "",
  },
};
type ShopMode = "demo" | "fresh";
type AppView = "capture" | "customers" | "records" | "inventory" | "report";
type RecordingState = "idle" | "recording" | "uploading" | "transcribing";
const MAX_RECORDING_SECONDS = 20;

type BrowserSpeechRecognitionAlternative = {
  transcript: string;
};

type BrowserSpeechRecognitionResult = {
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative | undefined;
};

type BrowserSpeechRecognitionEvent = {
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult | undefined;
  };
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

export default function Home() {
  const [activities, setActivities] = useState<BusinessActivity[]>(seedActivities);
  const [shopMode, setShopMode] = useState<ShopMode>(() => readInitialShopMode());
  const [shopProfiles, setShopProfiles] = useState<Record<ShopMode, ShopProfile>>(() =>
    readInitialShopProfiles(),
  );
  const [activityText, setActivityText] = useState("");
  const [extractions, setExtractions] = useState<ExtractedActivity[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [speechLanguage, setSpeechLanguage] = useState("en-IN");
  const [speechNotice, setSpeechNotice] = useState("");
  const [error, setError] = useState("");
  const [syncStatus, setSyncStatus] = useState("Loading records...");
  const [isSyncing, setIsSyncing] = useState(false);
  const [deletingCustomer, setDeletingCustomer] = useState<string | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [activeView, setActiveView] = useState<AppView>("capture");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const browserSpeechRef = useRef<BrowserSpeechRecognition | null>(null);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const liveTranscriptRef = useRef("");
  const originalExtractionsRef = useRef<ExtractedActivity[]>([]);
  const mobileContentRef = useRef<HTMLDivElement | null>(null);
  const activeShop = shopProfiles[shopMode];
  const activeMerchantId = activeShop.id;
  const metrics = useMemo(() => calculateMetrics(activities), [activities]);
  const lenderSummary = useMemo(
    () => generateShopLenderSummary(metrics, activeShop.name),
    [metrics, activeShop.name],
  );

  useEffect(() => {
    if (recordingState !== "recording") return undefined;

    const timer = window.setInterval(() => {
      setRecordingSeconds((current) => Math.min(current + 1, MAX_RECORDING_SECONDS));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [recordingState]);
  const recentActivities = [...activities].reverse().slice(0, 5);
  const customerProfiles = useMemo(() => summarizeCustomerLedgers(activities), [activities]);
  const reportDate = useMemo(
    () =>
      new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    [],
  );
  const reportNumber = useMemo(() => {
    const stamp = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    return `ALR/MSME/${stamp}/001`;
  }, []);
  const topCustomerProfiles = customerProfiles.slice(0, 5);
  const normalizedCustomerSearch = customerSearch.trim().toLowerCase();
  const visibleCustomerProfiles = useMemo(() => {
    if (!normalizedCustomerSearch) return customerProfiles;

    return customerProfiles.filter((profile) => {
      const customerMatch = profile.customer.toLowerCase().includes(normalizedCustomerSearch);
      const itemMatch = profile.items.some((item) =>
        item.toLowerCase().includes(normalizedCustomerSearch),
      );
      return customerMatch || itemMatch;
    });
  }, [customerProfiles, normalizedCustomerSearch]);
  const selectedProfile = selectedCustomer
    ? (visibleCustomerProfiles.find((profile) => profile.customer === selectedCustomer) ?? null)
    : null;
  const selectedCustomerActivities = selectedProfile
    ? [...selectedProfile.activities].sort((first, second) => second.date.localeCompare(first.date))
    : [];
  const hasActivityText = activityText.trim().length > 0;
  const showInventoryOrRecords = activeView === "inventory" || activeView === "records";
  const mobileNavItems = [
    { view: "capture" as const, label: "Capture", navLabel: "Capture", icon: Mic },
    { view: "customers" as const, label: "Customers", navLabel: "Ledger", icon: UsersRound },
    { view: "records" as const, label: "Records", navLabel: "Records", icon: ListChecks },
    { view: "inventory" as const, label: "Inventory", navLabel: "Stock", icon: PackageSearch },
    { view: "report" as const, label: "Report", navLabel: "Report", icon: FileText },
  ];

  useEffect(() => {
    let isMounted = true;

    async function loadActivities() {
      setIsSyncing(true);
      try {
        const response = await fetch(`/api/activities?merchantId=${activeMerchantId}`, {
          cache: "no-store",
        });
        const data = (await response.json()) as ActivitiesResponse;

        if (!response.ok || !data.activities) {
          throw new Error(data.message ?? "Could not load activities.");
        }

        if (!isMounted) return;
        setActivities(data.activities);
        persistLocalActivities(data.activities, activeMerchantId);
        setSyncStatus(
          data.source === "supabase"
            ? "Synced with Supabase"
            : "Local fallback - add Supabase env vars for cloud sync",
        );
      } catch (caught) {
        if (!isMounted) return;
        const localActivities = readLocalActivities(activeMerchantId);
        setActivities(localActivities);
        setSyncStatus(
          caught instanceof Error
            ? `Local data - backend unavailable: ${caught.message}`
            : "Local data - backend unavailable",
        );
      } finally {
        if (isMounted) setIsSyncing(false);
      }
    }

    loadActivities();

    return () => {
      isMounted = false;
    };
  }, [activeMerchantId]);

  async function handleExtract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await extractFromText(activityText);
  }

  async function extractFromText(text: string) {
    setError("");
    setIsExtracting(true);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = (await response.json()) as {
        extraction?: ExtractedActivity;
        extractions?: ExtractedActivity[];
        error?: string;
      };

      if (!response.ok || !data.extraction) {
        throw new Error(data.error ?? "Could not extract business activity.");
      }

      const extractedRecords = data.extractions?.length ? data.extractions : [data.extraction];
      originalExtractionsRef.current = extractedRecords;
      setExtractions(extractedRecords);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Extraction failed.");
    } finally {
      setIsExtracting(false);
    }
  }

  async function confirmExtraction() {
    if (!extractions.length) return;

    const now = Date.now();
    const records: BusinessActivity[] = extractions.map((extraction, index) => {
      const original = originalExtractionsRef.current[index];

      return {
        ...extraction,
        rawText: alignRawTextWithCustomer(
          extraction.rawText,
          original?.customer,
          extraction.customer,
        ),
        id: `act-${now}-${index}`,
        date: new Date().toISOString().slice(0, 10),
        confidence: extraction.confidence,
        wasCorrected: JSON.stringify(extraction) !== JSON.stringify(original),
        createdAt: new Date(now + index).toISOString(),
      };
    });

    const nextActivities = [...activities, ...records];
    setActivities(nextActivities);
    persistLocalActivities(nextActivities, activeMerchantId);
    setSelectedCustomer(records[0].customer);
    setCustomerSearch(records[0].customer);
    setActiveView("customers");
    setExtractions([]);
    setActivityText("");
    setIsSyncing(true);
    setSyncStatus(records.length > 1 ? "Saving records..." : "Saving record...");

    try {
      const responses = await Promise.all(
        records.map(async (record) => {
          const response = await fetch("/api/activities", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ activity: record, merchantId: activeMerchantId }),
          });
          const data = (await response.json()) as {
            activity?: BusinessActivity;
            source?: "supabase" | "local-fallback";
            message?: string;
          };

          if (!response.ok) {
            throw new Error(data.message ?? "Could not save record.");
          }

          return data;
        }),
      );
      const savedToSupabase = responses.every((response) => response.source === "supabase");
      await Promise.all(
        records.map((record, index) => {
          const original = originalExtractionsRef.current[index];
          if (!record.wasCorrected || !original) return Promise.resolve();

          return fetch("/api/corrections", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              activityId: record.id,
              rawText: record.rawText,
              originalExtraction: original,
              confirmedExtraction: extractions[index],
            }),
          }).catch(() => null);
        }),
      );

      setSyncStatus(
        savedToSupabase
          ? `${records.length} record${records.length === 1 ? "" : "s"} saved to Supabase`
          : "Saved locally - Supabase not configured",
      );
    } catch (caught) {
      setSyncStatus(
        caught instanceof Error
          ? `Saved locally - backend save failed: ${caught.message}`
          : "Saved locally - backend save failed",
      );
    } finally {
      originalExtractionsRef.current = [];
      setIsSyncing(false);
    }
  }

  function clearActivityInput() {
    setActivityText("");
    setExtractions([]);
    originalExtractionsRef.current = [];
    setError("");
    setSpeechNotice("");
  }

  function updateExtraction(index: number, patch: Partial<ExtractedActivity>) {
    setExtractions((current) =>
      current.map((extraction, extractionIndex) =>
        extractionIndex === index ? { ...extraction, ...patch } : extraction,
      ),
    );
  }

  function updateExtractionItems(index: number, value: string) {
    updateExtraction(index, {
      items: value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    });
  }

  function switchShopMode(nextMode: ShopMode) {
    setShopMode(nextMode);
    setSelectedCustomer(null);
    setCustomerSearch("");
    setExtractions([]);
    setActivityText("");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LOCAL_SHOP_MODE_KEY, nextMode);
    }
  }

  function updateShopProfile(patch: Partial<ShopProfile>) {
    setShopProfiles((current) => {
      const next = {
        ...current,
        [shopMode]: {
          ...current[shopMode],
          ...patch,
        },
      };

      if (typeof window !== "undefined") {
        window.localStorage.setItem(LOCAL_SHOP_PROFILES_KEY, JSON.stringify(next));
      }

      return next;
    });
  }

  function switchMobileView(view: AppView) {
    setActiveView(view);
    window.setTimeout(() => {
      mobileContentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  async function resetDemoData() {
    setIsSyncing(true);
    setSyncStatus("Resetting demo data...");

    try {
      const response = await fetch(`/api/activities?merchantId=${activeMerchantId}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as ActivitiesResponse;

      if (!response.ok || !data.activities) {
        throw new Error(data.message ?? "Could not reset demo data.");
      }

      setActivities(data.activities);
      persistLocalActivities(data.activities, activeMerchantId);
      setSelectedCustomer(null);
      setCustomerSearch("");
      setSyncStatus(
        data.source === "supabase" ? "Demo data reset in Supabase" : "Demo data reset locally",
      );
    } catch (caught) {
      const fallbackActivities = shopMode === "demo" ? seedActivities : [];
      setActivities(fallbackActivities);
      persistLocalActivities(fallbackActivities, activeMerchantId);
      setSelectedCustomer(null);
      setCustomerSearch("");
      setSyncStatus(
        caught instanceof Error
          ? `Demo data reset locally. Backend reset failed: ${caught.message}`
          : "Demo data reset locally.",
      );
    } finally {
      setIsSyncing(false);
    }
  }

  async function deleteCustomerProfile(customer: string) {
    const profile = customerProfiles.find((candidate) => candidate.customer === customer);
    const recordCount = profile?.recordCount ?? 0;
    const confirmed = window.confirm(
      `Remove ${customer} from the ledger? This will delete ${recordCount} record${
        recordCount === 1 ? "" : "s"
      } for this customer.`,
    );

    if (!confirmed) return;

    const nextActivities = activities.filter((activity) => activity.customer !== customer);
    setActivities(nextActivities);
    persistLocalActivities(nextActivities, activeMerchantId);
    setSelectedCustomer(null);
    setCustomerSearch("");
    setDeletingCustomer(customer);
    setIsSyncing(true);
    setSyncStatus(`Removing ${customer}...`);

    try {
      const response = await fetch(
        `/api/activities?merchantId=${activeMerchantId}&customer=${encodeURIComponent(customer)}`,
        { method: "DELETE" },
      );
      const data = (await response.json()) as ActivitiesResponse;

      if (!response.ok || !data.activities) {
        throw new Error(data.message ?? "Could not remove customer.");
      }

      const confirmedActivities =
        data.source === "supabase" ? data.activities : nextActivities;
      setActivities(confirmedActivities);
      persistLocalActivities(confirmedActivities, activeMerchantId);
      setSyncStatus(
        data.source === "supabase"
          ? `${customer} removed from Supabase`
          : `${customer} removed locally`,
      );
    } catch (caught) {
      setSyncStatus(
        caught instanceof Error
          ? `${customer} removed locally. Backend delete failed: ${caught.message}`
          : `${customer} removed locally. Backend delete failed.`,
      );
    } finally {
      setDeletingCustomer(null);
      setIsSyncing(false);
    }
  }

  async function toggleVoiceCapture() {
    setError("");
    setSpeechNotice("");

    if (recordingState === "recording") {
      setRecordingState("uploading");
      stopBrowserSpeechRecognition();
      mediaRecorderRef.current?.stop();
      setSpeechNotice("Recording stopped. Sending audio to AI transcription...");
      return;
    }

    if (!canUseInAppRecorder()) {
      openNativeAudioCapture();
      return;
    }

    try {
      setSpeechNotice("Requesting microphone permission...");
      setRecordingSeconds(0);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const mimeType = getAudioMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      audioChunksRef.current = [];
      liveTranscriptRef.current = "";

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });
        audioChunksRef.current = [];
        await transcribeAudio(blob, liveTranscriptRef.current.trim());
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      const browserSpeechStarted = startBrowserSpeechRecognition();
      setRecordingState("recording");
      setSpeechNotice(
        browserSpeechStarted
          ? "Listening now. Live text may appear here; final AI transcription runs after Stop."
          : "Recording audio. The text will appear only after you tap Stop recording.",
      );

      window.setTimeout(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          setRecordingState("uploading");
          stopBrowserSpeechRecognition();
          mediaRecorderRef.current.stop();
          setSpeechNotice(
            `Recording stopped after ${MAX_RECORDING_SECONDS} seconds. Sending audio to AI...`,
          );
        }
      }, MAX_RECORDING_SECONDS * 1000);
    } catch {
      setRecordingState("idle");
      openNativeAudioCapture(
        "In-app microphone recording is blocked. Record or choose a voice note from your phone instead.",
      );
    }
  }

  function canUseInAppRecorder() {
    return Boolean(
      typeof window !== "undefined" &&
        "MediaRecorder" in window &&
        navigator.mediaDevices?.getUserMedia,
    );
  }

  function openNativeAudioCapture(message?: string) {
    setSpeechNotice(
      message ??
        "This browser cannot record inside the page. Record or choose a voice note from your phone.",
    );
    audioFileInputRef.current?.click();
  }

  async function handleAudioFileCapture(file: File | null | undefined) {
    if (!file) return;

    setError("");
    setExtractions([]);
    liveTranscriptRef.current = "";
    await transcribeAudio(file);
  }

  async function transcribeAudio(blob: Blob, fallbackTranscript = "") {
    setRecordingState("transcribing");
    setSpeechNotice(
      fallbackTranscript
        ? "AI is checking the captured transcript..."
        : "AI is transcribing the shop activity...",
    );

    try {
      if (blob.size < 1200) {
        if (fallbackTranscript) {
          setSpeechNotice("Using browser-captured transcript. AI is preparing structured records...");
          await extractFromText(fallbackTranscript);
          return;
        }

        throw new Error(
          "No clear audio was captured. Check microphone permission, speak closer to the mic, and try again.",
        );
      }

      const formData = new FormData();
      const extension = blob.type.includes("mp4")
        ? "mp4"
        : blob.type.includes("ogg")
          ? "ogg"
          : "webm";
      formData.append("audio", blob, `shop-activity.${extension}`);
      formData.append("language", speechLanguage);

      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as { transcript?: string; error?: string };

      if (!response.ok || !data.transcript) {
        if (fallbackTranscript) {
          setActivityText(fallbackTranscript);
          setExtractions([]);
          setSpeechNotice(
            data.error
              ? `${data.error} Using browser-captured transcript for now.`
              : "OpenAI transcription is temporarily unavailable, so ArthaLayer is using the browser-captured transcript.",
          );
          await extractFromText(fallbackTranscript);
          return;
        }

        throw new Error(data.error ?? "Could not transcribe audio.");
      }

      setActivityText(data.transcript);
      setExtractions([]);
      setSpeechNotice("Voice transcribed. AI is preparing structured records...");
      await extractFromText(data.transcript);
    } catch (caught) {
      setSpeechNotice(
        caught instanceof Error
          ? `${caught.message} You can still type the activity manually.`
          : "Could not transcribe audio. You can still type the activity manually.",
      );
    } finally {
      setRecordingState("idle");
      setRecordingSeconds(0);
      mediaRecorderRef.current = null;
    }
  }

  function getAudioMimeType() {
    const candidates = [
      "audio/mp4",
      "audio/mp4;codecs=mp4a.40.2",
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
    ];
    return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) ?? "";
  }

  function startBrowserSpeechRecognition() {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) return false;

    try {
      const recognition = new Recognition();
      recognition.lang = speechLanguage;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 5;
      recognition.onresult = (event) => {
        const transcriptParts: string[] = [];

        for (let index = 0; index < event.results.length; index += 1) {
          const transcript = pickBestSpeechTranscript(event.results[index]);
          if (transcript) {
            transcriptParts.push(transcript.trim());
          }
        }

        const transcript = normalizeLiveSpeechTranscript(
          transcriptParts.join(" ").replace(/\s+/g, " ").trim(),
        );
        if (!transcript) return;

        liveTranscriptRef.current = transcript;
        setActivityText(transcript);
        setExtractions([]);
      };
      recognition.onerror = () => {
        browserSpeechRef.current = null;
      };
      recognition.onend = () => {
        browserSpeechRef.current = null;
      };
      recognition.start();
      browserSpeechRef.current = recognition;
      return true;
    } catch {
      browserSpeechRef.current = null;
      return false;
    }
  }

  function pickBestSpeechTranscript(result: BrowserSpeechRecognitionResult | undefined) {
    if (!result) return "";

    const alternatives = Array.from({ length: result.length }, (_, index) => result[index]?.transcript)
      .filter((transcript): transcript is string => Boolean(transcript?.trim()));

    if (!alternatives.length) return "";

    return alternatives.reduce((best, transcript) =>
      scoreSpeechTranscript(transcript) > scoreSpeechTranscript(best) ? transcript : best,
    );
  }

  function scoreSpeechTranscript(transcript: string) {
    const normalized = transcript.toLowerCase().replace(/[\s.'’`-]/g, "");

    return Object.values(customerVariantMap).flat().some((variant) =>
      normalized.includes(normalizeNameForSpeechScore(variant)),
    )
      ? 2
      : 1;
  }

  function normalizeLiveSpeechTranscript(transcript: string) {
    return transcript
      .replace(/^\s*ऐश(?=\s+ने\b|\s)/, "अवनीश")
      .replace(/^\s*(अंशुला|अंसुला|अंसुल|अंशूल|अंशोल|अंचल|अंचुल|अन्शुल)(?=\s+ने\b|\s)/, "अंशुल")
      .replace(/\b(avanish|awanish|avenish|abnish|amnish|agnish)\b/gi, "Avnish")
      .replace(/\b(anshula|anshaula|anchal|anchul)\b/gi, "Anshul");
  }

  function stopBrowserSpeechRecognition() {
    const recognition = browserSpeechRef.current;
    if (!recognition) return;

    recognition.onend = null;
    recognition.onerror = null;
    recognition.onresult = null;
    recognition.stop();
    browserSpeechRef.current = null;
  }

  function formatRecordingDuration(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${remainingSeconds}`;
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] pb-24 text-[#11212f] lg:pb-0">
      <section className="hidden border-b border-[#dbe4dc] bg-[#0c3545] text-white lg:block">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-5 md:grid-cols-[1fr_0.72fr] md:px-8 md:py-7 lg:gap-8">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#16815d] px-4 py-2 text-sm font-bold">
                ArthaLayer MVP
              </span>
              <span className="hidden rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/80 sm:inline-flex">
                Round 2 prototype
              </span>
              <span className="hidden rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/80 md:inline-flex">
                AI + Digital Transformation + FinTech
              </span>
              <span className="rounded-full border border-white/20 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white/75">
                {isSyncing ? "Syncing..." : compactSyncStatus(syncStatus)}
              </span>
            </div>
            <h1 className="max-w-4xl text-2xl font-black leading-tight tracking-normal md:text-4xl">
              AI financial identity for informal MSMEs.
            </h1>
            <p className="mt-3 hidden max-w-3xl text-base leading-7 text-white/75 sm:block">
              ArthaLayer converts messy shop activity from voice-like entries,
              WhatsApp messages, dues, payments, and inventory movement into
              structured business intelligence and lender-ready evidence.
            </p>
          </div>

          <div className="rounded-[20px] border border-white/10 bg-white/8 p-3 shadow-xl md:p-4">
            <div className="rounded-[16px] bg-[#f8fbf8] p-4 text-[#11212f]">
              <p className="text-xs font-bold uppercase tracking-wide text-[#16815d]">
                Loan-readiness signal
              </p>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-4xl font-black text-[#0c3545] md:text-5xl">
                  {metrics.loanReadinessScore}
                </span>
                <span className="mb-2 text-lg font-black text-[#16815d]">/100</span>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#dfe9e3]">
                <div
                  className="h-full rounded-full bg-[#16815d]"
                  style={{ width: `${metrics.loanReadinessScore}%` }}
                />
              </div>
              <p className="mt-3 line-clamp-3 text-xs font-semibold leading-5 text-[#5d6d77] md:text-sm md:leading-6">
                {lenderSummary}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#dbe4dc] bg-[#0c3545] px-4 py-4 text-white lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-black">ArthaLayer</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-white/65">
              {compactSyncStatus(syncStatus)}
            </p>
          </div>
          <div className="rounded-2xl bg-white px-4 py-3 text-right text-[#0c3545]">
            <p className="text-xs font-black uppercase tracking-wide text-[#16815d]">Score</p>
            <p className="text-2xl font-black">{metrics.loanReadinessScore}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <MiniMetric label="Sales" value={formatCurrency(metrics.totalSales)} />
          <MiniMetric label="Dues" value={formatCurrency(metrics.pendingDues)} tone="amber" />
        </div>
      </section>

      <section className="mx-auto hidden max-w-7xl gap-3 px-4 py-5 sm:grid-cols-2 md:grid-cols-4 md:gap-6 md:px-8 md:py-8 lg:grid">
        <MetricCard label="Recorded sales" value={formatCurrency(metrics.totalSales)} />
        <MetricCard label="Pending dues" value={formatCurrency(metrics.pendingDues)} tone="amber" />
        <MetricCard label="Due recovery" value={`${metrics.dueRecoveryRate}%`} />
        <MetricCard label="Repeat customers" value={`${metrics.repeatCustomers}`} />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-5 md:px-8">
        <div className="grid gap-3 rounded-[24px] border border-[#dbe4dc] bg-white p-4 shadow-sm lg:grid-cols-[auto_1fr] lg:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-[#16815d]">
              Workspace
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["demo", "fresh"] as ShopMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => switchShopMode(mode)}
                  className={`rounded-full px-4 py-2 text-sm font-black capitalize transition ${
                    shopMode === mode
                      ? "bg-[#0c3545] text-white"
                      : "border border-[#dbe4dc] bg-white text-[#0c3545] hover:bg-[#eef6f2]"
                  }`}
                >
                  {mode === "demo" ? "Demo shop" : "Fresh shop"}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-2 md:grid-cols-4">
            <ProfileInput
              label="Shop"
              value={activeShop.name}
              onChange={(value) => updateShopProfile({ name: value })}
            />
            <ProfileInput
              label="Owner"
              value={activeShop.ownerName}
              onChange={(value) => updateShopProfile({ ownerName: value })}
            />
            <ProfileInput
              label="Type"
              value={activeShop.businessType}
              onChange={(value) => updateShopProfile({ businessType: value })}
            />
            <ProfileInput
              label="Location"
              value={activeShop.location}
              onChange={(value) => updateShopProfile({ location: value })}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto hidden max-w-7xl flex-col gap-3 px-4 pb-5 md:flex-row md:items-center md:justify-between md:px-8 lg:flex">
        <p className="text-sm font-semibold leading-6 text-[#5d6d77]">
          Backend status: <span className="font-black text-[#0c3545]">{syncStatus}</span>
        </p>
        <button
          type="button"
          onClick={resetDemoData}
          disabled={isSyncing}
          className="rounded-full border border-[#dbe4dc] bg-white px-5 py-3 text-sm font-black text-[#0c3545] transition hover:bg-[#eef6f2] disabled:cursor-wait disabled:opacity-60"
        >
          {shopMode === "demo" ? "Reset demo data" : "Clear fresh shop"}
        </button>
      </section>

      <div ref={mobileContentRef} className="lg:hidden" />

      <section
        className={`mx-auto max-w-7xl gap-5 px-4 pb-28 md:grid-cols-[1fr_0.85fr] md:gap-6 md:px-8 md:pb-10 lg:grid ${
          activeView === "capture" ? "grid" : "hidden"
        }`}
      >
        <div className="rounded-[20px] border border-[#dbe4dc] bg-white p-4 shadow-sm md:rounded-[24px] md:p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
                AI activity capture
              </p>
              <h2 className="mt-2 text-xl font-black tracking-normal text-[#0c3545] md:text-2xl">
                Convert one messy shop entry into structured business records.
              </h2>
            </div>
            <div className="flex flex-wrap gap-2 md:justify-end">
              {sampleInputs.map((sample) => (
                <button
                  key={sample}
                  onClick={() => {
                    setActivityText(sample);
                    setExtractions([]);
                  }}
                  className="rounded-full border border-[#dbe4dc] px-3 py-2 text-xs font-bold text-[#0c3545] transition hover:bg-[#eef6f2]"
                >
                  Sample
                </button>
              ))}
            </div>
          </div>

          <form className="mt-6" onSubmit={handleExtract}>
            <label htmlFor="activity" className="text-sm font-bold text-[#445763]">
              Shopkeeper activity text or voice transcript
            </label>
            <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-3 md:flex-row md:items-center md:justify-between">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_auto_1fr] md:flex md:flex-wrap">
                <input
                  ref={audioFileInputRef}
                  type="file"
                  accept="audio/*"
                  capture
                  className="hidden"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    void handleAudioFileCapture(file);
                  }}
                />
                <button
                  type="button"
                  onClick={toggleVoiceCapture}
                  disabled={recordingState === "uploading" || recordingState === "transcribing"}
                  className={`rounded-full px-5 py-3 text-sm font-black transition ${
                    recordingState === "recording"
                      ? "bg-[#b74035] text-white hover:bg-[#983128]"
                      : "bg-[#16815d] text-white hover:bg-[#12694d]"
                  } disabled:cursor-wait disabled:opacity-70`}
                >
                  {recordingState === "recording"
                    ? "Stop recording"
                    : recordingState === "uploading"
                      ? "Uploading..."
                      : recordingState === "transcribing"
                        ? "Transcribing..."
                        : "Record voice"}
                </button>
                <button
                  type="button"
                  onClick={() => openNativeAudioCapture()}
                  disabled={recordingState !== "idle"}
                  className="rounded-full border border-[#dbe4dc] bg-white px-5 py-3 text-sm font-black text-[#0c3545] transition hover:bg-[#eef6f2] disabled:cursor-wait disabled:opacity-60"
                >
                  Upload voice note
                </button>
                <select
                  value={speechLanguage}
                  onChange={(event) => setSpeechLanguage(event.target.value)}
                  disabled={recordingState !== "idle"}
                  className="rounded-full border border-[#dbe4dc] bg-white px-4 py-3 text-sm font-black text-[#0c3545] outline-none ring-[#16815d]/20 transition focus:ring-4 disabled:opacity-60"
                  aria-label="Voice language"
                >
                  <option value="en-IN">English / Hinglish</option>
                  <option value="hi-IN">Hindi</option>
                </select>
              </div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#5d6d77]">
                {recordingState === "idle" ? "Text or voice input" : "AI voice capture active"}
              </p>
            </div>
            {recordingState !== "idle" ? (
              <div className="mt-3 rounded-2xl border border-[#cfe2d8] bg-[#eef8f2] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full ${
                        recordingState === "recording"
                          ? "bg-[#b74035] text-white"
                          : "bg-[#0c3545] text-white"
                      }`}
                    >
                      <Mic size={20} />
                    </span>
                    <div>
                      <p className="text-sm font-black text-[#0c3545]">
                        {recordingState === "recording"
                          ? `Recording ${formatRecordingDuration(recordingSeconds)}`
                          : recordingState === "uploading"
                            ? "Uploading audio"
                            : "AI transcription running"}
                      </p>
                      <p className="text-sm font-semibold text-[#5d6d77]">
                        {recordingState === "recording"
                          ? "Speak now. Words appear after you stop the recording."
                          : "Keep this page open while the transcript is prepared."}
                      </p>
                    </div>
                  </div>
                  {recordingState === "recording" ? (
                    <p className="rounded-full bg-white px-3 py-2 text-xs font-black uppercase tracking-wide text-[#b74035]">
                      Tap Stop to convert
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div className="relative mt-3">
              <textarea
                id="activity"
                value={activityText}
                onChange={(event) => {
                  setActivityText(event.target.value);
                  setExtractions([]);
                }}
                className="min-h-32 w-full resize-none rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4 pr-12 text-base font-semibold leading-7 outline-none ring-[#16815d]/20 transition focus:ring-4"
                placeholder={
                  recordingState === "recording"
                    ? "Recording audio... transcript will appear after Stop recording"
                    : "Type here, for example: Neha paid 890 rupees pending dues"
                }
              />
              {hasActivityText ? (
                <button
                  type="button"
                  onClick={clearActivityInput}
                  aria-label="Clear activity text"
                  className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-black text-[#5d6d77] shadow-sm transition hover:bg-[#eef6f2] hover:text-[#0c3545]"
                >
                  ×
                </button>
              ) : null}
            </div>
            {speechNotice ? (
              <p className="mt-3 text-sm font-semibold text-[#5d6d77]">{speechNotice}</p>
            ) : null}
            {error ? <p className="mt-3 text-sm font-semibold text-[#b74035]">{error}</p> : null}
            <button
              type="submit"
              disabled={isExtracting}
              className="mt-4 w-full rounded-full bg-[#0c3545] px-6 py-3 text-sm font-black text-white transition hover:bg-[#145c72] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
            >
              {isExtracting ? "Extracting..." : "Extract structured record"}
            </button>
          </form>

          {extractions.length ? (
            <div className="mt-6 rounded-[20px] border border-[#cde1d8] bg-[#f1faf4] p-4 md:p-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
                    Review {extractions.length} record{extractions.length === 1 ? "" : "s"} before confirm
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#5d6d77]">
                    Confirmed records will update sales, dues, recovery, and customer history.
                  </p>
                </div>
                <button
                  onClick={confirmExtraction}
                  className="w-full rounded-full bg-[#16815d] px-5 py-3 text-sm font-black text-white transition hover:bg-[#12694d] md:w-auto"
                >
                  Confirm and add record{extractions.length === 1 ? "" : "s"}
                </button>
              </div>
              <div className="mt-5 space-y-3">
                {extractions.map((extraction, index) => (
                  <div key={`${extraction.signal}-${index}`} className="rounded-[18px] bg-white p-4">
                    <p className="text-xs font-black uppercase tracking-wide text-[#16815d]">
                      Record {index + 1}
                    </p>
                    <div className="mt-3 grid gap-3 md:grid-cols-4">
                      <EditableField label="Customer">
                        <input
                          value={extraction.customer}
                          onChange={(event) =>
                            updateExtraction(index, { customer: event.target.value })
                          }
                          className="mt-2 w-full rounded-xl border border-[#dbe4dc] bg-white px-3 py-2 text-sm font-black text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
                        />
                      </EditableField>
                      <EditableField label="Amount">
                        <input
                          type="number"
                          min="0"
                          value={extraction.amount}
                          onChange={(event) =>
                            updateExtraction(index, {
                              amount: Math.max(0, Number(event.target.value) || 0),
                            })
                          }
                          className="mt-2 w-full rounded-xl border border-[#dbe4dc] bg-white px-3 py-2 text-sm font-black text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
                        />
                      </EditableField>
                      <EditableField label="Status">
                        <select
                          value={extraction.status}
                          onChange={(event) =>
                            updateExtraction(index, {
                              status: event.target.value as BusinessActivity["status"],
                            })
                          }
                          className="mt-2 w-full rounded-xl border border-[#dbe4dc] bg-white px-3 py-2 text-sm font-black capitalize text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
                        >
                          <option value="paid">Paid</option>
                          <option value="pending">Pending</option>
                        </select>
                      </EditableField>
                      <EditableField label="Signal">
                        <select
                          value={extraction.signal}
                          onChange={(event) =>
                            updateExtraction(index, {
                              signal: event.target.value as BusinessActivity["signal"],
                            })
                          }
                          className="mt-2 w-full rounded-xl border border-[#dbe4dc] bg-white px-3 py-2 text-sm font-black capitalize text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
                        >
                          <option value="cash_sale">Cash sale</option>
                          <option value="upi_sale">UPI sale</option>
                          <option value="credit_sale">Credit sale</option>
                          <option value="due_recovery">Due recovery</option>
                          <option value="inventory">Inventory</option>
                        </select>
                      </EditableField>
                    </div>
                    <div className="mt-3 grid gap-3 md:grid-cols-[1fr_220px]">
                      <EditableField label="Items">
                        <input
                          value={extraction.items.join(", ")}
                          onChange={(event) => updateExtractionItems(index, event.target.value)}
                          className="mt-2 w-full rounded-xl border border-[#dbe4dc] bg-white px-3 py-2 text-sm font-black capitalize text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
                          placeholder="rice, oil"
                        />
                      </EditableField>
                      <EditableField label="Remaining due">
                        <input
                          type="number"
                          min="0"
                          value={extraction.balanceDue ?? ""}
                          onChange={(event) =>
                            updateExtraction(index, {
                              balanceDue:
                                event.target.value === ""
                                  ? undefined
                                  : Math.max(0, Number(event.target.value) || 0),
                            })
                          }
                          className="mt-2 w-full rounded-xl border border-[#dbe4dc] bg-white px-3 py-2 text-sm font-black text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
                          placeholder="Optional"
                        />
                      </EditableField>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-[20px] border border-[#dbe4dc] bg-white p-4 shadow-sm md:rounded-[24px] md:p-5">
          <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
            Business intelligence
          </p>
          <h2 className="mt-2 text-xl font-black tracking-normal text-[#0c3545] md:text-2xl">
            What lenders and owners can understand.
          </h2>
          <div className="mt-5 space-y-3">
            {metrics.strengths.map((strength) => (
              <SignalRow key={strength} label="Strength" text={strength} />
            ))}
            {metrics.riskFlags.map((risk) => (
              <SignalRow key={risk} label="Risk flag" text={risk} warning />
            ))}
          </div>

          <div className="mt-6 rounded-[20px] bg-[#0c3545] p-5 text-white">
            <p className="text-sm font-black uppercase tracking-wide text-[#9fe1bf]">
              Suggested working capital range
            </p>
            <p className="mt-3 text-3xl font-black">
              {formatWorkingCapitalRange(
                metrics.suggestedCreditMin,
                metrics.suggestedCreditMax,
              )}
            </p>
            <p className="mt-3 text-sm font-semibold leading-6 text-white/70">
              Demo recommendation only. Final approval remains with lenders after
              KYC, consent, and independent checks.
            </p>
          </div>
        </div>
      </section>

      <section
        className={`mx-auto max-w-7xl gap-5 px-4 pb-8 md:grid-cols-[0.9fr_1.1fr] md:gap-6 md:px-8 md:pb-10 lg:grid ${
          showInventoryOrRecords ? "grid" : "hidden"
        }`}
      >
        <div
          className={`rounded-[20px] border border-[#dbe4dc] bg-white p-4 shadow-sm md:rounded-[24px] md:p-5 lg:block ${
            activeView === "inventory" ? "block" : "hidden"
          }`}
        >
          <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
            Inventory signals
          </p>
          <div className="mt-5 space-y-3">
            {inventorySignals.map((signal) => (
              <div
                key={signal.item}
                className="grid grid-cols-[1fr_auto] gap-4 rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4"
              >
                <div>
                  <p className="font-black text-[#0c3545]">{signal.item}</p>
                  <p className="mt-1 text-sm font-semibold text-[#5d6d77]">
                    {signal.movement}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-[#b97912]">{signal.stock}</p>
                  <p className="mt-1 text-xs font-bold text-[#5d6d77]">{signal.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`rounded-[20px] border border-[#dbe4dc] bg-white p-4 shadow-sm md:rounded-[24px] md:p-5 lg:block ${
            activeView === "records" ? "block" : "hidden"
          }`}
        >
          <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
            Recent structured records
          </p>
          <div className="mt-5 hidden overflow-hidden rounded-2xl border border-[#dbe4dc] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#eef6f2] text-xs uppercase tracking-wide text-[#445763]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Signal</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentActivities.map((activity) => (
                  <tr key={activity.id} className="border-t border-[#dbe4dc]">
                    <td className="px-4 py-3 font-black text-[#0c3545]">{activity.customer}</td>
                    <td className="px-4 py-3 font-semibold text-[#5d6d77]">
                      {activity.signal.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-3 font-black text-[#0c3545]">
                      {formatCurrency(activity.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          activity.status === "paid"
                            ? "bg-[#ddf2e6] text-[#12694d]"
                            : "bg-[#fff1d3] text-[#9a650f]"
                        }`}
                      >
                        {activity.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 space-y-3 md:hidden">
            {recentActivities.map((activity) => (
              <div
                key={activity.id}
                className="rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-black text-[#0c3545]">{activity.customer}</p>
                    <p className="mt-1 text-sm font-semibold capitalize text-[#5d6d77]">
                      {activity.signal.replaceAll("_", " ")}
                    </p>
                  </div>
                  <StatusPill status={activity.status} />
                </div>
                <p className="mt-3 text-2xl font-black text-[#0c3545]">
                  {formatCurrency(activity.amount)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`mx-auto max-w-7xl gap-5 px-4 pb-8 md:grid-cols-[0.68fr_1.32fr] md:gap-6 md:px-8 md:pb-10 lg:grid ${
          activeView === "customers" ? "grid" : "hidden"
        }`}
      >
        <div className="rounded-[20px] border border-[#dbe4dc] bg-white p-4 shadow-sm md:rounded-[24px] md:p-5">
          <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
            Customer ledger
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-normal text-[#0c3545] md:text-xl">
            Customer profiles.
          </h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-[#5d6d77]">
            Search or select a customer to inspect dues, payments, and activity history.
          </p>

          <div className="mt-4">
            <label htmlFor="customer-search" className="text-sm font-bold text-[#445763]">
              Search customer profile
            </label>
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
              <input
                id="customer-search"
                type="search"
                value={customerSearch}
                onChange={(event) => setCustomerSearch(event.target.value)}
                className="min-h-12 w-full rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] px-4 text-sm font-bold text-[#0c3545] outline-none ring-[#16815d]/20 transition placeholder:text-[#8a9aa3] focus:ring-4"
                placeholder="Search by name, item, or due customer"
              />
              {customerSearch ? (
                <button
                  onClick={() => setCustomerSearch("")}
                  className="min-h-12 rounded-2xl border border-[#dbe4dc] bg-white px-4 text-sm font-black text-[#0c3545] transition hover:bg-[#eef6f2]"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <p className="mt-2 text-xs font-bold uppercase tracking-wide text-[#5d6d77]">
              {visibleCustomerProfiles.length} matching profiles
            </p>
          </div>

          <div className="mt-4 max-h-[430px] space-y-2 overflow-y-auto pr-1 md:max-h-[560px]">
            {visibleCustomerProfiles.map((profile) => (
              <button
                key={profile.customer}
                onClick={() => setSelectedCustomer(profile.customer)}
                className={`w-full rounded-2xl border p-3 text-left transition ${
                  selectedProfile?.customer === profile.customer
                    ? "border-[#16815d] bg-[#eef9f2] shadow-sm"
                    : "border-[#dbe4dc] bg-[#fbfcf8] hover:border-[#9bc7b3]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-black text-[#0c3545]">{profile.customer}</p>
                    <p className="mt-1 truncate text-xs font-bold uppercase tracking-wide text-[#5d6d77]">
                      {profile.recordCount} records · {formatDisplayDate(profile.lastActivity)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-black text-[#16815d]">
                    {formatCurrency(profile.totalSales)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-black leading-5">
                  <div className="rounded-xl bg-white px-3 py-2 text-[#12694d]">
                    Paid {formatCurrency(profile.paidOrRecovered)}
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 text-[#9a650f]">
                    Due {formatCurrency(profile.pendingDues)}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {profile.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white px-2 py-1 text-[11px] font-black text-[#5d6d77]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </button>
            ))}
            {!visibleCustomerProfiles.length ? (
              <div className="rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-5">
                <p className="font-black text-[#0c3545]">No customer found</p>
                <p className="mt-2 text-sm font-semibold leading-6 text-[#5d6d77]">
                  Try another name or add a new activity for this customer.
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-[20px] border border-[#dbe4dc] bg-white p-4 shadow-sm md:rounded-[24px] md:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
                Full relationship timeline
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-normal text-[#0c3545]">
                {selectedProfile?.customer ?? "Select a customer"}
              </h2>
            </div>
            {selectedProfile ? (
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[#0c3545] px-4 py-2 text-sm font-black text-white">
                  {selectedProfile.recordCount} total records
                </span>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="rounded-full border border-[#dbe4dc] bg-white px-4 py-2 text-sm font-black text-[#0c3545] transition hover:bg-[#eef6f2]"
                >
                  Hide profile
                </button>
                <button
                  onClick={() => deleteCustomerProfile(selectedProfile.customer)}
                  disabled={deletingCustomer === selectedProfile.customer}
                  className="rounded-full border border-[#f1c0b9] bg-white px-4 py-2 text-sm font-black text-[#b74035] transition hover:bg-[#fff1ef] disabled:cursor-wait disabled:opacity-60"
                >
                  {deletingCustomer === selectedProfile.customer
                    ? "Deleting..."
                    : "Delete customer"}
                </button>
              </div>
            ) : null}
          </div>

          {selectedProfile ? (
            <>
              <div
                className={`mt-5 flex flex-col justify-between gap-3 rounded-[20px] border p-4 md:flex-row md:items-center md:gap-4 md:p-5 ${
                  selectedProfile.pendingDues > 0
                    ? "border-[#f1d59b] bg-[#fff8e8]"
                    : "border-[#cde1d8] bg-[#f1faf4]"
                }`}
              >
                <div>
                  <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">
                    Current payment status
                  </p>
                  <p
                    className={`mt-2 text-2xl font-black md:text-3xl ${
                      selectedProfile.pendingDues > 0 ? "text-[#9a650f]" : "text-[#12694d]"
                    }`}
                  >
                    {selectedProfile.pendingDues > 0
                      ? `Collect ${formatCurrency(selectedProfile.pendingDues)}`
                      : "No dues pending"}
                  </p>
                </div>
                <p className="max-w-md text-sm font-semibold leading-6 text-[#5d6d77]">
                  {selectedProfile.pendingDues > 0
                    ? "Outstanding credit remains for this customer."
                    : "All confirmed dues are settled for this customer."}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                <TimelineMetric label="Total sales" value={formatCurrency(selectedProfile.totalSales)} />
                <TimelineMetric
                  label="Paid / recovered"
                  value={formatCurrency(selectedProfile.paidOrRecovered)}
                />
                <TimelineMetric label="Pending dues" value={formatCurrency(selectedProfile.pendingDues)} />
                <TimelineMetric
                  label="Recovered dues"
                  value={formatCurrency(selectedProfile.recoveredDues)}
                />
              </div>

              <div className="mt-4 rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4">
                <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">
                  Frequently seen items
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedProfile.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-white px-3 py-1 text-xs font-black capitalize text-[#0c3545]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4">
                <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">
                  Customer risk tags
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedProfile.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#0c3545]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {selectedCustomerActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4 md:p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                      <div>
                        <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">
                          {formatDisplayDate(activity.date)}
                        </p>
                        <p className="mt-2 text-base font-black capitalize text-[#0c3545]">
                          {activity.signal.replaceAll("_", " ")}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#0c3545]">
                          {formatCurrency(activity.amount)}
                        </span>
                        <StatusPill status={activity.status} />
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-semibold leading-6 text-[#445763]">
                      {formatActivityNarrative(activity)}
                    </p>
                    {typeof activity.balanceDue === "number" ? (
                      <p className="mt-2 text-sm font-black text-[#9a650f]">
                        Remaining due after this entry: {formatCurrency(activity.balanceDue)}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {activity.items.map((item) => (
                        <span
                          key={`${activity.id}-${item}`}
                          className="rounded-full bg-white px-3 py-1 text-xs font-bold capitalize text-[#5d6d77]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-5 rounded-[20px] border border-[#dbe4dc] bg-[#fbfcf8] p-5">
              <p className="text-xl font-black text-[#0c3545]">No profile open</p>
              <p className="mt-2 text-sm font-semibold leading-6 text-[#5d6d77]">
                Select a customer from the ledger only when you want to inspect dues,
                payments, and history. Keep this closed when you only need the dashboard.
              </p>
            </div>
          )}
        </div>
      </section>

      <section
        className={`mx-auto max-w-7xl px-5 pb-12 md:px-8 lg:block ${
          activeView === "report" ? "block" : "hidden"
        }`}
      >
        <div className="rounded-[28px] border border-[#cbdcd5] bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <p className="text-sm font-black uppercase tracking-wide text-[#16815d]">
                Formal lender document
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-normal text-[#0c3545]">
                ArthaLayer Loan-Readiness Report
              </h2>
              <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-[#5d6d77]">
                Print/save generates a clean A4 report with business evidence,
                repayment signals, risk flags, and formal acknowledgement fields.
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="rounded-full bg-[#0c3545] px-6 py-3 text-sm font-black text-white transition hover:bg-[#145c72]"
            >
              Generate PDF report
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-4">
            <ReportMetric label="Report no." value={reportNumber} />
            <ReportMetric label="Business" value={activeShop.name} />
            <ReportMetric label="Score" value={`${metrics.loanReadinessScore}/100`} />
            <ReportMetric label="Records" value={`${activities.length}`} />
          </div>
          <div className="mt-5 rounded-2xl border border-[#dbe4dc] bg-[#f5f7f2] p-5">
            <p className="text-sm font-black uppercase tracking-wide text-[#5d6d77]">
              Report summary
            </p>
            <p className="mt-3 text-base font-semibold leading-7 text-[#11212f]">
              {lenderSummary}
            </p>
          </div>
        </div>
      </section>

      <section className="print-report hidden bg-white text-black">
        <div className="report-page">
          <div className="report-header">
            <div>
              <p className="report-brand">ArthaLayer</p>
              <p className="report-subbrand">AI Financial Identity Layer for Informal MSMEs</p>
            </div>
            <div className="report-meta">
              <p>Form No: ALR/001</p>
              <p>Report No: {reportNumber}</p>
            </div>
          </div>

          <div className="report-title">
            <h1>LOAN-READINESS REPORT</h1>
            <p>(MSME Working Capital Assessment)</p>
          </div>

          <div className="report-lines">
            <div>
              <span>Business:</span>
              <strong>{activeShop.name}</strong>
            </div>
            <div>
              <span>Owner:</span>
              <strong>{activeShop.ownerName}</strong>
            </div>
            <div>
              <span>Business type:</span>
              <strong>{activeShop.businessType}</strong>
            </div>
            <div>
              <span>Generated on:</span>
              <strong>{reportDate}</strong>
            </div>
            <div>
              <span>Data source:</span>
              <strong>Shop activity records, dues, payments, and customer ledger</strong>
            </div>
          </div>

          <h2 className="report-section-title">Assessment Summary</h2>
          <p className="report-paragraph">{lenderSummary}</p>

          <table className="report-table">
            <tbody>
              <tr>
                <th>Loan-readiness score</th>
                <td>{metrics.loanReadinessScore}/100</td>
                <th>Observed sales</th>
                <td>{formatCurrency(metrics.totalSales)}</td>
              </tr>
              <tr>
                <th>Pending dues</th>
                <td>{formatCurrency(metrics.pendingDues)}</td>
                <th>Due recovery rate</th>
                <td>{metrics.dueRecoveryRate}%</td>
              </tr>
              <tr>
                <th>Active customers</th>
                <td>{metrics.activeCustomers}</td>
                <th>Repeat customers</th>
                <td>{metrics.repeatCustomers}</td>
              </tr>
              <tr>
                <th>Suggested working capital range</th>
                <td colSpan={3}>
                  {formatWorkingCapitalRange(
                    metrics.suggestedCreditMin,
                    metrics.suggestedCreditMax,
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          <h2 className="report-section-title">Customer Ledger Evidence</h2>
          <table className="report-table compact">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Records</th>
                <th>Sales / activity</th>
                <th>Paid / recovered</th>
                <th>Pending due</th>
                <th>Risk tag</th>
                <th>Last activity</th>
              </tr>
            </thead>
            <tbody>
              {topCustomerProfiles.map((profile) => (
                <tr key={profile.customer}>
                  <td>{profile.customer}</td>
                  <td>{profile.recordCount}</td>
                  <td>{formatCurrency(profile.totalSales)}</td>
                  <td>{formatCurrency(profile.paidOrRecovered)}</td>
                  <td>{formatCurrency(profile.pendingDues)}</td>
                  <td>{profile.tags[0] ?? "Reviewed"}</td>
                  <td>{formatDisplayDate(profile.lastActivity)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="report-section-title">Calculation Notes</h2>
          <p className="report-paragraph">
            Observed sales exclude due recovery records. Pending dues are calculated
            customer-wise from credit sales minus recovered dues. Due recovery rate is
            recovered dues divided by total credit issued. Repeat customers are customers
            with more than one confirmed record. The readiness score combines recovery
            rate, record volume, repeat demand, and pending-dues ratio.
          </p>

          <div className="report-two-column">
            <div>
              <h2 className="report-section-title">Strength Signals</h2>
              <ul className="report-list">
                {metrics.strengths.map((strength) => (
                  <li key={strength}>{strength}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="report-section-title">Risk Flags</h2>
              <ul className="report-list">
                {metrics.riskFlags.map((risk) => (
                  <li key={risk}>{risk}</li>
                ))}
              </ul>
            </div>
          </div>

          <h2 className="report-section-title">Recommendation</h2>
          <p className="report-paragraph">
            Based on observed transaction behaviour, customer repeat activity, and due
            recovery discipline, ArthaLayer recommends a small-ticket working capital
            evaluation in the range stated above. Final sanction remains subject to
            lender KYC, borrower consent, bureau checks where applicable, and
            independent verification.
          </p>

          <div className="report-signatures">
            <div>
              <p>Prepared by</p>
              <span>ArthaLayer System</span>
            </div>
            <div>
              <p>Shop owner acknowledgement</p>
              <span>Signature / stamp</span>
            </div>
            <div>
              <p>Lender / evaluator</p>
              <span>Signature / remarks</span>
            </div>
          </div>

          <div className="report-footer">
            <span>Rev: 00</span>
            <span>Page 1 of 1</span>
          </div>
        </div>
      </section>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dbe4dc] bg-white/95 px-2 py-2 shadow-[0_-8px_30px_rgba(12,53,69,0.12)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-2xl grid-cols-5 gap-1">
          {mobileNavItems.map(({ view, label, navLabel, icon: Icon }) => (
            <button
              key={view}
              type="button"
              onClick={() => switchMobileView(view)}
              aria-label={label}
              title={label}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[10px] font-black leading-none transition ${
                activeView === view
                  ? "bg-[#0c3545] text-white"
                  : "text-[#5d6d77] hover:bg-[#eef6f2] hover:text-[#0c3545]"
              }`}
            >
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={2.4} />
              <span>{navLabel}</span>
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}

function formatDisplayDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function formatActivityNarrative(activity: BusinessActivity) {
  return alignRawTextWithCustomer(activity.rawText, undefined, activity.customer);
}

const customerVariantMap: Record<string, string[]> = {
  Avnish: [
    "Avnish",
    "Avanish",
    "Awanish",
    "Avenish",
    "Abnish",
    "Amnish",
    "Agnish",
    "अवनीश",
    "अवनीष",
    "अवनिश",
    "अविनिश",
    "अवनीस",
    "अवनेस",
    "अविनाश",
    "आवनीश",
    "ऐश",
  ],
  Anshul: [
    "Anshul",
    "Anshula",
    "Anshaula",
    "Anchal",
    "Anchul",
    "अंशुल",
    "अंशुला",
    "अंसुल",
    "अंसुला",
    "अंशूल",
    "अंशोल",
    "अंचल",
    "अंचुल",
    "अन्शुल",
  ],
  Rahul: ["Rahul", "राहुल"],
  Ramesh: ["Ramesh", "रमेश"],
  Suresh: ["Suresh", "सुरेश"],
  Priya: ["Priya", "प्रिया"],
  Amit: ["Amit", "अमित"],
  Neha: ["Neha", "नेहा"],
  Jyoti: ["Jyoti", "ज्योति"],
  Farhan: ["Farhan", "फरहान"],
  Kavita: ["Kavita", "कविता"],
  "Sharma Traders": ["Sharma Traders", "शर्मा ट्रेडर्स"],
};

function alignRawTextWithCustomer(
  rawText: string,
  originalCustomer: string | undefined,
  confirmedCustomer: string,
) {
  const trimmedText = rawText.trim();
  const trimmedCustomer = confirmedCustomer.trim();

  if (!trimmedText || !trimmedCustomer || trimmedCustomer === "Unknown Customer") {
    return rawText;
  }

  if (originalCustomer && namesMatch(originalCustomer, trimmedCustomer)) {
    return rawText;
  }

  if (originalCustomer && originalCustomer !== "Unknown Customer") {
    const originalPattern = new RegExp(
      customerNameVariants(originalCustomer)
        .map((variant) => escapeRegExp(variant))
        .join("|"),
      "i",
    );
    if (originalPattern.source && originalPattern.test(trimmedText)) {
      return trimmedText.replace(originalPattern, trimmedCustomer);
    }
  }

  const leadingHindiCustomer = trimmedText.match(/^\s*([\u0900-\u097F]{2,})(?=\s+ने\b|\s)/);
  if (leadingHindiCustomer && !namesMatch(leadingHindiCustomer[1], trimmedCustomer)) {
    return trimmedText.replace(leadingHindiCustomer[1], trimmedCustomer);
  }

  const firstToken = trimmedText.match(/^\s*([A-Za-z][A-Za-z.'-]*)\b/);
  if (
    !firstToken ||
    namesMatch(firstToken[1], trimmedCustomer) ||
    !looksLikeCustomerName(firstToken[1])
  ) {
    return rawText;
  }

  return trimmedText.replace(firstToken[1], trimmedCustomer);
}

function customerNameVariants(customer: string) {
  return customerVariantMap[customer.trim()] ?? [customer.trim()];
}

function normalizeNameForSpeechScore(value: string) {
  return value.toLowerCase().replace(/[\s.'’`-]/g, "");
}

function looksLikeCustomerName(value: string) {
  const actionWords = new Set([
    "bought",
    "cash",
    "clear",
    "cleared",
    "credit",
    "due",
    "paid",
    "payment",
    "pending",
    "received",
    "settled",
    "took",
    "upi",
  ]);
  const normalizedValue = value.toLowerCase();

  return /^[A-Z]/.test(value) && !actionWords.has(normalizedValue);
}

function namesMatch(first: string, second: string) {
  return first.trim().localeCompare(second.trim(), undefined, { sensitivity: "accent" }) === 0;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function readInitialShopMode(): ShopMode {
  if (typeof window === "undefined") return "demo";
  const savedMode = window.localStorage.getItem(LOCAL_SHOP_MODE_KEY);
  return savedMode === "fresh" ? "fresh" : "demo";
}

function readInitialShopProfiles(): Record<ShopMode, ShopProfile> {
  if (typeof window === "undefined") return defaultShopProfiles;
  const savedProfiles = window.localStorage.getItem(LOCAL_SHOP_PROFILES_KEY);

  if (!savedProfiles) return defaultShopProfiles;

  try {
    return {
      ...defaultShopProfiles,
      ...(JSON.parse(savedProfiles) as Partial<Record<ShopMode, ShopProfile>>),
    };
  } catch {
    return defaultShopProfiles;
  }
}

function readLocalActivities(merchantId = DEMO_MERCHANT_ID) {
  const fallback = merchantId === DEMO_MERCHANT_ID ? seedActivities : [];
  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(`${LOCAL_ACTIVITIES_KEY}.${merchantId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as BusinessActivity[];
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function persistLocalActivities(activities: BusinessActivity[], merchantId = DEMO_MERCHANT_ID) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${LOCAL_ACTIVITIES_KEY}.${merchantId}`, JSON.stringify(activities));
}

function compactSyncStatus(status: string) {
  if (status.includes("Supabase")) return "Supabase sync";
  if (status.includes("local") || status.includes("Local")) return "Local fallback";
  return status;
}

function MetricCard({
  label,
  value,
  tone = "green",
}: {
  label: string;
  value: string;
  tone?: "green" | "amber";
}) {
  return (
    <div className="rounded-[22px] border border-[#dbe4dc] bg-white p-5 shadow-sm">
      <p className="text-sm font-black uppercase tracking-wide text-[#5d6d77]">{label}</p>
      <p className={`mt-3 text-3xl font-black ${tone === "amber" ? "text-[#b97912]" : "text-[#16815d]"}`}>
        {value}
      </p>
    </div>
  );
}

function MiniMetric({
  label,
  value,
  tone = "green",
}: {
  label: string;
  value: string;
  tone?: "green" | "amber";
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
      <p className="text-xs font-black uppercase tracking-wide text-white/65">{label}</p>
      <p className={`mt-1 text-xl font-black ${tone === "amber" ? "text-[#f4bd56]" : "text-white"}`}>
        {value}
      </p>
    </div>
  );
}

function EditableField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="rounded-2xl bg-[#fbfcf8] p-3">
      <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">{label}</p>
      {children}
    </label>
  );
}

function ProfileInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      <span className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-11 w-full rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] px-3 text-sm font-black text-[#0c3545] outline-none focus:ring-2 focus:ring-[#16815d]/25"
      />
    </label>
  );
}

function SignalRow({
  label,
  text,
  warning = false,
}: {
  label: string;
  text: string;
  warning?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4">
      <p className={`text-xs font-black uppercase tracking-wide ${warning ? "text-[#b97912]" : "text-[#16815d]"}`}>
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold leading-6 text-[#445763]">{text}</p>
    </div>
  );
}

function StatusPill({ status }: { status: BusinessActivity["status"] }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-black ${
        status === "paid" ? "bg-[#ddf2e6] text-[#12694d]" : "bg-[#fff1d3] text-[#9a650f]"
      }`}
    >
      {status}
    </span>
  );
}

function TimelineMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4">
      <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">{label}</p>
      <p className="mt-2 text-2xl font-black text-[#0c3545]">{value}</p>
    </div>
  );
}

function ReportMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#dbe4dc] bg-[#fbfcf8] p-4">
      <p className="text-xs font-black uppercase tracking-wide text-[#5d6d77]">{label}</p>
      <p className="mt-2 text-lg font-black text-[#0c3545]">{value}</p>
    </div>
  );
}
