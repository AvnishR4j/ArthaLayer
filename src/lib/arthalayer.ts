export type PaymentStatus = "paid" | "pending";

export type BusinessActivity = {
  id: string;
  date: string;
  rawText: string;
  customer: string;
  items: string[];
  amount: number;
  status: PaymentStatus;
  channel: "voice" | "whatsapp" | "manual";
  signal: "credit_sale" | "cash_sale" | "upi_sale" | "due_recovery" | "inventory";
  balanceDue?: number;
  confidence?: number;
  wasCorrected?: boolean;
  createdAt?: string;
};

export type ExtractedActivity = Omit<BusinessActivity, "id" | "date"> & {
  confidence: number;
  riskNote: string;
};

export type ExtractionResponse = {
  extraction: ExtractedActivity;
  extractions: ExtractedActivity[];
};

export type BusinessMetrics = {
  totalSales: number;
  pendingDues: number;
  recoveredDues: number;
  repeatCustomers: number;
  activeCustomers: number;
  dueRecoveryRate: number;
  loanReadinessScore: number;
  suggestedCreditMin: number;
  suggestedCreditMax: number;
  riskFlags: string[];
  strengths: string[];
};

export type CustomerLedgerSummary = {
  customer: string;
  totalSales: number;
  paidOrRecovered: number;
  pendingDues: number;
  recoveredDues: number;
  creditIssued: number;
  recordCount: number;
  lastActivity: string;
  items: string[];
  activities: BusinessActivity[];
  tags: CustomerRiskTag[];
};

export type CustomerRiskTag =
  | "Good payer"
  | "Frequent buyer"
  | "Pending due"
  | "Recovery needed"
  | "New customer";

export type ShopProfile = {
  id: string;
  name: string;
  ownerName: string;
  businessType: string;
  location: string;
  contact: string;
};

const knownCustomers = [
  "Avnish",
  "Anshul",
  "Rahul",
  "Ramesh",
  "Suresh",
  "Priya",
  "Amit",
  "Neha",
  "Jyoti",
  "Farhan",
  "Kavita",
  "Sharma Traders",
];

const knownItems = [
  "rice",
  "oil",
  "soap",
  "milk",
  "sugar",
  "atta",
  "dal",
  "tea",
  "biscuits",
  "detergent",
  "salt",
  "snacks",
  "maggi",
];

