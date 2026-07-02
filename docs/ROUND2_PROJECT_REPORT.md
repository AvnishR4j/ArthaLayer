# ArthaLayer Round 2 Project Report

## 1. Project Overview

ArthaLayer is an AI-powered financial identity layer for informal MSMEs. The solution helps local shops convert unstructured business activity into structured records and loan-readiness evidence.

Informal MSMEs often have real business activity but weak documentation. A shop owner may remember who bought on credit, receive some payments through UPI, track stock manually, and maintain dues in notebooks or chats. This creates a trust gap: the business may be healthy, but lenders and support programs cannot easily evaluate its cash flow.

ArthaLayer solves this by turning daily activity into a usable financial profile. The MVP demonstrates how messy activity text or voice transcripts can become structured records, metrics, risk flags, strengths, and a lender-friendly report.

Selected hackathon domains:

- AI & Automation
- Digital Transformation
- Sustainability & FinTech
- Open Innovation

## 2. Technology Stack Used

- Frontend: Next.js, React, TypeScript
- Styling: Tailwind CSS v4
- Backend: Next.js API Routes
- Database: Supabase Postgres with local fallback for demo reliability
- Logic layer: TypeScript extraction and scoring engine
- Report export: Browser print / save-as-PDF flow
- Deployment-ready target: Vercel

The current MVP uses deterministic extraction to keep the demo reliable without API keys. A production version can plug in OpenAI, Gemini, Whisper, or other speech-to-text and LLM services for multilingual extraction.

## 3. System Architecture

```text
Merchant daily activity
  -> Voice-like note / WhatsApp-like message / manual text
  -> Extraction API
  -> Entity extraction
     - customer
     - amount
     - items
     - payment status
     - business signal
  -> Owner review and confirmation
  -> Activity API
  -> Supabase Postgres or local fallback
  -> Structured business activity ledger
  -> Metrics engine
     - sales activity
     - pending dues
     - due recovery
     - repeat customers
     - active customers
  -> Loan-readiness scoring
  -> Lender-style report
```

Core components:

- Input capture: lets the shop owner enter a messy transaction note or transcript.
- Extraction API: converts the note into structured fields.
- Review layer: prevents blind automation by requiring owner confirmation.
- Persistence layer: stores confirmed business records through Supabase when configured.
- Metrics engine: calculates business signals from confirmed records.
- Report layer: generates a readable loan-readiness summary.

## 4. Key Features and Functionality

### AI Activity Capture

The user can enter realistic shop activity such as:

```text
Ramesh bought 2 kg rice and 1 oil packet, INR 450 pending.
```

The system extracts:

- customer name
- item list
- amount
- payment status
- activity signal such as credit sale, UPI sale, cash sale, due recovery, or inventory
- confidence score and review note

### Owner Review

The MVP does not add extracted records blindly. It shows the result first and asks the owner to confirm. This is important because informal data can be noisy and should remain owner-controlled.

### Business Dashboard

The dashboard shows:

- recorded sales
- pending dues
- due recovery rate
- repeat customer count
- strengths and risk flags
- suggested working capital range

### Persistent Records

Confirmed activities are saved through a backend API. When Supabase credentials are configured, records persist in Postgres tables for merchants, business activities, and correction logs. If the backend is unavailable during evaluation, the app falls back to local demo storage so the prototype remains usable.

### Loan-Readiness Report

The report converts daily activity into lender-friendly evidence:

- loan-readiness score
- working capital suggestion
- active customer count
- repeat customer count
- due recovery rate
- AI-generated lender summary

This is the main differentiator. The product is not only a billing tool; it creates a financial identity layer for businesses that do not have clean formal records.

## 5. Innovation

Many MSME tools focus on invoices, accounting, or inventory. ArthaLayer focuses on the missing middle: converting informal proof of business activity into structured financial evidence.

The innovation is the financial identity layer:

- It works with messy, low-friction inputs rather than forcing formal accounting from day one.
- It connects operational behavior with credit-readiness.
- It keeps the owner in control through review and consent.
- It creates explainable lender summaries instead of opaque scores.

## 6. Scalability

The MVP can scale in stages:

- Stage 1: Single-shop web MVP with Supabase-ready activity records.
- Stage 2: Authentication, merchant profiles, and multi-shop permissions.
- Stage 3: WhatsApp Business integration, voice input, UPI parsing, and invoice import.
- Stage 4: Lender dashboard and consent-based sharing.
- Stage 5: Multi-language rural and semi-urban deployment.

Technical scaling path:

- Expand the current Supabase schema with row-level security and merchant accounts.
- Add Redis or queue-based processing for larger extraction workloads.
- Use an LLM extraction API behind a structured schema validator.
- Deploy on Vercel or cloud infrastructure with monitored API routes.
- Add role-based access control for merchants, partners, and lenders.

## 7. Deployment and Implementation Roadmap

### Current Round 2 MVP

- Interactive web prototype
- Extraction API route
- Activity persistence API route
- Supabase schema for merchants, activities, and correction logs
- Seed business data
- Live metrics calculation
- Loan-readiness report preview
- Printable report export

### Next 2 Weeks

- Add merchant login.
- Add CSV/PDF report download.
- Add multilingual input support.
- Add better score explanation and model validation.

### Next 1-2 Months

- Pilot with 5-10 local shops.
- Collect real transaction patterns with consent.
- Add WhatsApp/UPI import flows.
- Build lender-facing dashboard.
- Improve risk scoring through feedback from bankers or NBFC mentors.

### Production Considerations

- User consent before using any financial data.
- Clear disclaimer that ArthaLayer supports credit evaluation but does not approve loans.
- Data encryption and audit logs.
- Human review for lending decisions.
- Compliance review before financial institution integrations.

## 8. Demo Instructions

1. Start the app with `npm run dev`.
2. Open `http://localhost:3000`.
3. Enter or select a sample shop activity.
4. Extract the structured record.
5. Confirm it.
6. Observe the saved record, updated dashboard, customer ledger, and report.
7. Print or save the report as PDF from the browser.

## 9. Evaluation Fit

Technical implementation:

- Built as a functional Next.js MVP with frontend, API route, extraction logic, and scoring logic.
- Includes a backend persistence layer with Supabase-ready schema and graceful local fallback.

Functionality and performance:

- Runs locally without third-party API keys.
- Extraction and scoring are instant for demo data.
- Can persist confirmed records when Supabase environment variables are configured.

Innovation:

- Moves beyond accounting by creating a financial identity layer for informal MSMEs.

Scalability:

- Clear path to database storage, LLM extraction, integrations, and lender dashboards.

Overall execution quality:

- Includes a complete demo flow, readable UI, explainable scoring, and submission documentation.
