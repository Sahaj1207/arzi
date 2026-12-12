# Arzi — अर्ज़ी

**Speak your legal problem. Get a document reviewed by an advocate.**

A person speaks their problem in **Hindi, Marathi, English, Telugu or Kannada** (or a mix, like Hinglish). 18 more Indian languages are in Beta, so 23 languages in total. Arzi sorts it into one of three lanes:

1. **A notice Arzi can draft:** a **security deposit** a landlord or PG owner has not returned, **money lent** to someone who has not paid it back, or any other **money owed** by a person or an organisation (a college fee refund, unpaid salary, a freelance payment, an advance or booking refund). Arzi asks the follow-up questions by voice, drafts a formal English legal notice, and an advocate reviews it. Once it's approved, Arzi reads it back point by point in the person's own language and records their spoken consent. Also in this lane: an **affidavit**, starting with the **name affidavit** ("one and the same person") for a name written differently on a person's documents (for example the Aadhaar card and a marksheet). Its template has not yet been reviewed by a notary, and the affidavit screen and PDF say so.
2. **A problem that needs a lawyer** (property, family, a job problem that is not unpaid money, cheque bounce, consumer, a certificate such as EWS, income or caste, anything else): Arzi drafts nothing. It writes a short case summary in the person's language and in English, saves it as a **consultation request** for the advocate, and points to **15100** (NALSA free legal aid).
3. **Violence, threats or online fraud:** Arzi stops at once and shows **112**, **1930** (cyber crime) and **15100**.

The person never has to type. Arzi is a document tool: it does not give legal advice or recommend lawyers.

