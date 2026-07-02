# ArthaLayer Round 2 Demo Script

## 60-90 Second Demo Flow

Start with the problem:

> Local shops have real business activity, but much of it stays informal: credit sales, WhatsApp notes, UPI messages, verbal dues, and manual stock decisions. Because this data is scattered, the shop cannot easily prove cash flow or repayment behavior.

Show the product:

1. Open the ArthaLayer MVP.
2. Point to the loan-readiness score and dashboard.
3. Select the sample entry: `Ramesh bought 2 kg rice and 1 oil packet, INR 450 pending.`
4. Click `Extract structured record`.
5. Explain that ArthaLayer extracts customer, items, amount, payment status, business signal, and confidence.
6. Click `Confirm and add record`.
7. Show that the record is saved through the backend status bar and metrics update instantly.
8. Scroll to the loan-readiness report.
9. Click `Print / save report` to show that the owner can export a lender-style report.

Close with the differentiator:

> ArthaLayer is not just another billing or inventory app. It is a financial identity layer for informal MSMEs. It turns daily activity into structured evidence that can support credit evaluation, working capital decisions, and business growth.

## Judge Questions to Prepare For

What makes this different?

ArthaLayer starts from informal activity and creates financial evidence. Most tools expect formal records first.

Is this a loan approval system?

No. It supports credit evaluation by generating explainable business signals. Final loan decisions remain with lenders after KYC, consent, and checks.

Why is the MVP deterministic?

For Round 2 reliability. The extraction architecture is ready for an LLM or speech-to-text model, but the submitted prototype must run consistently without API keys.

Does it have a backend?

Yes. Confirmed records go through Next.js API routes and can persist in Supabase Postgres. If credentials are unavailable during judging, the app falls back gracefully so the demo does not break.

How will it scale?

By adding merchant authentication, row-level permissions, multilingual voice input, WhatsApp/UPI integrations, lender dashboards, consent controls, and explainable scoring.

What is the first market?

Small kirana stores, local shops, service providers, and informal MSMEs that already use UPI or WhatsApp but do not maintain formal digital books.
