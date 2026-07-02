# ArthaLayer

ArthaLayer is an AI-powered financial identity layer for informal MSMEs. It converts daily shop activity such as voice-like entries, WhatsApp messages, dues, payments, and item movement into structured business records, cash-flow metrics, and a lender-ready loan-readiness report.

This repository contains the Round 2 functional MVP for Evolothon 1.0.

## Problem

Small local shops often run on informal records: verbal credit, WhatsApp notes, handwritten dues, scattered UPI references, and memory-based inventory decisions. Because this activity is not structured, many viable MSMEs struggle to show reliable cash flow, repayment discipline, and business continuity when applying for credit.

ArthaLayer focuses on three pain points:

- Informal activity is not automatically converted into usable business records.
- Lenders cannot quickly understand cash-flow behavior for thin-file merchants.
- Shop owners do not get simple signals about dues, repeat customers, and working capital readiness.

## MVP Features

- AI-style activity extraction from messy shop text or voice transcripts.
- Owner review before confirming extracted records.
- Structured sales, dues, UPI, cash, due-recovery, and inventory signals.
- Live business dashboard with recorded sales, pending dues, due recovery, and repeat customers.
- Loan-readiness scoring with strengths, risk flags, and suggested working capital range.
- Printable loan-readiness report for lender or hackathon demo submission.
- API endpoint for extraction at `POST /api/extract`.
- Persistent backend-ready records through Supabase at `GET`, `POST`, and `DELETE /api/activities`.
- Backend fallback mode so the demo still works if Supabase credentials are missing during evaluation.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS v4
- Supabase Postgres for persistent merchant records
- Deterministic extraction engine for the MVP demo
- Browser print flow for report export

The extraction layer is intentionally API-key-free so it can run reliably during evaluation. In production, it can be upgraded to OpenAI, Gemini, or a multilingual speech-to-text plus LLM pipeline.

## Architecture

```text
Shopkeeper input
  -> Text / voice transcript
  -> /api/extract
  -> Activity extraction engine
  -> Owner review
  -> /api/activities
  -> Supabase Postgres or local fallback
  -> Structured business ledger
  -> Metrics engine
  -> Loan-readiness score + report
```

Main files:

- `src/app/page.tsx` - interactive MVP interface and report preview.
- `src/app/api/extract/route.ts` - extraction API route.
- `src/app/api/activities/route.ts` - persistent activity API with Supabase fallback.
- `src/app/api/corrections/route.ts` - correction logging endpoint for future model improvement.
- `src/lib/arthalayer.ts` - demo data, parsing logic, scoring model, and report summary.
- `src/lib/supabase/server.ts` - server-only Supabase client and row mapping.
- `supabase/schema.sql` - database schema for merchants, activities, and extraction corrections.
- `docs/ROUND2_PROJECT_REPORT.md` - project report aligned with Round 2 submission requirements.

## Demo Flow

1. Run the app.
2. Choose a sample shop activity or type a custom entry.
3. Click `Extract structured record`.
4. Review extracted customer, amount, status, signal, and item list.
5. Confirm the record.
6. Watch dashboard metrics and the loan-readiness report update.
7. Use `Print / save report` to export the lender-style report.

## Local Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase Backend

The app works without Supabase by using a local fallback, but a configured Supabase project gives the Round 2 demo a more complete backend implementation.

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local`.
4. Add:

```bash
SUPABASE_URL=your-project-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
DEMO_MERCHANT_ID=00000000-0000-0000-0000-000000000001
```

5. For Vercel, add the same variables in Project Settings -> Environment Variables and redeploy.

`SUPABASE_SERVICE_ROLE_KEY` must stay server-side only. It is used only inside Next.js API routes and is never sent to the browser.

## Verification

```bash
npm run lint
npm run build
```

## Roadmap

- Add multilingual voice input for Hindi, Hinglish, and regional-language shop entries.
- Connect consent-based UPI, POS, WhatsApp Business, and invoice data sources.
- Add merchant authentication and persistent database storage.
- Add row-level security policies when moving from demo merchant mode to multi-merchant accounts.
- Add lender dashboard with explainable risk signals.
- Add privacy controls, audit logs, and owner-controlled data sharing.
- Deploy production build on Vercel with analytics and monitored API routes.