Review desk for advocates and notaries: /advocate/login, then tap **Use demo account** (live: https://arzi-2p1d.onrender.com/advocate/login). Demo accounts are listed under [Review desk and queue](#review-desk-and-queue).

> Prototype for Scaler x Wispr Flow "India Runs on Voice", Grand Finale, 13 Dec 2026. Theme: public infrastructure and civic services. **Prototype, not legal advice.**

**Demo video (2:46):** https://youtu.be/8Nf_zM0pxQ0

**Live demo:** https://arzi-2p1d.onrender.com (open it in Chrome). The review desk is at [`/advocate/login`](https://arzi-2p1d.onrender.com/advocate/login): tap **Use demo account**, pick one, then **Sign in**. It runs on Render's free tier, so if nobody has used it for a while the first visit can take about a minute to load.

## Run it (no keys needed)

```bash
git clone https://github.com/Sahaj1207/arzi.git
cd arzi
docker compose up
```

Open **http://localhost:3000** in **Google Chrome** or **Microsoft Edge**. You don't need a `.env` file or any API keys.

- Review desk: **http://localhost:3000/advocate/login**, then **Use demo account** (three demo accounts, see below).
- Sample cases are added on every start, so the queue always has something to review.
- Data (the SQLite database, consent recordings and PDFs) is kept in the `arzi-data` Docker volume.

**Option 2: private speech with our own engine**

```bash
docker compose --profile local up
```

This also starts `indic-asr`, Arzi's own speech-to-text running on your laptop. No AI company receives your voice, and it works offline. The first run downloads the speech models, so it takes longer to start.

## 2-minute tour for judges

The first visit shows a 3-step walkthrough (**Skip** works), then, when Arzi's own speech service is not running (e.g. the live link), a one-time **Before you start** sheet: **Accept & continue** or **Type instead**. Both can be opened again from the footer (**How it works**, **Privacy & AI**).

With a microphone, first pick what to make: **Draft a legal notice** (deposit, money lent, fees or refund, other money owed), **Draft an affidavit (for notary)** (then **Name correction** or **EWS income declaration**), or **Not sure? Just speak** (Arzi works it out from your words). Every yes/no question has big **Yes** / **No** buttons beside the mic (tap or speak; one tap answers at once, even while Arzi is still talking). Names, amounts and dates are confirmed at once; the rest in one final summary, whose **Yes** / **No** / **Change** buttons work while it is being read. On the preview page (**What the advocate will see**), tap any detail or **Change a detail** to fix it; nothing is sent until **Send for review**. Every amount is read back in figures and words ("3,00,000, three lakh rupees"); large amounts are checked twice.

No microphone? These all work without one:

1. On the home page, press **Try a sample case** (a deposit) or **Try a money-lent sample**. The real voice interview runs, with the sample answers appearing on screen word by word as if someone were speaking them. Arzi asks each question, repeats each answer back and confirms it. The demo advocate then approves the notice, and the read-back and consent screen opens.
2. Or press **Skip to an approved document** to go straight to that screen.

On the read-back screen, try:

- **Pause / Continue**, **Repeat this point** and **Slower / Faster** (the speed is remembered on the device).
- Saying "English" to hear the full English notice instead of the summary.
- Giving consent, either by saying "yes, I understood and I agree" or with the button.
- Each document page shows a **step tracker** (Drafted → Reviewed by advocate → You agreed → Ready to send) and one main action for its state. **Download PDF** and **Share** stay locked until the person has listened and agreed by voice. **Share** opens the phone's own share menu (Web Share API), falling back to WhatsApp and **Copy link**.
- **My documents:** tap a row to open it; **⋯** has Download PDF, Share and Delete; **Select** deletes several at once. Every delete asks first, then waits 5 seconds for **Undo** before anything leaves the server. Status chips (Waiting for review, Changes needed, Approved, Ready), filters (All, Needs action, Ready), newest first. **Delete all my documents** (a small link at the bottom) erases everything from the server after a confirmation.

With a microphone, press the big mic and tell the whole story in your own words, for example *"I left my PG in September, the owner still has my ₹25,000 deposit and says he will cut money for painting"*, or *"I gave my friend ₹50,000 five months ago and he hasn't returned it"*, or *"my employer has not paid my salary"* (that one becomes a consultation request). Arzi keeps listening until you pause for about 3 seconds or tap the mic (up to 2 minutes). You can tap the mic while Arzi is talking to answer straight away.

Then open **/advocate/login**, tap **Use demo account** → **R. Mehta (demo)** → **Sign in**. **Claim** a case from the **Open queue**, edit the notice and **Approve** it, or **Request changes** with a note. If you request changes, the citizen sees your note and a **Fix my details** button, corrects the details by voice, and the fixed notice comes back to you (the same advocate) as version 2. Consultation requests are in the same queue: claim one to read the case summary, then **Handled**.

On any document page or in **My documents**, **Save my documents link** makes a private link (`/me/…`) to send to your own WhatsApp. Opening it on another phone brings the documents back (and merges them with any already there). **Make a new link** stops the old one working.

## Review desk and queue

Advocates and notaries sign in with their **enrolment / registration number and a password** (the number alone never signs anyone in). There is no public sign-up; these demo accounts are created on every start:

| Account | Password | Role | Reviews |
|---|---|---|---|
| `DEMO/0001/2026` R. Mehta (demo) | `arzi-demo-0001` | Advocate | Hindi, English |
| `DEMO/0002/2026` A. Kulkarni (demo) | `arzi-demo-0002` | Advocate | Marathi, Telugu, Kannada |
| `DEMO/0003/2026` S. Deshpande (demo) | `arzi-demo-0003` | Notary | all five languages |

On the login page, **Use demo account** fills one of them (shown only while `DEMO_MODE` is on, the default).

How the queue works:

- Every notice, affidavit and consultation request enters **one queue**. Notices and consultations go to **advocates**, affidavits to **notaries**, and only reviewers who read the case's language see it.
- Before claiming, a reviewer sees only a summary: type, language, amount and how long it has waited. **Claim** is atomic: if two reviewers press it at the same moment, one gets the case and the other sees "Someone else just took this case".
- Only the reviewer holding a case can edit, approve, request changes or release it. A claim runs out after `CLAIM_TTL` (24 h by default) and the case goes back to the queue; the clock stops while the citizen is fixing details and restarts when the fix arrives. **Release** (with an optional reason) puts it back at once.
- Edits carry the version they started from, so an edit made on an old version is refused instead of overwriting a newer one.
- The approved notice reads "Reviewed by Advocate [the approving account's name]". Sample cases are approved automatically by a system account (no login) and say "Sample document — auto-approved for the demo. Not reviewed by an advocate." instead.
- Every claim, release, edit, request for changes, approval and automatic approval is kept in an append-only **audit trail**, shown on the case page (times in IST, stored in UTC).
- If no reviewer covers a language, the citizen is told honestly that the document is waiting for a reviewer.
- **Bar Council of India Rule 36:** citizens never choose, rank or see a list of lawyers. There are no ratings, rankings, ads or "best match" scoring anywhere; cases are taken from a neutral queue, and a reviewer is shown with factual details only (name, number, area of practice).

## How it works

```mermaid
flowchart LR
  A[Citizen tells the story<br/>hi / mr / en / te] --> L{Which lane?}
  L -- violence, threats, cyber fraud --> X[Stop: 112 · 1930 · 15100]
  L -- needs a lawyer --> Y[Consultation request<br/>case summary in 2 languages · 15100]
  L -- deposit / money lent --> B[Voice interview<br/>7 or 8 details, each read back + confirmed]
  B --> C[Draft<br/>English notice + summary in user's language]
  C --> D{Advocate<br/>/advocate}
  D -- Request changes + note --> E[Fix my details<br/>by voice] --> C
  D -- Approve --> F[Read-back<br/>point by point]
  F --> G[Spoken consent<br/>recorded]
  G --> H[PDF · My documents · Share]
```

**The notices:** each is sent by the person in their own name, gives the other side **15 days** to pay, claims **the amount only**, and reserves the right to claim interest and legal costs. The line "Reviewed by Advocate [name]" appears only after the advocate approves.

**Details needed.** *Deposit (7):* your name, your address (the rented place), the landlord's name, the landlord's address ("same as mine" works), the deposit amount, the date you moved out, and how long the deposit has been pending. *Money lent (8):* your name and address, the borrower's name and address, the amount, the date you gave it, the date they promised to return it ("no date was fixed" works), and how you paid (cash, UPI, bank transfer or cheque). In demo mode Arzi asks for each one. In AI mode Arzi first takes every detail already in the story, reads them back in one summary for a yes, and then asks only for what's missing. Other useful facts from the story (the landlord's excuse, deductions they want to make) go into the notice as their own paragraph, which the advocate checks.

## When things go wrong

| Situation | What Arzi does |
|---|---|
| Noise or unclear speech | "I could not hear you clearly…", then asks again. After 2 failed tries, a keyboard appears. |
| Misheard numbers or names | Every answer is read back and confirmed. Amounts and dates are shown large and read digit by digit. "Change the amount" fixes a single field. |
| Amounts spoken as words | "bees hazaar", "saadhe atharah hazaar", "twenty thousand", "वीस हजार" and digits are all understood. If an amount can't be read, Arzi asks again instead of guessing. |
| Dates in the wrong order | A "pending since" date before the move-out date (or a promised date before the money was given) is questioned once: "That date is before you moved out. Is it right?" |
| Mixed languages | Hinglish and Marathi-English are accepted. Saying "Speak in Marathi" switches the language. |
| Silence | After 8 seconds Arzi repeats the question once, then pauses with a **Tap to continue** button. |
| A problem Arzi can't draft for (property, family, job, cheque bounce, consumer, other) | No dead end: Arzi explains that it needs a lawyer's advice, offers to save a case summary as a consultation request, says an advocate can read it (nothing is booked), and shows **15100** for free legal help now. |
| Violence, threats, or online fraud | Arzi stops at once and shows **112**, **1930** (cyber crime) and **15100**, the most relevant first. |
| "yes" said at a name or address question | Not accepted as a name or address; the question is asked again. |
| Browser without speech recognition | Arzi says so clearly and shows the keyboard. |
| PDF engine fails | The app keeps running and opens a printable page with a big **Save as PDF** button instead. |
| A paid AI service fails or runs out of credits | Speech falls back Sarvam → Groq → browser. Once only the browser is left, Arzi asks the question again. |

## Demo mode vs AI mode

Everything works in **Demo mode** with no keys. Two optional keys in `.env` add outside AI services:

- **`SARVAM_API_KEY`** ([Sarvam AI](https://docs.sarvam.ai)) turns on **AI mode**: speech-to-text, voice and help understanding answers.
- **`GROQ_API_KEY`** ([Groq](https://console.groq.com/docs/speech-to-text), free plan) adds a free **backup speech-to-text**, `whisper-large-v3`.

**Speech-to-text fallback order: Sarvam → Groq → browser speech.** If Sarvam fails on an answer (out of credits, timeout, down), the server sends *the same recording* to Groq, so the citizen isn't asked again. If Groq fails too, or Arzi reaches Groq's free limits (20 requests a minute, 2,000 a day, counted by Arzi before Groq refuses, and any `retry-after` respected), the session switches to the browser's own speech and asks the question again. A service that ran out of credits is skipped for a few minutes instead of being tried on every answer. Either key works on its own.

With a Sarvam key:

| | Demo mode (default) | AI mode (Sarvam key set **and** "Accept & continue" chosen) |
|---|---|---|
| Speech to text | Browser Web Speech API | Sarvam `saaras:v4`: the answer is recorded and uploaded; better with code-mixed speech and noise. Backup: Groq `whisper-large-v3`, then the browser |
| Voice | Browser speech synthesis | Sarvam `bulbul:v3`, used only when the browser has no voice for the language (often the case for Telugu) |
| Understanding answers | Built-in parsers and keywords, one question at a time | `sarvam-105b-conversations` sorts the problem into a lane, reads the whole story for every detail plus extra facts, then fills gaps in single answers the parsers can't read. The AI only *suggests* values; Arzi reads them back and the citizen confirms them. |
| Consultation summary | The citizen's own words, dates and amounts found by the parsers, and a fixed list of documents to bring | The LLM writes the facts, dates, amounts and people in both languages; the documents list stays the fixed one |
| Notice | Legal template | The same template, plus a numbered "I further state that…" paragraph with the extra facts from the story, and a matching point in the summary. Names and addresses spoken in Devanagari or Telugu script are transliterated into English letters for the English notice; the summary keeps the original script. |

- **Names in English letters:** without AI, Arzi does **not** transliterate. A name or address given in another script stays in that script in the English notice, and the advocate's review screen shows a banner ("Names or addresses are in Devanagari. Write them in English letters before approving.") with those details highlighted, until the advocate has written them in English letters.
- **The citizen's own words are quoted:** a free answer (what the money is for, what was promised, the purpose of an affidavit) is placed in the document inside “ ”, exactly as given.
- **Consent first:** with any key set, the first visit shows a **Before you start** sheet (a bottom sheet on phones, a dialog on computers) naming the services in two short lines, with **Accept & continue** or **Type instead**. The choice is remembered on the device and can be changed any time under **Privacy & AI** in the footer (which also carries the DPDP Act line). Without AI, nothing is sent to an AI service: you type (or use the phone's own speech) and drafting stays in demo mode. The spoken "I understood and I agree" at the end of the read-back is still recorded.
- **Never stuck:** when every service has failed, the session goes back to browser speech. One short footer line, in the chosen language, says where the voice goes now: "Voice: typing, nothing sent", "Voice: Sarvam AI → Groq", or "Voice: Groq" once Sarvam has failed.
- With only a Groq key, Groq does speech-to-text while the voice and drafting stay in demo mode.
- **Keys stay on the server.** The browser only learns *which* services are on, never the key. Paid calls are capped per anonymous user and per IP per day (`PAID_CALLS_PER_USER_PER_DAY`, `PAID_CALLS_PER_IP_PER_DAY`), so a public link can't use up all the credits.
- Wispr Flow (access is by approval only) and Anthropic are planned but not built yet. Their keys are ignored.

All settings are optional and listed in [`.env.example`](.env.example):

| Variable | Default | What it does |
|---|---|---|
| `SARVAM_API_KEY` | not set | Turns on AI mode: Sarvam speech-to-text, voice, story/lane understanding, transliteration, AI consultation summaries |
| `SARVAM_TTS_SPEAKER` | `priya` | The Sarvam `bulbul:v3` voice |
| `GROQ_API_KEY` | not set | Free backup speech-to-text (`whisper-large-v3`) |
| `GROQ_REQUESTS_PER_MINUTE` / `GROQ_REQUESTS_PER_DAY` | `20` / `2000` | Arzi's own Groq limits (the free plan's) |
| `WISPR_API_KEY`, `ANTHROPIC_API_KEY` | not set | Planned, not built yet: ignored |
| `DEMO_MODE` | on | Shows **Use demo account** on the review-desk login. `0` hides it (the demo accounts still exist) |
| `CLAIM_TTL` | `86400` | Seconds a reviewer may hold a case before it returns to the queue |
| `SESSION_SECRET` | random per start | Secret for hashing reviewer sessions and documents links. Set it so sessions survive a restart (Render generates one) |
| `LOG_REQUESTS` | not set | `1` logs each request (documents-link tokens are redacted) |
| `PAID_CALLS_PER_USER_PER_DAY` / `PAID_CALLS_PER_IP_PER_DAY` | `150` / `500` | Daily caps on paid AI calls |
| `PORT` | `3000` | Server port |
| `DATA_DIR` | `./data` | SQLite database, consent recordings, PDFs |
| `CHROMIUM_PATH` | auto | Chrome/Chromium for PDFs |
| `PDF_ENGINE` | `auto` | `auto`, `chromium`, or `print` (browser Save as PDF; used on Render's free tier) |

## Affidavit: name affidavit

It appears as a normal document type, like the notices. Asking for a **notary** or an **affidavit** (नोटरी, शपथपत्र, प्रतिज्ञापत्र, నోటరీ, అఫిడవిట్…) also leads here. Anything about **EWS** goes to the **EWS income-and-assets affidavit** (below). A request for an **income or caste certificate** is never refused outright: Arzi explains that it cannot issue certificates (the tehsil or local office does), offers the name affidavit if the name differs on documents, and otherwise saves a consultation summary for an advocate. A small note on the affidavit screen and on the PDF (page 2, never the stamp-paper page) says: *"Template not yet reviewed by a notary. Prototype only."* The site-wide "Prototype, not legal advice" note stays. A story like "my name is different on my documents" goes to the **name affidavit** ([`shared/src/families/name-affidavit.js`](shared/src/families/name-affidavit.js), a data file like money owed).

- **Questions** (by voice, en/hi/mr/te): the affidavit's language (English, Hindi, Marathi or Telugu), the correct full name and the document it is written in, the other way it is written and in which document, any other differences (or "no"), father's or husband's name, age (18+), address, purpose (passport, college, bank…) and the place of signing. Story extraction works as for notices.
- **No ID numbers.** Arzi never asks for Aadhaar, PAN, passport or other numbers; documents are named by type only. Numbers that look like IDs are removed from answers, the server refuses them, and the AI is told never to include them.
- **Fixed skeleton** in all four languages: title, deponent details (name, age, father's or husband's name, address), numbered declarations, the deponent's signature, and a verification with the place and a blank date (filled in on the day of signing). The AI only helps fill the details, which the citizen confirms; no statutory citations, nothing invented, no story "facts" paragraph.
- **Review:** the advocate desk is the **review desk**; an affidavit is reviewed as **Notary (demo)** with factual details only (the notary account's name, registration number and area). Same claim, approve and request-changes flow. No "reviewed by" line is printed in the affidavit: the notary seals the printed copy in person.
- **Bilingual read-back:** each point in the citizen's language, with the same point in the affidavit's language (or English) underneath. The last point is the next step: *"Print this on stamp paper of the value your state requires, then sign it in front of a notary with your original documents. Arzi cannot notarise documents."* "Hear the affidavit in …" reads the whole affidavit in its own language.
- **Files** (after the spoken consent): a **PDF for stamp paper** (the top third left blank for the stamp paper's header, the deponent's signature line, a box for the notary's seal; page 2, "do not print on stamp paper", holds the read-back and the consent record) and a **Word file (.docx)** so a notary can edit it.
- **Next steps** on the document page: general guidance (*"Buy non-judicial stamp paper or an e-stamp of the value your state requires; the notary or stamp vendor can tell you the amount."*, no fixed amounts), and two paths with steps: **Get it attested by a partner notary (demo)** (no booking is made; Arzi has no partner notaries yet) or **Take it to any notary yourself**.
- **Sample case:** "Try a name-affidavit sample": Priya Ramesh Sharma (Aadhaar card) vs Priya Sharma (10th marksheet), for a passport application.

## Affidavit: EWS income and assets self-declaration

Added for the finale ([`shared/src/families/ews-affidavit.js`](shared/src/families/ews-affidavit.js)). Any mention of EWS (EWS, ईडब्ल्यूएस, ఈడబ్ల్యూఎస్, ಇಡಬ್ಲ್ಯೂಎಸ್…) leads here; income and caste certificates still go to lane 2. A **generic self-declaration only**: name, father's or husband's name, age, address, state, the whole family's total income for the last financial year (in figures and words), a fixed declaration that the family does not own agricultural land, a residential flat or a residential plot above the limits that apply to them, purpose and place. It does **not** state any income or property limit, scheme rule or law. The screen and the PDF (page 2) say *"Formats differ by state and authority; check with the issuing office."* and *"Template not yet reviewed by a notary. Prototype only."* Reviewed by the notary on the desk. Questions and the affidavit text in English, Hindi, Marathi, Telugu and Kannada (Kannada written by AI, unchecked); other languages use English. Never asks for ID numbers. Sample: a student from Latur applying for an EWS certificate for college admission (₹3,60,000 family income). Tests: `server/test/ews-affidavit.test.js`, `client/test/sample.test.js`, `client/test/routing-reported.test.js`.

## Free legal aid: "Can I get free legal aid?"

Information only, no eligibility check. A card on the consultation (lawyer summary) screen and a footer link open the same text: who can get free legal aid under Section 12 of the Legal Services Authorities Act, 1987 (women, children, members of Scheduled Castes or Tribes, persons with disabilities, industrial workers, victims of a disaster or trafficking, people in custody, people with an income below their state's limit); that the Legal Services Authority decides, not Arzi; and a tap-to-call **15100** link plus the District Legal Services Authority (DLSA) at the district court. In English, Hindi, Marathi, Telugu and Kannada (Kannada checked by a native speaker); other languages show English. Code: `client/src/components/LegalAidCard.jsx`; test `server/test/legal-aid-e2e.test.js`; screenshot `node scripts/aid-screen.mjs hi`.

## Adding a notice family

Notice types after deposit and loan are **data files**, not code. The first one is
[`shared/src/families/money-owed.js`](shared/src/families/money-owed.js) ("Money owed (other)", the lane-1 catch-all). One file holds:

- **fields**: id, type (`name`, `address`, `amount`, `date`, `text`, `note`, `payment` with its allowed `modes`), the advocate's label, and the label and spoken question in en / hi / mr / te;
- **roles**: which fields are the sender, the other party and the amount (lists, titles and the advocate desk use these);
- **routing** words: a story goes to the family when it has a `context` word and an `unpaid` word and is not a deposit, a loan, or a property or family dispute (those stay in lane 2);
- the **notice skeleton**: fixed, human-written English paragraphs with `{placeholders}` (the demand, the 15-day deadline, the reservation of interest and costs). A paragraph with `when` is left out when that field is "none";
- the plain-language **summary** (5 points per language), the **confirmation** question, **change words** for "change the …", and the **sample case** with its scripted answers.

The AI never writes legal wording. In AI mode it only (a) fills details from the story, which the person confirms, (b) writes the `{facts}` paragraph ("The facts in brief are as follows: …") from the person's own story, and (c) translates free answers spoken in Hindi, Marathi or Telugu into English for the notice. Any AI sentence that cites a law or makes a legal claim (a section, an Act, "liable", "damages", "interest", "fraud"…) is dropped. Without AI, the notice is the template filled with the confirmed answers.

To add a family: copy `money-owed.js`, change it, and add it to [`shared/src/families/index.js`](shared/src/families/index.js). The interview, drafting (`server/src/drafting/family.js`), summary, advocate desk, My documents, the sample-case button and the Telugu review sheet pick it up. Add a test like `server/test/money-owed.test.js`.

## Compliance: Bar Council of India Rule 36 and the DPDP Act, 2023

- **No advertising of lawyers.** No ratings, reviews, rankings, "top lawyer" labels, success claims or paid placement anywhere. The UI says a document is "reviewed by an advocate"; it never says "hire a lawyer". The old animated "ADVOCATE VERIFIED" ring is now a plain static badge.
- **Factual details only.** The reviewing advocate is shown with name, enrolment number and area of practice. In this prototype the enrolment number is a **sample, marked "demo only"**.
- **Footer on every page:** "Arzi is a document tool. It does not give legal advice or recommend lawyers."
- **Consent before AI** (see above), naming the services, with a one-tap way to use Arzi without AI and to change the choice later.
- **Honest privacy card:** "No login or phone number. Your notice is seen only by you and the reviewing advocate. If you choose AI, your voice is processed by our speech services to create it."
- **Erasure:** **Delete my documents** (in My documents) removes the person's notices, consultation requests, versions, consent recordings, PDFs and usage counters from the server, after a confirmation step.
- **Data minimisation:** no login, no phone number; an anonymous ID on the device. API keys stay on the server.

## Security headers

Every response is sent with [helmet](https://helmetjs.github.io/) headers: a Content Security Policy that allows only Arzi's own origin (fonts are bundled; Sarvam and Groq are called from the server, and are also listed in `connect-src`), no inline scripts except the printable notice page's one script, which carries a per-request nonce; `frame-ancestors 'none'` and `X-Frame-Options: DENY`; HSTS (one year); `X-Content-Type-Options: nosniff`; and `Referrer-Policy: strict-origin-when-cross-origin`. `upgrade-insecure-requests` is left out so `docker compose up` on plain `http://localhost` keeps working.

## How we built it

Built hands-free: we dictated the brief, the decisions and every change to Claude Code with Wispr Flow. In the app, the Wispr Flow API speech adapter is **not active**: API access is by approval only and we don't have it, so `WISPR_API_KEY` is ignored and speech uses Sarvam → Groq → browser speech.

## Production gaps

What a real launch would still need:

- **Demo accounts.** Reviewer accounts are seeded demo accounts with published passwords. A launch needs real onboarding: checking each enrolment number against the State Bar Council roll, password resets, and two-factor sign-in.
- **Documents links in host logs.** Arzi never logs the `/me/…` token itself, but the hosting provider's own edge logs may record the page address.
- **Free-tier storage.** The live link has no disk: documents, recordings and PDFs are wiped on every restart or redeploy (sample cases are re-created).
- **Print-PDF on the live link.** Render's free tier is too slow for server PDFs, so the live link uses the browser's Save as PDF page; `docker compose up` makes real Chromium PDFs.

## Built and tested vs roadmap

| Built and tested | How it was tested |
|---|---|
| Deposit notice and money-lent notice, end to end (interview → advocate → read-back → consent → PDF / share) | 200+ automated tests (`npm test`); sample cases in all 4 languages |
| Affidavit: the name affidavit only (template not yet reviewed by a notary). Data file in 4 languages, language choice, bilingual read-back, notary (demo) review, stamp-paper PDF and Word file, next-step paths, no ID numbers | `server/test/name-affidavit.test.js`, routing and interview tests in all 4 languages; whole sample run in Chrome at 375 px and 1280 px |
| Money owed (other) notice family from a data file: routing (fee refund, salary, freelance, booking refund → notice; property and family → lawyer), fixed skeleton, AI facts paragraph with legal claims dropped, college fee refund sample | `server/test/money-owed.test.js`, routing and interview tests in all 4 languages (143 tests in total) |
| Advocate desk: summary row and filters, waiting times, the citizen's own words beside the draft, dictated edits and notes (Dictate button; Wispr Flow types into the boxes) | API tests for counts and filters; `node scripts/advocate-screens.mjs` at 375 px and 1280 px; inserted text saved as a note and a new version, checked in Chrome. The Dictate button needs a real microphone, so it was not run here. |
| My documents (open, ⋯ menu, select and delete with Undo, filters), step tracker, locked PDF/Share, share menu with WhatsApp / Copy link fallback | API tests for single delete; `node scripts/ux-screens.mjs` screenshots at 375 px and 1280 px; delete-after-Undo-time and Copy link checked by hand in Chrome |
| Three lanes: notices, consultation requests, helplines | Unit and API tests; voice test scenarios |
| Sarvam path by voice (fake microphone, real Sarvam): deposit, loan and out-of-scope stories in Hindi, English and Hinglish | `npm run test:voice`: 9/9 passed on 28 Nov 2026, 55–144 s each (needs `SARVAM_API_KEY` and Chrome; spends a few credits) |
| Read-back without stalls (short chunks, pincodes read in groups, next point preloaded) | Measured in Chrome: no cut-offs, ~0.3 s gaps (browser voice), 0 ms gaps (Sarvam) |
| Groq backup, usage caps, consent, delete my documents | API tests against fake Sarvam/Groq servers |

| Not yet / roadmap | Notes |
|---|---|
| Browser-speech path by a real phone mic | Google's recognition can't run headless; tested by hand on phones |
| Telugu lines added in round 3 | In `docs/telugu-review.md` under "NEW", waiting for the Telugu speaker's check |
| Beta languages (other Sarvam languages) | Lowest priority; not built |
| More affidavits: EWS certificate affidavit (state formats and the central format), power of attorney, rent agreements | Roadmap; each would be a data file, but needs its own legal review first |
| Real notary partners, stamp-duty amounts by state, e-stamp purchase | Roadmap; the prototype only gives general guidance |
| Sarvam streaming speech-to-text | Needs a server WebSocket relay; the browser's live words are shown as a preview instead (not on Android) |
| Wispr Flow and Anthropic adapters | Not built; keys ignored (Wispr API access is by approval only) |
| Real advocate accounts, enrolment checks, sending notices | Out of scope for the prototype (one demo advocate) |

## What goes where

Arzi behaves differently depending on whether its own speech service (`indic-asr`) is running.

**Live link (Render, no `indic-asr`).** On the first visit, after the language and the walkthrough, the "Before you start" sheet names the outside services (Sarvam AI, Groq, Google speech) in two short lines and asks once: **Accept & continue** or **Type instead**. Changed any time under "Privacy & AI", which also shows the DPDP Act line.

| What | Accept & continue | Type instead |
|---|---|---|
| Your voice | Sarvam AI → Groq → Chrome's speech (Google). If Sarvam has no credits (or `SARVAM_OFF=1`), it is set aside for an hour and Groq is used alone | You type, or Chrome's on-device speech where the phone has the language. Nothing goes to an AI company |
| Arzi's voice (read-back) | Also Sarvam text-to-speech and Chrome's Google voices | Voices that run on the phone only; else the points are highlighted on screen |

**Laptop with local speech (`docker compose --profile local up`).** No question on the first visit: speech is private by default, and "Privacy & AI" is the **Better accuracy** switch (off by default).

| What | Default (Better accuracy off) | Better accuracy on |
|---|---|---|
| Your voice | Chrome's on-device speech on the phone, else Arzi's own speech server (`indic-asr`, audio in memory, not stored), else you type | Sarvam AI → Groq → Chrome's speech (Google) |
| Arzi's voice (read-back) | Voices that run on the phone only; else highlighted on screen | Also Sarvam and Google voices |

**Both:**

| What | Where |
|---|---|
| Your answers while you talk | On the phone (IndexedDB) until you tap "Send for review" on "What the advocate will see" (with consent, names may be sent to Sarvam to write them in English letters) |
| After "Send for review" | Arzi's server (SQLite): details, story, notice, summary |
| Advocate / notary | Sees the case only after claiming it from the queue; every action is in the audit trail |
| Consent recording | Arzi's server, with your document; "Delete my documents" erases it |

The chip on the interview screen always says where the voice is going right now: "Voice stays on this phone", "Processed by Arzi, not stored", "You type. Nothing leaves this phone.", or "Sent to Sarvam AI / Groq (you turned this on)".

Checked by `server/test/privacy-e2e.test.js`: a full typed interview (English and Kannada) in a real Chromium fails on any request to another host, and a fake Sarvam/Groq must get 0 calls.

## Languages

| Language | Status |
|---|---|
| Hindi, Marathi, English, Telugu, Kannada | Fully supported without keys: questions, number and date words, yes/no, summaries, PDF fonts. Telugu was checked by our Telugu-speaking teammate ([review sheet](docs/telugu-review.md)); the lines added in round 3 are marked "NEW" there and still need that check. Kannada was checked by a native speaker on 12 Dec 2026 with no corrections ([review sheet](docs/kannada-review.md)); lines added later that day (see NEW in the sheet) still need a check. It keeps the number keypad and date picker it had as a Beta language. The money-owed notice and the name affidavit have no Kannada text yet, so their questions show in English. |
| 18 more Indian languages ("Beta"): Bengali, Tamil, Malayalam, Gujarati, Punjabi, Odia, Assamese, Urdu, Nepali, Konkani, Maithili, Dogri, Bodo, Sanskrit, Santali, Manipuri, Kashmiri, Sindhi | Selectable on the first screen ("Which language would you like to continue in?") and from the header, marked with a small "Beta" tag. Screen text is machine translated **at build time** (`npm run translate:beta`, Sarvam-Translate on a developer machine) and committed as static files marked "not yet checked by a native speaker"; nothing is translated while you use Arzi. Urdu and Kashmiri are shown right-to-left. **Kannada runs the whole interview in Kannada** (questions, yes/no, read-back, a Kannada summary of the deposit notice, PDF); it was written by AI and awaits a Kannada speaker's check ([review sheet](docs/kannada-review.md)). The other 18 still ask the questions in English ("Questions are in English for now"). In Beta languages amounts are typed on a number keypad and dates picked from a calendar; names and addresses are taken as spoken. The English notice is always the template. |

**Local speech (optional):** `docker compose --profile local up` also starts `indic-asr`, our own speech-to-text on the laptop (AI4Bharat IndicConformer for the 22 Indian languages, Moonshine for English; MIT; audio kept in memory only). Models are downloaded on first use (~0.66 GB per Indian language, 0.25 GB English); at most 2 stay in memory (~2.6 GB RAM). Measured on an Intel Core Ultra 5 laptop: about 0.3 s (English) to 1 s (Indian languages) per 5-second answer. Used by the interview when the phone cannot recognise speech itself (chip "Processed by Arzi, not stored").

**Phone check page:** `/lab/ondevice` (not linked) shows which languages Chrome can recognise on the phone itself.

## Measured results

| What | Result | How |
|---|---|---|
| Data leaving the device (default mode) | 0 requests to other hosts, 0 calls to Sarvam/Groq, in English and Kannada | `server/test/privacy-e2e.test.js` (Chromium, typed interview, preview, send) |
| Arzi's own speech, end to end | English and Hindi stories understood; audio went only to `/api/speech/local` | `node scripts/local-voice-e2e.mjs` (fake microphone → indic-asr) |
| indic-asr speed | ~1 s per 5 s answer (IndicConformer int8), ~0.3 s (Moonshine English) | Intel Core Ultra 5 laptop |
| indic-asr memory | ~0.75 GB per Indian language; ~2.6 GB with 2 models loaded | `docker stats` |
| English accuracy (Moonshine base) | 2% word errors clean, 13% with noise | Synthetic voices (Sarvam TTS), so optimistic |
| Page load | Time to interactive 5.4 s → 3.0 s; 738 KB → 294 KB | Lighthouse mobile, median of 3 |
| Android 16 on-device speech | No Indian language available for Chrome's on-device recognition, so Arzi falls back to its own engine or typing | `/lab/ondevice` on a real Android 16 phone |
| Local speech self-test | English, Hindi and Kannada notices drafted end to end by voice; 0 requests to any host other than localhost (English also run fully offline) | Puppeteer with a fake microphone → `docker compose --profile local up` (robotic local TTS clips, so numbers are rough) |
| Tests | 261 automated tests, all passing (`npm test`) | Unit, API, Chromium end to end |

## Speed

- **Mic:** reacts within a few milliseconds of a tap (measured at 4 ms in Chrome). Tapping while Arzi talks stops the voice and starts listening, so nobody has to wait for a long question to end. The first tap also asks for microphone permission straight away, while Arzi is still greeting.
- **Live words with Sarvam:** while the answer is recorded for Sarvam, the browser's own recognition shows the words on screen as you speak, and Sarvam's text replaces them when it arrives. This is turned off on Android, where two users of the microphone can spoil the recording; there you see a "…" until Sarvam answers. Long stories are sent in 25-second pieces while you're still talking.
- **Page load:** screens load only when opened, there are fewer font files (two weights), responses are compressed, and built files are cached for a year (`index.html` is always rechecked). Locally this took time-to-interactive from 5.4 s to 3.0 s and page weight from 738 KB to 294 KB (Lighthouse, mobile).
- **Free hosting sleeps:** a Render free service that has slept takes 20–30 s for the first visit. Keep an uptime ping on `/api/health` every 5–10 minutes.

## Browser notes

- Voice input needs **Chrome or Edge** (desktop or Android). Other browsers show a message and the keyboard.
- Chrome's speech recognition sends audio to Google, so it **needs an internet connection**.
- The microphone works only on **https://** or **localhost**. A phone that opens the app through your laptop's LAN IP won't get mic access, so use the HTTPS live link instead.
- PDFs are made with headless Chromium inside the Docker image, using bundled Noto fonts so Hindi, Marathi and Telugu letters join correctly. Only one PDF is made at a time, and Chromium is closed after 60 s idle.

## Live demo on Render (free tier)

[`render.yaml`](render.yaml) deploys the same Docker image with HTTPS, which phones need for the microphone.

| Free-tier limit | What Arzi does |
|---|---|
| No disk: data is wiped on every restart or redeploy | Sample cases are re-created on every start |
| 0.1 CPU: a Chromium PDF takes about 55 s (memory is fine, about 230 MB) | `PDF_ENGINE=print`: **Download PDF** opens a phone-friendly page with a big **Save as PDF** button, labelled in the citizen's language. On a computer the print dialog opens by itself. Share links open the page without the print dialog. |
| Sleeps after 15 minutes idle | Pinged on `/api/health` by an uptime monitor |

## Development (without Docker)

You need Node.js 22 or newer.

```bash
npm install
npm run build        # build the React app into client/dist
npm start            # API + app on http://localhost:3000
npm test             # 261 tests: parsers, lanes, deposit + loan interviews, API, advocate, PDF, delete, Sarvam + Groq (fake servers)
npm run test:voice   # voice end to end with a fake microphone and real Sarvam (needs SARVAM_API_KEY + Chrome)
```

For live reload, run `npm run dev:server` and `npm run dev:client` in two terminals, then open http://localhost:5173.

The tests never read your `.env` and never call the real Sarvam or Groq APIs. Those tests run against fake local servers.

## Project layout

```
shared/   used by client + server: languages, all text (i18n), the 7 fields,
          parsers for amounts / dates / yes-no / intent in hi, mr, en, te
server/   Express 5 API, SQLite (better-sqlite3), drafting templates,
          Sarvam + Groq providers, usage caps, PDF (Puppeteer + Chromium), demo seed
client/   React 19 + Vite: voice layer (speech provider, ask loop, TTS),
          the interview as an async script, read-back + consent, advocate desk
scripts/  telugu-review.mjs builds the Telugu review sheet
```

Some key files:

- `client/src/conversation/interview.js`: the whole voice interview, step by step.
- `client/src/voice/ask.js`: one question → listen → handle noise, silence and fallbacks.
- `shared/src/parse/`: spoken numbers and dates in four languages.
- `server/src/drafting/`: the legal notice and the plain-language summary.
- `server/src/routes/ai.js`: the consent gate, usage caps and fallback for every paid call.
- `server/src/providers/speech.js`: the speech-to-text order Sarvam → Groq; `groq.js` has Groq's own rate limiter.

## Credits

Fonts: Noto Sans Devanagari, Noto Sans Telugu, Noto Serif Devanagari and Mukta, all under the SIL Open Font License (see `server/assets/fonts/OFL-LICENSE.txt`).