const customerAliases = [
  {
    canonical: "Avnish",
    aliases: [
      "avnish",
      "avanish",
      "awanish",
      "avenish",
      "abnish",
      "amnish",
      "agnish",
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
  },
  {
    canonical: "Anshul",
    aliases: [
      "anshul",
      "anshul",
      "anshula",
      "anshaula",
      "anchal",
      "anchul",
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
  },
  { canonical: "Rahul", aliases: ["rahul", "राहुल"] },
  { canonical: "Ramesh", aliases: ["ramesh", "रमेश"] },
  { canonical: "Suresh", aliases: ["suresh", "सुरेश"] },
  { canonical: "Priya", aliases: ["priya", "प्रिया"] },
  { canonical: "Amit", aliases: ["amit", "अमित"] },
  { canonical: "Neha", aliases: ["neha", "नेहा"] },
  { canonical: "Jyoti", aliases: ["jyoti", "ज्योति"] },
  { canonical: "Farhan", aliases: ["farhan", "फरहान"] },
  { canonical: "Kavita", aliases: ["kavita", "कविता"] },
  { canonical: "Sharma Traders", aliases: ["sharma traders", "शर्मा ट्रेडर्स"] },
];

export const seedActivities: BusinessActivity[] = [
  {
    id: "act-001",
    date: "2026-06-01",
    rawText: "Ramesh bought rice and oil worth INR 780, pending.",
    customer: "Ramesh",
    items: ["rice", "oil"],
    amount: 780,
    status: "pending",
    channel: "whatsapp",
    signal: "credit_sale",
  },
  {
    id: "act-002",
    date: "2026-06-02",
    rawText: "Priya paid INR 520 for milk, biscuits and soap by UPI.",
    customer: "Priya",
    items: ["milk", "biscuits", "soap"],
    amount: 520,
    status: "paid",
    channel: "manual",
    signal: "upi_sale",
  },
  {
    id: "act-003",
    date: "2026-06-04",
    rawText: "Suresh took atta and dal, INR 640 udhaar.",
    customer: "Suresh",
    items: ["atta", "dal"],
    amount: 640,
    status: "pending",
    channel: "voice",
    signal: "credit_sale",
  },
  {
    id: "act-004",
    date: "2026-06-05",
    rawText: "Amit bought tea and sugar, INR 430 paid cash.",
    customer: "Amit",
    items: ["tea", "sugar"],
    amount: 430,
    status: "paid",
    channel: "manual",
    signal: "cash_sale",
  },
  {
    id: "act-005",
    date: "2026-06-08",
    rawText: "Ramesh cleared INR 500 from old due.",
    customer: "Ramesh",
    items: ["due recovery"],
    amount: 500,
    status: "paid",
    channel: "whatsapp",
    signal: "due_recovery",
  },
  {
    id: "act-006",
    date: "2026-06-12",
    rawText: "Neha took detergent, soap and snacks for INR 890 pending.",
    customer: "Neha",
    items: ["detergent", "soap", "snacks"],
    amount: 890,
    status: "pending",
    channel: "voice",
    signal: "credit_sale",
  },
  {
    id: "act-007",
    date: "2026-06-14",
    rawText: "Farhan paid INR 1180 by UPI for rice, oil and sugar.",
    customer: "Farhan",
    items: ["rice", "oil", "sugar"],
    amount: 1180,
    status: "paid",
    channel: "manual",
    signal: "upi_sale",
  },
  {
    id: "act-008",
    date: "2026-06-18",
    rawText: "Kavita bought milk and biscuits, INR 260 paid.",
    customer: "Kavita",
    items: ["milk", "biscuits"],
    amount: 260,
    status: "paid",
    channel: "whatsapp",
    signal: "cash_sale",
  },
  {
    id: "act-009",
    date: "2026-06-20",
    rawText: "Sharma Traders order: dal, atta, tea, INR 2450 pending.",
    customer: "Sharma Traders",
    items: ["dal", "atta", "tea"],
    amount: 2450,
    status: "pending",
    channel: "whatsapp",
    signal: "credit_sale",
  },
  {
    id: "act-010",
    date: "2026-06-24",
    rawText: "Suresh paid INR 640 old udhaar.",
    customer: "Suresh",
    items: ["due recovery"],
    amount: 640,
    status: "paid",
    channel: "voice",
    signal: "due_recovery",
  },
];

export function extractActivity(rawText: string): ExtractedActivity {
  return extractActivities(rawText)[0];
}

export function extractActivities(rawText: string): ExtractedActivity[] {
  const text = rawText.trim();
  const normalizedText = normalizeBusinessText(text);
  const lower = normalizedText.toLowerCase();
  const customer = extractCustomer(text, lower) ?? extractProbableCustomer(normalizedText);
  const balanceDue = extractExplicitBalanceDue(normalizedText);
  const splitActivities = extractSplitActivities({
    rawText: text,
    normalizedText,
    lower,
    customer,
    balanceDue,
  });

  if (splitActivities.length > 0) return splitActivities;

  const amount = extractAmount(normalizedText, balanceDue);
  const isRecovery = isDueRecoveryText(lower);
  const items = extractItems(lower, isRecovery);
  const status: PaymentStatus = isRecovery || isPaidText(lower) || !isCreditText(lower)
    ? "paid"
    : "pending";
  const signal = inferSignal(lower, status, isRecovery);
  const channel = /(voice|bola|kaha|took|liya|udhaar|बोला|कहा|लिया|खरीदी|खरीदा|उधार)/i.test(
    `${text} ${normalizedText}`,
  )
    ? "voice"
    : "whatsapp";
  const confidence = calculateExtractionConfidence({ customer, amount, items, text: normalizedText });

  return [{
    rawText: text,
    customer,
    items,
    amount,
    status,
    channel,
    signal,
    balanceDue,
    confidence,
    riskNote:
      confidence < 0.75
        ? "Needs owner review before adding to business records."
        : "Ready to confirm after owner review.",
  }];
}

export function calculateMetrics(activities: BusinessActivity[]): BusinessMetrics {
  const customerLedgers = summarizeCustomerLedgers(activities);
  const totalSales = activities
    .filter((activity) => activity.signal !== "due_recovery")
    .reduce((sum, activity) => sum + activity.amount, 0);
  const pendingDues = customerLedgers.reduce((sum, ledger) => sum + ledger.pendingDues, 0);
  const recoveredDues = activities
    .filter((activity) => activity.signal === "due_recovery")
    .reduce((sum, activity) => sum + activity.amount, 0);
  const creditIssued = customerLedgers.reduce((sum, ledger) => sum + ledger.creditIssued, 0);
  const dueRecoveryRate = creditIssued ? Math.round((recoveredDues / creditIssued) * 100) : 100;
  const customerFrequency = activities.reduce<Record<string, number>>((acc, activity) => {
    acc[activity.customer] = (acc[activity.customer] ?? 0) + 1;
    return acc;
  }, {});
  const repeatCustomers = Object.values(customerFrequency).filter((count) => count > 1).length;
  const activeCustomers = Object.keys(customerFrequency).length;
  const salesConsistency = Math.min(100, Math.round((activities.length / 12) * 100));
  const pendingRatio = totalSales ? pendingDues / totalSales : 0;
  const loanReadinessScore = clamp(
    Math.round(
      38 +
        dueRecoveryRate * 0.28 +
        salesConsistency * 0.18 +
        repeatCustomers * 5 -
        pendingRatio * 22,
    ),
    35,
    94,
  );
  const monthlySalesEstimate = totalSales;
  const suggestedCreditMin = roundToNearestThousand(monthlySalesEstimate * 0.18);
  const suggestedCreditMax = roundToNearestThousand(monthlySalesEstimate * 0.36);

  const riskFlags = [
    pendingRatio > 0.28 ? "Pending dues are high compared with recorded sales." : "",
    dueRecoveryRate < 55 ? "Due recovery needs stronger follow-up discipline." : "",
    activeCustomers < 6 ? "Customer base is still thin for reliable credit assessment." : "",
  ].filter(Boolean);

  const strengths = [
    dueRecoveryRate >= 60 ? "Healthy due recovery behavior is visible." : "",
    repeatCustomers >= 2 ? "Repeat customers indicate stable local demand." : "",
    activities.length >= 8 ? "Frequent recorded activity supports cash-flow reconstruction." : "",
    pendingRatio < 0.25 ? "Pending dues are controlled relative to sales." : "",
  ].filter(Boolean);

  return {
    totalSales,
    pendingDues,
    recoveredDues,
    repeatCustomers,
    activeCustomers,
    dueRecoveryRate,
    loanReadinessScore,
    suggestedCreditMin,
    suggestedCreditMax,
    riskFlags: riskFlags.length ? riskFlags : ["No major risk flag from demo data."],
    strengths: strengths.length ? strengths : ["Business has enough activity to begin profiling."],
  };
}

export function summarizeCustomerLedgers(
  activities: BusinessActivity[],
): CustomerLedgerSummary[] {
  const grouped = activities.reduce<Record<string, BusinessActivity[]>>((acc, activity) => {
    acc[activity.customer] = [...(acc[activity.customer] ?? []), activity];
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([customer, customerActivities]) => {
      const orderedActivities = orderActivities(customerActivities);
      const totalSales = customerActivities
        .filter((activity) => activity.signal !== "due_recovery")
        .reduce((sum, activity) => sum + activity.amount, 0);
      const paidSales = customerActivities
        .filter((activity) => activity.status === "paid" && activity.signal !== "due_recovery")
        .reduce((sum, activity) => sum + activity.amount, 0);
      const creditIssued = customerActivities
        .filter((activity) => activity.signal === "credit_sale")
        .reduce((sum, activity) => sum + activity.amount, 0);
      const recoveredDues = customerActivities
        .filter((activity) => activity.signal === "due_recovery")
        .reduce((sum, activity) => sum + activity.amount, 0);
      const pendingDues = calculateCustomerPendingDue(orderedActivities);
      const lastActivity = customerActivities
        .map((activity) => activity.date)
        .sort((first, second) => second.localeCompare(first))[0];
      const items = Array.from(new Set(customerActivities.flatMap((activity) => activity.items))).slice(
        0,
        6,
      );

      return {
        customer,
        totalSales,
        paidOrRecovered: paidSales + recoveredDues,
        pendingDues,
        recoveredDues,
        creditIssued,
        recordCount: customerActivities.length,
        lastActivity,
        items,
        activities: customerActivities,
        tags: getCustomerTags({
          recordCount: customerActivities.length,
          pendingDues,
          recoveredDues,
          creditIssued,
        }),
      };
    })
    .sort((first, second) => {
      if (second.pendingDues !== first.pendingDues) {
        return second.pendingDues - first.pendingDues;
      }
      return second.totalSales - first.totalSales;
    });
}

function extractSplitActivities({
  rawText,
  normalizedText,
  lower,
  customer,
  balanceDue,
}: {
  rawText: string;
  normalizedText: string;
  lower: string;
  customer: string;
  balanceDue?: number;
}) {
  if (typeof balanceDue === "number") return [];

  const amounts = extractMoneyMentions(normalizedText);
  if (amounts.length < 2 || !/\b(and|also|aur|और)\b/i.test(`${rawText} ${normalizedText}`)) {
    return [];
  }

  const recoveryMention = amounts.find((mention, index) => {
    const nextAmount = amounts[index + 1];
    const segmentEnd = nextAmount ? nextAmount.index : mention.index + mention.raw.length + 96;
    const nearby = normalizedText
      .slice(Math.max(0, mention.index - 32), segmentEnd)
      .toLowerCase();
    const hasRecoveryVerb =
      /\b(paid|pay|payed|cleared|clear|received|got|gave|given|settled|return|repaid|chuka)\b/.test(
        nearby,
      );
    const hasDueWord = /\b(baaki|udhaar|udhar|udhari|due|dues|credit|balance)\b/.test(nearby);
    return hasRecoveryVerb && hasDueWord;
  });
  const saleMention = amounts.find((mention) => mention !== recoveryMention);

  if (!recoveryMention || !saleMention) return [];

  const saleItems = extractItems(lower, false).filter((item) => item !== "due recovery");
  const saleActivity = buildExtractedActivity({
    rawText,
    customer,
    amount: saleMention.amount,
    items: saleItems.length ? saleItems : ["general sale"],
    status: "paid",
    signal: /\bupi\b/i.test(lower) ? "upi_sale" : "cash_sale",
    normalizedText,
  });
  const recoveryActivity = buildExtractedActivity({
    rawText,
    customer,
    amount: recoveryMention.amount,
    items: ["due recovery"],
    status: "paid",
    signal: "due_recovery",
    normalizedText,
  });

  return [saleActivity, recoveryActivity];
}

function buildExtractedActivity({
  rawText,
  customer,
  amount,
  items,
  status,
  signal,
  normalizedText,
  balanceDue,
}: {
  rawText: string;
  customer: string;
  amount: number;
  items: string[];
  status: PaymentStatus;
  signal: BusinessActivity["signal"];
  normalizedText: string;
  balanceDue?: number;
}): ExtractedActivity {
  const channel = /(voice|bola|kaha|took|liya|udhaar|baaki|बोला|कहा|लिया|लिए|खरीदी|खरीदा|उधार|उधारी)/i.test(
    `${rawText} ${normalizedText}`,
  )
    ? "voice"
    : "whatsapp";
  const confidence = calculateExtractionConfidence({ customer, amount, items, text: normalizedText });

  return {
    rawText,
    customer,
    items,
    amount,
    status,
    channel,
    signal,
    balanceDue,
    confidence,
    riskNote:
      confidence < 0.75
        ? "Needs owner review before adding to business records."
        : "Ready to confirm after owner review.",
  };
}

function calculateCustomerPendingDue(activities: BusinessActivity[]) {
  return activities.reduce((due, activity) => {
    if (typeof activity.balanceDue === "number") {
      return Math.max(0, activity.balanceDue);
    }

    const rawBalanceDue = extractExplicitBalanceDue(activity.rawText);
    if (typeof rawBalanceDue === "number") {
      return Math.max(0, rawBalanceDue);
    }

    if (activity.signal === "credit_sale") {
      return due + activity.amount;
    }

    if (activity.signal === "due_recovery") {
      return Math.max(0, due - activity.amount);
    }

    return due;
  }, 0);
}

function orderActivities(activities: BusinessActivity[]) {
  return activities
    .map((activity, index) => ({ activity, index }))
    .sort((first, second) => {
      const dateOrder = first.activity.date.localeCompare(second.activity.date);
      if (dateOrder !== 0) return dateOrder;
      const createdOrder = (first.activity.createdAt ?? "").localeCompare(
        second.activity.createdAt ?? "",
      );
      if (createdOrder !== 0) return createdOrder;
      return first.index - second.index;
    })
    .map(({ activity }) => activity);
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatWorkingCapitalRange(min: number, max: number) {
  if (min === max) {
    return `Up to ${formatCurrency(max)}`;
  }

  return `${formatCurrency(min)} to ${formatCurrency(max)}`;
}

export function generateLenderSummary(metrics: BusinessMetrics) {
  return generateShopLenderSummary(metrics, "Sharma Kirana Store");
}

export function generateShopLenderSummary(metrics: BusinessMetrics, shopName: string) {
  const risk =
    metrics.loanReadinessScore >= 80
      ? "low-to-moderate"
      : metrics.loanReadinessScore >= 65
        ? "moderate"
        : "elevated";

  return `${shopName} shows ${risk} credit risk based on recorded business activity. The shop has ${formatCurrency(
    metrics.totalSales,
  )} in observed monthly activity, ${metrics.activeCustomers} active customers, ${
    metrics.repeatCustomers
  } repeat customers, and a ${metrics.dueRecoveryRate}% due recovery rate. ArthaLayer recommends small-ticket working capital evaluation at ${formatWorkingCapitalRange(
    metrics.suggestedCreditMin,
    metrics.suggestedCreditMax,
  )}, subject to lender checks and owner consent.`;
}

function getCustomerTags({
  recordCount,
  pendingDues,
  recoveredDues,
  creditIssued,
}: {
  recordCount: number;
  pendingDues: number;
  recoveredDues: number;
  creditIssued: number;
}): CustomerRiskTag[] {
  const tags: CustomerRiskTag[] = [];
  const recoveryRate = creditIssued ? recoveredDues / creditIssued : 1;

  if (recordCount === 1) tags.push("New customer");
  if (recordCount > 1) tags.push("Frequent buyer");
  if (pendingDues > 0) tags.push("Pending due");
  if (pendingDues > 0 && recoveryRate < 0.5) tags.push("Recovery needed");
  if (recordCount > 1 && pendingDues === 0) tags.push("Good payer");

  return tags;
}

function extractProbableCustomer(text: string) {
  const firstWord = text.split(/\s+/).find((word) => /^[A-Z][a-zA-Z]+/.test(word));
  return firstWord?.replace(/[^a-zA-Z]/g, "") || "Unknown Customer";
}

function extractCustomer(originalText: string, normalizedLower: string) {
  const originalLower = originalText.toLowerCase();
  const compactOriginalLower = compactNameText(originalLower);
  const compactNormalizedLower = compactNameText(normalizedLower);
  const match = customerAliases.find((customer) =>
    customer.aliases.some((alias) => {
      const normalizedAlias = alias.toLowerCase();
      const compactAlias = compactNameText(normalizedAlias);

      return (
        originalLower.includes(normalizedAlias) ||
        normalizedLower.includes(normalizedAlias) ||
        compactOriginalLower.includes(compactAlias) ||
        compactNormalizedLower.includes(compactAlias)
      );
    }),
  );

  const devanagariName = originalText.match(/^\s*([\u0900-\u097F]{2,})\s+ने/)?.[1];
  const normalizedDevanagariName = devanagariName
    ? normalizeRecognizedCustomerName(devanagariName)
    : undefined;

  return (
    match?.canonical ??
    knownCustomers.find((name) => normalizedLower.includes(name.toLowerCase())) ??
    (normalizedDevanagariName ? transliterateKnownName(normalizedDevanagariName) : undefined)
  );
}

function compactNameText(value: string) {
  return value.replace(/[\s.'’`-]/g, "");
}

function normalizeRecognizedCustomerName(name: string) {
  const compactName = compactNameText(name);

  if (/^(अवनीश|अवनीष|अवनिश|अविनिश|अवनीस|अवनेस|अविनाश|आवनीश|ऐश)$/.test(compactName)) {
    return "अवनीश";
  }

  if (/^(अंशुल|अंशुला|अंसुल|अंसुला|अंशूल|अंशोल|अंचल|अंचुल|अन्शुल)$/.test(compactName)) {
    return "अंशुल";
  }

  return name;
}

function transliterateKnownName(name: string) {
  const names: Record<string, string> = {
    अवनीश: "Avnish",
    अवनीष: "Avnish",
    अवनिश: "Avnish",
    अविनिश: "Avnish",
    अवनीस: "Avnish",
    अवनेस: "Avnish",
    अविनाश: "Avnish",
    आवनीश: "Avnish",
    ऐश: "Avnish",
    अंशुल: "Anshul",
    अंशुला: "Anshul",
    अंसुल: "Anshul",
    अंसुला: "Anshul",
    अंशूल: "Anshul",
    अंशोल: "Anshul",
    अंचल: "Anshul",
    अंचुल: "Anshul",
    अन्शुल: "Anshul",
    राहुल: "Rahul",
    रमेश: "Ramesh",
    सुरेश: "Suresh",
    प्रिया: "Priya",
    अमित: "Amit",
    नेहा: "Neha",
    ज्योति: "Jyoti",
    फरहान: "Farhan",
    कविता: "Kavita",
    मोहन: "Mohan",
    रोहित: "Rohit",
    राज: "Raj",
    अजय: "Ajay",
    विजय: "Vijay",
    संजय: "Sanjay",
    रवि: "Ravi",
    पूजा: "Pooja",
    सीमा: "Seema",
    अंजलि: "Anjali",
    करण: "Karan",
    वरुण: "Varun",
    दीपक: "Deepak",
  };

  return names[name] ?? transliterateDevanagariWord(name);
}

function transliterateDevanagariWord(word: string) {
  const letterMap: Record<string, string> = {
    "अ": "a",
    "आ": "aa",
    "इ": "i",
    "ई": "ee",
    "उ": "u",
    "ऊ": "oo",
    "ए": "e",
    "ऐ": "ai",
    "ओ": "o",
    "औ": "au",
    "क": "ka",
    "ख": "kha",
    "ग": "ga",
    "घ": "gha",
    "च": "cha",
    "छ": "chha",
    "ज": "ja",
    "झ": "jha",
    "ट": "ta",
    "ठ": "tha",
    "ड": "da",
    "ढ": "dha",
    "त": "ta",
    "थ": "tha",
    "द": "da",
    "ध": "dha",
    "न": "na",
    "प": "pa",
    "फ": "pha",
    "ब": "ba",
    "भ": "bha",
    "म": "ma",
    "य": "ya",
    "र": "ra",
    "ल": "la",
    "व": "va",
    "श": "sha",
    "ष": "sha",
    "स": "sa",
    "ह": "ha",
  };
  const matraMap: Record<string, string> = {
    "ा": "a",
    "ि": "i",
    "ी": "ee",
    "ु": "u",
    "ू": "oo",
    "े": "e",
    "ै": "ai",
    "ो": "o",
    "ौ": "au",
    "ं": "n",
    "ँ": "n",
  };

  let output = "";
  for (const char of word) {
    output += matraMap[char] ?? letterMap[char] ?? "";
  }

  if (!output) return word;
  return output.charAt(0).toUpperCase() + output.slice(1);
}

function normalizeBusinessText(text: string) {
  const replacements: Array<[RegExp, string]> = [
    [/०/g, "0"],
    [/१/g, "1"],
    [/२/g, "2"],
    [/३/g, "3"],
    [/४/g, "4"],
    [/५/g, "5"],
    [/६/g, "6"],
    [/७/g, "7"],
    [/८/g, "8"],
    [/९/g, "9"],
    [/दस\s*सौ/g, " 1000 "],
    [/नौ\s*सौ/g, " 900 "],
    [/आठ\s*सौ/g, " 800 "],
    [/सात\s*सौ/g, " 700 "],
    [/छह\s*सौ/g, " 600 "],
    [/पांच\s*सौ|पाँच\s*सौ/g, " 500 "],
    [/चार\s*सौ/g, " 400 "],
    [/तीन\s*सौ/g, " 300 "],
    [/दो\s*सौ/g, " 200 "],
    [/एक\s*सौ/g, " 100 "],
    [/हजार/g, " 1000 "],
    [/सौ/g, " 100 "],
    [/निन्यानवे/g, " 99 "],
    [/अट्ठानवे/g, " 98 "],
    [/सत्तानवे/g, " 97 "],
    [/छियानवे/g, " 96 "],
    [/पंचानवे/g, " 95 "],
    [/चौरानवे/g, " 94 "],
    [/तिरानवे/g, " 93 "],
    [/बानवे/g, " 92 "],
    [/इक्यानवे/g, " 91 "],
    [/नब्बे/g, " 90 "],
    [/पचासी/g, " 85 "],
    [/अस्सी/g, " 80 "],
    [/पचहत्तर/g, " 75 "],
    [/सत्तर/g, " 70 "],
    [/पैंसठ/g, " 65 "],
    [/साठ/g, " 60 "],
    [/पचपन/g, " 55 "],
    [/पचास/g, " 50 "],
    [/पैंतालीस/g, " 45 "],
    [/चालीस/g, " 40 "],
    [/पैंतीस/g, " 35 "],
    [/तीस/g, " 30 "],
    [/पच्चीस/g, " 25 "],
    [/बीस/g, " 20 "],
    [/पंद्रह|पन्द्रह/g, " 15 "],
    [/बारह/g, " 12 "],
    [/ग्यारह/g, " 11 "],
    [/अवनीश|अवनीष|अवनिश|अविनिश|अवनीस|अवनेस|अविनाश|आवनीश|ऐश/g, " Avnish "],
    [/\b(avanish|awanish|avenish|abnish|amnish|agnish)\b/gi, " Avnish "],
    [/अंशुल|अंशुला|अंसुल|अंसुला|अंशूल|अंशोल|अंचल|अंचुल|अन्शुल/g, " Anshul "],
    [/\b(anshula|anshaula|anchal|anchul)\b/gi, " Anshul "],
    [/राहुल/g, " Rahul "],
    [/रमेश/g, " Ramesh "],
    [/सुरेश/g, " Suresh "],
    [/प्रिया/g, " Priya "],
    [/अमित/g, " Amit "],
    [/नेहा/g, " Neha "],
    [/ज्योति/g, " Jyoti "],
    [/फरहान/g, " Farhan "],
    [/कविता/g, " Kavita "],
    [/शर्मा ट्रेडर्स/g, " Sharma Traders "],
    [/एक/g, " 1 "],
    [/दो/g, " 2 "],
    [/तीन/g, " 3 "],
    [/चार/g, " 4 "],
    [/पांच|पाँच/g, " 5 "],
    [/छह/g, " 6 "],
    [/सात/g, " 7 "],
    [/आठ/g, " 8 "],
    [/नौ/g, " 9 "],
    [/दस/g, " 10 "],
    [/किलो/g, " kg "],
    [/रुपये|रुपए|रू/g, " rupees "],
    [/चावल/g, " rice "],
    [/तेल/g, " oil "],
    [/दूध/g, " milk "],
    [/चीनी|चिनाई|चिनी/g, " sugar "],
    [/आटा/g, " atta "],
    [/दाल/g, " dal "],
    [/चाय/g, " tea "],
    [/बिस्कुट/g, " biscuits "],
    [/मैगी|मॅगी/g, " maggi "],
    [/साबुन/g, " soap "],
    [/उधार|उधारी|उधड़ी|उधर|बकाया|बाकी/g, " baaki "],
    [/लिया|ली|लिए|खरीदा|खरीदी/g, " bought "],
    [/दे दिया|दिया|दिए|पे किया|भुगतान किया|चुकाया|चुका दी|चुका दिया/g, " paid "],
    [/क्लियर/g, " cleared "],
    [/\b(one|ek|एक)\b/gi, "1"],
    [/\b(two|do|दो)\b/gi, "2"],
    [/\b(three|teen|तीन)\b/gi, "3"],
    [/\b(four|char|चार)\b/gi, "4"],
    [/\b(five|panch|पांच|पाँच)\b/gi, "5"],
    [/\b(six|cheh|छह)\b/gi, "6"],
    [/\b(seven|saat|सात)\b/gi, "7"],
    [/\b(eight|aath|आठ)\b/gi, "8"],
    [/\b(nine|nau|नौ)\b/gi, "9"],
    [/\b(ten|das|दस)\b/gi, "10"],
    [/\b(eleven|gyarah|gyaarah)\b/gi, "11"],
    [/\b(twelve|barah|baarah)\b/gi, "12"],
    [/\b(fifteen|pandrah|pandra)\b/gi, "15"],
    [/\b(twenty|bees|bis)\b/gi, "20"],
    [/\b(twenty five|twenty-five|pachis|pachchees|pacchis)\b/gi, "25"],
    [/\b(thirty|tees|tis)\b/gi, "30"],
    [/\b(forty|chalis|chaalis)\b/gi, "40"],
    [/\b(fifty|pachas|pachaas)\b/gi, "50"],
    [/\b(sixty|saath|sath)\b/gi, "60"],
    [/\b(seventy|sattar)\b/gi, "70"],
    [/\b(eighty|assi)\b/gi, "80"],
    [/\b(ninety|nabbe|nabbey)\b/gi, "90"],
    [/(किलो|kg\.?|kilogram|kilograms)/gi, " kg "],
    [/(रुपये|रुपए|rs\.?|rupaye|rupees|रू)\b/gi, " rupees "],
    [/(चावल|rice)\b/gi, " rice "],
    [/(तेल|oil)\b/gi, " oil "],
    [/(दूध|milk)\b/gi, " milk "],
    [/(चीनी|चिनाई|चिनी|sugar)\b/gi, " sugar "],
    [/(आटा|atta|flour)\b/gi, " atta "],
    [/(दाल|dal)\b/gi, " dal "],
    [/(चाय|tea)\b/gi, " tea "],
    [/(बिस्कुट|biscuits?|biscuit)\b/gi, " biscuits "],
    [/(मैगी|मॅगी|maggi)\b/gi, " maggi "],
    [/(साबुन|soap)\b/gi, " soap "],
    [/(उधार|उधारी|उधड़ी|उधर|बकाया|बाकी|चढ़ा|चढ़ा|चढ़ाया|चढ़ाया|baaki|udhaar|udhar|udhari|udari|chadha|chada|chadhaya|chadaya)\b/gi, " baaki "],
    [/(लिया|ली|लिए|खरीदा|खरीदी|took|got|bought)\b/gi, " bought "],
    [/(दिया|दिए|दे दिया|पे किया|भुगतान किया|चुकाया|चुका दी|चुका दिया|paid|payed)\b/gi, " paid "],
    [/(क्लियर|clear|cleared|settled)\b/gi, " cleared "],
  ];

  return replacements.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    text,
  );
}

function extractAmount(text: string, balanceDue?: number) {
  const normalized = text.replace(/,/g, "");
  if (typeof balanceDue === "number") {
    const paidMatch =
      normalized.match(/\b(?:paid|cleared|settled)\b[^\d]{0,24}(\d+)/i) ??
      normalized.match(/(\d+)\s*(?:rs|rupees|rupaye|ruppees|rupis|inr)?[^\d]{0,24}\b(?:paid|cleared|settled)\b/i);

    if (paidMatch) return Number(paidMatch[1]);
  }

  const match =
    normalized.match(/(?:₹|rs\.?|inr)\s*(\d+)/i) ??
    normalized.match(/(\d+)\s*(?:rs|rupees|rupaye|ruppees|rupis)/i);
  if (match) return Number(match[1]);

  const candidates = extractMoneyMentions(normalized)
    .map((candidate) => candidate.amount)
    .filter((value) => value > 0);

  return candidates.length ? Math.max(...candidates) : 0;
}

function extractMoneyMentions(text: string) {
  const normalized = text.replace(/,/g, "");
  return Array.from(normalized.matchAll(/\b\d+\b/g))
    .filter((candidate) => !isQuantityMention(normalized, candidate))
    .map((candidate) => ({
      raw: candidate[0],
      amount: Number(candidate[0]),
      index: candidate.index ?? 0,
    }))
    .filter((candidate) => candidate.amount > 0);
}

function isQuantityMention(text: string, candidate: RegExpMatchArray) {
  const index = candidate.index ?? 0;
  const after = text.slice(index + candidate[0].length, index + candidate[0].length + 36);
  const itemPattern = knownItems.join("|");

  return new RegExp(
    `^\\s*(?:kg|g|gram|grams|ltr|liter|litre|packet|packets|pcs|piece|pieces|${itemPattern})\\b`,
    "i",
  ).test(after);
}

export function extractExplicitBalanceDue(text: string) {
  const normalized = normalizeBusinessText(text).replace(/,/g, "").toLowerCase();
  const balancePatterns = [
    /\b(?:still|current|remaining|left|balance|outstanding|abhi)\b[^\d]{0,70}(\d+)\s*(?:rupees|rs|inr)?/i,
    /\b(?:due\s+balance|balance\s+due|baaki\s+due|outstanding\s+due)\b[^\d]{0,40}(\d+)\s*(?:rupees|rs|inr)?/i,
  ];

  for (const pattern of balancePatterns) {
    const match = normalized.match(pattern);
    if (match) return Number(match[1]);
  }

  return undefined;
}

function extractItems(lower: string, isRecovery: boolean) {
  if (isRecovery) return ["due recovery"];
  const items = knownItems.filter((item) => lower.includes(item));
  if (isDueRecoveryText(lower) && items.length === 0) {
    return ["due recovery"];
  }
  return items.length ? items : ["general sale"];
}

function inferSignal(
  lower: string,
  status: PaymentStatus,
  isRecovery: boolean,
): BusinessActivity["signal"] {
  if (isRecovery) return "due_recovery";
  if (/stock|inventory|restock/.test(lower)) return "inventory";
  if (status === "pending") return "credit_sale";
  if (/upi/.test(lower)) return "upi_sale";
  return "cash_sale";
}

function isPaidText(lower: string) {
  return /(paid|pay|payed|cleared|clear|received|gave|given|settled|upi|cash|de diya|diya|mil gaya)/i.test(
    lower,
  );
}

function isCreditText(lower: string) {
  return /\b(pending|due|dues|udhaar|udhar|udhari|udari|baaki|balance|credit|chadha|chada|chadhaya|chadaya)\b/i.test(lower);
}

function isDueRecoveryText(lower: string) {
  const paymentWords = "(paid|pay|payed|cleared|clear|received|got|gave|given|settled|return|repaid|chuka|de diya|diya)";
  const dueWords = "(old due|pending dues?|dues?|udhaar|udhar|udhari|baaki|balance|credit)";
  return (
    new RegExp(`${paymentWords}.{0,40}${dueWords}`, "i").test(lower) ||
    new RegExp(`${dueWords}.{0,40}${paymentWords}`, "i").test(lower) ||
    /\bold\s+(udhaar|udhar|balance|due)\b/i.test(lower)
  );
}

function calculateExtractionConfidence({
  customer,
  amount,
  items,
  text,
}: {
  customer: string;
  amount: number;
  items: string[];
  text: string;
}) {
  let score = 0.42;
  if (customer !== "Unknown Customer") score += 0.2;
  if (amount > 0) score += 0.22;
  if (items[0] !== "general sale") score += 0.12;
  if (/(pending|paid|upi|cash|udhaar|udhar|baaki|due)/i.test(text)) score += 0.04;
  return Number(Math.min(score, 0.98).toFixed(2));
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function roundToNearestThousand(value: number) {
  return Math.max(5_000, Math.round(value / 1000) * 1000);
}
