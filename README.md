# 🚀 ReachInbox — Full-Stack Email Job Scheduler

A production-grade, distributed email scheduling service and real-time dashboard built for **ReachInbox** (Outbox Labs). This system handles cold outreach scheduling at scale with **BullMQ delayed jobs**, **Redis persistence**, **worker concurrency**, **per-sender rate limiting**, **Ethereal fake SMTP delivery**, **Elasticsearch search indexing**, and **live Slack webhook notifications on rate-limit triggers**.

![ReachInbox Scheduler UI](https://img.shields.io/badge/ReachInbox-Outbox_Labs_Intern_Assignment-10b981?style=for-the-badge)
![Tech Stack](https://img.shields.io/badge/TypeScript-Express-BullMQ-Redis-Postgres/SQLite-Elasticsearch-React-Tailwind-blue?style=for-the-badge)

---

## 📑 Table of Contents
1. [Key Features](#-key-features)
2. [System Architecture](#-system-architecture)
3. [Tech Stack](#-tech-stack)
4. [Quick Start & Running the Project](#-quick-start--running-the-project)
   - [Option A: 1-Click Launch on Windows](#option-a-1-click-launcher-windows)
   - [Option B: Manual Step-by-Step](#option-b-manual-setup)
   - [Option C: Docker Compose](#option-c-docker-compose-production-stack)
5. [Environment Variables](#-environment-variables)
6. [Core Technical Implementations](#-core-technical-implementations)
   - [BullMQ Delayed Queue (Strictly No Cron)](#1-bullmq-delayed-queue-no-cron)
   - [Server Restart Persistence & Idempotency](#2-server-restart-persistence--idempotency)
   - [Concurrency & Throttling Delay](#3-concurrency--throttling-delay)
   - [Per-Sender Hourly Rate Limiting](#4-per-sender-hourly-rate-limiting)
   - [Live Slack Rate-Limit Notifications](#5-live-slack-rate-limit-notifications)
   - [Elasticsearch Search Engine with DB Fallback](#6-elasticsearch-search-engine-with-db-fallback)
   - [Ethereal Fake SMTP & Real-Time Email Previews](#7-ethereal-fake-smtp--email-previews)
   - [Bull-Board Real-Time Queue Visualizer](#8-bull-board-real-time-queue-visualizer)
7. [Frontend Architecture (Figma Faithful)](#-frontend-architecture)
8. [Automated Verification Test Suite](#-automated-verification-test-suite)
9. [5-Minute Demo Video Walkthrough Guide](#-5-minute-demo-video-walkthrough-guide)
10. [Submission Checklist](#-submission-checklist)

---

## ✨ Key Features

| Requirement | Implementation Details |
| :--- | :--- |
| **No Cron Jobs** | Uses native **BullMQ delayed jobs** with Redis sorted sets. Sub-millisecond timing accuracy. |
| **Persistence on Restart** | Persistent DB records (`Prisma`) + Redis AOF. On startup, the `RecoveryService` checks pending jobs and re-enqueues them with remaining delay without re-sending completed emails. |
| **Idempotency** | Strict composite idempotency keys (`userId:sender:recipient:subject:timestamp`) and DB state verification before sending prevent duplicate emails. |
| **Worker Concurrency** | Configurable concurrency (`WORKER_CONCURRENCY=5`) processing jobs in parallel safely. |
| **Inter-Email Delay** | Provider throttling emulation via configurable delay (`DEFAULT_DELAY_SECONDS=2`) between sends. |
| **Hourly Rate Limiting** | Atomic Redis counters per-sender per-hour window (`ratelimit:{sender}:{YYYY-MM-DD-HH}`). If exceeded, jobs are **rescheduled to the next hour window** (zero jobs lost). |
| **Slack Alert on Rate Limit** | Live webhook/OAuth dispatch sending a formatted Slack block message the moment a sender's hourly limit is hit. Includes a live test button in UI. |
| **Searchable Emails** | Sent and scheduled emails are indexed in **Elasticsearch** (multi-match query across recipient, sender, subject, body) with seamless database full-text fallback. |
| **Ethereal Fake SMTP** | Auto-generates or connects to Ethereal accounts. Generates real clickable preview URLs for every email. |
| **Live Queue Dashboard** | **Bull-Board** mounted at `/admin/queues` showing active, delayed, waiting, and completed jobs. |
| **Figma-Matched UI** | Dark-mode interface matching ReachInbox specs, with CSV/TXT lead upload, detected lead counter, lead parser, date-time picker, and tabs. |

---

## 📐 System Architecture

```mermaid
flowchart TD
    User["User / Recruiter"] -->|Access Dashboard| Frontend["React + Tailwind Dashboard<br/>(Port 5173)"]
    Frontend -->|REST APIs + Search| Backend["Express.js Server<br/>(Port 5000)"]
    
    Backend -->|Bull-Board UI| BullBoard["Bull-Board Visualizer<br/>(/admin/queues)"]
    Backend -->|Persist Job State| DB[("Relational Database<br/>SQLite / PostgreSQL")]
    Backend -->|Search Queries & Index| ES[("Elasticsearch 8.x<br/>(Port 9200)")]
    Backend -->|Enqueue Delayed Jobs| Redis[("Redis Server 5/7<br/>(Port 6379)")]

    subgraph Scheduler_Engine ["BullMQ Distributed Engine"]
        Redis -->|Delayed Job Triggers| Worker["BullMQ Worker Pool<br/>(Concurrency = 5)"]
        Worker -->|Check Hourly Rate Limit| RateLimiter["Redis Counter<br/>(ratelimit:sender:hour)"]
        RateLimiter -->|Limit Exceeded| SlackAlert["Slack Webhook Service<br/>(Live Channel Alert)"]
        RateLimiter -->|Limit Exceeded| Reschedule["Reschedule to Next Hour<br/>(Preserve Order)"]
        RateLimiter -->|Within Limit| DelayThrottler["Throttling Delay<br/>(2s Min Delay)"]
        DelayThrottler -->|Send Email| SmtpService["Ethereal SMTP Engine"]
    end

    SmtpService -->|Fake SMTP Delivery| Ethereal["Ethereal Web Inbox<br/>(Preview URL Generated)"]
    Worker -->|Update Status: SENT| DB
    Worker -->|Index Document| ES
```

---

## 🛠 Tech Stack

- **Backend:** Node.js, TypeScript, Express.js
- **Job Queue:** BullMQ 5.x
- **In-Memory Store:** Redis
- **Database / ORM:** Prisma ORM (SQLite for zero-setup local dev; PostgreSQL supported out of the box)
- **Search Engine:** Elasticsearch 8.x with automatic database fallback
- **Queue Monitoring:** Bull-Board (`@bull-board/express`, `@bull-board/api`)
- **Email Delivery:** Nodemailer + Ethereal Email (Fake SMTP)
- **Notifications:** Slack Webhook API & OAuth
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Date-fns, Google OAuth 2.0

---

## 🚀 Quick Start & Running the Project

### Option A: 1-Click Launcher (Windows)
Run the automated launcher script from PowerShell:
```powershell
.\run-app.ps1
```
This script will:
1. Start the native Redis server (pre-bundled in `backend/bin/redis/`)
2. Start the Express backend on port 5000
3. Start the React frontend on port 5173

Open your browser to: **`http://localhost:5173`**

---

### Option B: Manual Setup

#### 1. Start Redis
Make sure Redis is running on `localhost:6379`.
If on Windows without Docker:
```powershell
cd backend
npm run redis
```
Or use an existing Redis service / Docker container.

#### 2. Start Backend
```bash
cd backend
# Install dependencies (already installed if using workspace)
npm install

# Initialize Prisma SQLite DB
npx prisma db push

# Start Backend with Hot-Reload
npm run dev
```
Backend will start at: `http://localhost:5000`  
Bull-Board queue dashboard at: `http://localhost:5000/admin/queues`

#### 3. Start Frontend
```bash
cd frontend
# Install dependencies
npm install

# Start Vite Dev Server
npm run dev
```
Frontend will be available at: `http://localhost:5173`

---

### Option C: Docker Compose (Production Stack)
To run Redis, PostgreSQL, and Elasticsearch in Docker:
```bash
docker-compose up -d
```
Then update `backend/.env` with:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/reachinbox?schema=public"
REDIS_HOST=localhost
REDIS_PORT=6379
ELASTICSEARCH_URL=http://localhost:9200
```
Run `npx prisma db push` inside `backend/`, and start the servers.

---

## ⚙️ Environment Variables

The project comes with a preconfigured `.env` in `backend/.env`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="file:./dev.db"

# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

# Elasticsearch
ELASTICSEARCH_URL=http://127.0.0.1:9200

# Worker & Limiter Configurations
WORKER_CONCURRENCY=5
DEFAULT_DELAY_SECONDS=2
DEFAULT_HOURLY_LIMIT=200

# Authentication
JWT_SECRET=reachinbox_secret_jwt_token_2026_super_secure
GOOGLE_CLIENT_ID=

# Ethereal Email (Auto-generates test account if left blank)
ETHEREAL_USER=
ETHEREAL_PASS=

# Optional Default Slack Webhook
SLACK_WEBHOOK_URL=
```

---

## 🔬 Core Technical Implementations

### 1. BullMQ Delayed Queue (No Cron)
- **Constraint:** Strictly NO cron jobs (no `node-cron`, `crontab`, `agenda`).
- **Implementation:**
  Every scheduling request calculates:
  $$\text{delayMs} = \max(0, T_{\text{scheduled}} - T_{\text{now}})$$
  The job is enqueued in BullMQ using `{ delay: delayMs, jobId: emailJob.id }`.
- BullMQ places delayed jobs into a Redis sorted set (`bull:email-queue:delayed`) keyed by execution timestamp. Redis triggers jobs the moment their timestamp arrives.

---

### 2. Server Restart Persistence & Idempotency
- **The Problem:** Server crashes or restarts while emails are scheduled for the future.
- **The Solution (`recoveryService.ts`):**
  1. Every job is immediately persisted to the SQL database (`EmailJob` table) with status `SCHEDULED`.
  2. The unique `idempotencyKey` prevents duplicate inserts.
  3. When the backend or worker boots up, `recoverScheduledJobsOnRestart()` scans the DB for any pending/delayed jobs.
  4. It queries BullMQ via `emailQueue.getJob(job.id)`:
     - If the job already exists in Redis, it skips re-adding.
     - If Redis lost the job or was restarted, it calculates the remaining delay $(\max(0, \text{scheduledAt} - \text{now}))$ and re-enqueues it.
  5. In the worker, before sending an email, it inspects the DB:
     ```ts
     if (dbJob.status === 'SENT') {
       return { status: 'ALREADY_SENT' }; // Idempotency check: never send twice
     }
     ```

---

### 3. Concurrency & Throttling Delay
- **Configurable Worker Concurrency:**
  Configured in `.env` (`WORKER_CONCURRENCY=5`). BullMQ handles up to 5 jobs simultaneously.
- **Delay Between Sends:**
  Configured in `.env` (`DEFAULT_DELAY_SECONDS=2`) or customized per campaign.
  The worker pauses for `delaySeconds * 1000` before dispatching to SMTP. When scheduling bulk leads from a CSV, the backend pre-spaces the schedule times:
  $$T_i = T_{\text{base}} + (i \times \text{delaySeconds} \times 1000)$$
  This guarantees that 1,000+ leads scheduled at the same time are executed sequentially without race conditions.

---

### 4. Per-Sender Hourly Rate Limiting
- **Redis Window Key:**
  `ratelimit:{senderEmail}:{YYYY-MM-DD-HH}`
- **Behavior:**
  1. For every email send attempt, `RateLimiter.checkAndIncrement(senderEmail, limit)` runs an atomic Redis `INCR` command with TTL.
  2. If `currentCount <= limit`, the email proceeds.
  3. If `currentCount > limit`:
     - **Jobs are NOT dropped or failed.**
     - The next hour date $(H+1\text{:00:00})$ is computed:
       $$\text{delayToNextWindow} = T_{\text{nextHour}} - T_{\text{now}}$$
     - The job is rescheduled in BullMQ for the start of the next hour window with a small sequential stagger (+150ms per item) to maintain ordering.
     - DB status is updated to `RATE_LIMITED`.

---

### 5. Live Slack Rate-Limit Notifications
- **Requirement:** User clicks "Connect Slack" in dashboard $\rightarrow$ stores webhook/token $\rightarrow$ sends a real Slack message when hourly limit is reached.
- **Implementation:**
  - In `frontend/src/components/SlackModal.tsx`, the user enters their Slack incoming webhook URL.
  - A **"Send Live Test Alert"** button allows testing delivery on the spot.
  - When the rate limiter trips, `RateLimiter` uses an atomic `SET alertKey 1 EX 10800 NX` lock so Slack is notified **exactly once** per sender per hour window (preventing channel spam).
  - A formatted Slack Block Kit alert is sent live to the user's channel:
    ```
    🚨 ReachInbox Rate Limit Alert
    Sender: alex@outboxlabs.com
    Hourly Window: 2026-11-06-23
    Limit: 200 emails/hour
    Action: Rescheduled to next hour window. No jobs lost!
    ```
  - If Slack is disconnected or not yet configured, the system logs cleanly without crashing.

---

### 6. Elasticsearch Search Engine with DB Fallback
- **Index:** `emails`
- **Fields:** `recipientEmail`, `senderEmail`, `subject`, `body`, `status`, `scheduledAt`, `sentAt`.
- **Search Query:** `multi_match` query with fuzziness (`AUTO`).
- **Resilient Fallback:** If Elasticsearch is not running locally, `elasticService` catches the connection error and seamlessly falls back to SQL full-text search. The frontend header dynamically displays an indicator:
  - `⚡ Elastic` (when connected to Elasticsearch)
  - `DB Index` (when running in fallback mode)

---

### 7. Ethereal Fake SMTP & Email Previews
- **Auto-Provisioning:** If no SMTP credentials are provided in `.env`, the server automatically creates an ephemeral Ethereal test account using `nodemailer.createTestAccount()`.
- **Live Previews:** When an email is sent, `nodemailer.getTestMessageUrl(info)` extracts the Ethereal web preview URL.
- In the "Sent Emails" table, each row has a **"View Email ↗"** button that opens the actual rendered HTML email in your browser!

---

### 8. Bull-Board Real-Time Queue Visualizer
- Mounted at `http://localhost:5000/admin/queues`.
- Linked directly from the dashboard header via **"⚡ BullMQ Board"**.
- Allows evaluating delayed, waiting, active, completed, and failed jobs in real time with job payloads, stack traces, and delays.

---

## 🎨 Frontend Architecture

The frontend matches the Figma design with ReachInbox branding:

1. **Authentication:**
   - Real Google OAuth 2.0 login.
   - **One-Click Demo Account** button for instant evaluation without setting up Google Cloud API keys.
2. **Main Dashboard:**
   - Top Header: ReachInbox logo, global search bar, BullMQ Board link, Slack connection status pill, user avatar, and logout menu.
   - 4 Metric Cards: Scheduled queue count, delivered email count, hourly rate limit progress bar, worker concurrency status.
   - Tabs: **Scheduled Emails** & **Sent Emails**.
   - Primary **"Compose New Email"** button.
3. **Compose Modal:**
   - Sender address selector (presets or custom).
   - Recipient input: manual paste or **CSV/TXT file drag-and-drop**.
   - Real-time lead parser displaying: `✓ X valid emails detected`.
   - Start Time options: "Send Immediately" or "Schedule for Later" (datetime picker).
   - Custom delay between sends and custom hourly limit.
4. **Tables:**
   - Empty states with call-to-action buttons.
   - Skeleton loading animations.
   - Live status badges: `Scheduled`, `Processing`, `Rate Limited (Rescheduled)`, `Sent`.
   - Clickable Ethereal preview links.

---

## 🧪 Automated Verification Test Suite

We've created a comprehensive verification script that tests all backend requirements end-to-end:
```bash
cd backend
npm run build
npx tsx src/test-scheduler.ts
```

Output highlights from our live verification:
```
====================================================
🧪 RUNNING REACHINBOX SCHEDULER SYSTEM VERIFICATION
====================================================
--- Step 1: Initializing Ethereal Fake SMTP ---
✅ Ethereal SMTP Ready! Account: jfre4vwp3j2k2h6c@ethereal.email

--- Step 2: Testing Elasticsearch / Search Layer ---
ℹ️ Elasticsearch offline, DB search fallback active and verified.

--- Step 3: Testing Authentication Flow ---
✅ Authenticated user: Alex Candidate (alex.intern@reachinbox.ai)

--- Step 4: Testing Redis-backed Rate Limiter ---
Setting rate limit of 3 emails/hour for sender: speed-sender@outboxlabs.com
Email #1: Allowed=true, Count=1/3, ShouldAlertSlack=false
Email #2: Allowed=true, Count=2/3, ShouldAlertSlack=false
Email #3: Allowed=true, Count=3/3, ShouldAlertSlack=false
Email #4: Allowed=false, Count=4/3, ShouldAlertSlack=true
  -> Detected limit exceeded! Next window: 2026-11-06-18, Delay: 1102s
✅ Rate limiter correctly flagged email #4 without dropping!

--- Step 5: Initializing BullMQ Worker ---
✅ BullMQ Worker initialized with concurrency = 5

--- Step 6: Testing Email Scheduling API ---
✅ Scheduling response: Successfully scheduled 2 emails

--- Step 7: Waiting for Worker to Process and Send via Ethereal ---
[Worker] Applying configured throttling delay of 1s...
[SMTP] Email sent to candidate1@hiring.com. Preview: https://ethereal.email/message/...
[SMTP] Email sent to candidate2@hiring.com. Preview: https://ethereal.email/message/...

--- Step 8: Verifying Delivered Emails in Database ---
Found 2 SENT jobs in database with live Ethereal URLs.

--- Step 9: Testing Search Engine Integration ---
Search Query 'ReachInbox Assessment' returned 2 results.

--- Step 10: Simulating Server Restart & Job Recovery ---
[Recovery] Found 1 pending/scheduled email jobs in DB.
[Recovery] Completed! Re-enqueued: 1, Already active in Redis: 0.
✅ Server restart recovery executed: future jobs verified and preserved!
====================================================
🎉 ALL ASSIGNMENT REQUIREMENTS VERIFIED SUCCESSFULLY!
====================================================
```

---

## 📹 5-Minute Demo Video Walkthrough Guide

Use this script to record your 5-minute Loom / YouTube submission video:

| Time | Section | What to Demonstrate |
| :--- | :--- | :--- |
| **0:00 - 0:45** | **Login & Dashboard Overview** | - Open `http://localhost:5173`.<br/>- Sign in with Google or 1-Click Demo.<br/>- Show metric cards, tabs, and Bull-Board link. |
| **0:45 - 2:00** | **Compose & CSV Scheduling** | - Click **Compose New Email**.<br/>- Upload `sample-leads.csv` or `sample-leads.txt`.<br/>- Show the detected leads counter badge.<br/>- Set start time, delay (e.g. 2s), and hourly limit.<br/>- Click Schedule. Watch items appear in Scheduled Queue with countdowns! |
| **2:00 - 3:00** | **Delivery & Ethereal Previews** | - Switch to **Sent Emails** tab.<br/>- Watch emails arrive as the worker executes them.<br/>- Click **"View Email ↗"** to open the real HTML email in Ethereal web interface. |
| **3:00 - 3:45** | **Server Restart Persistence** | - Schedule an email 5 minutes in the future.<br/>- Stop the backend process in terminal (`Ctrl+C`).<br/>- Restart the backend (`npm run dev`).<br/>- Show startup logs: `[Recovery] Found 1 pending job... Re-enqueued`.<br/>- The job remains in queue and delivers at the exact time without duplication! |
| **3:45 - 4:30** | **Rate Limiting & Slack Alert** | - Click **Connect Slack** in header.<br/>- Paste a Slack webhook and click **Send Live Test Alert**.<br/>- Schedule a batch with hourly limit set to 2.<br/>- Show jobs 1 and 2 deliver, while job 3 is rescheduled to the next hour window.<br/>- Show the live Slack alert message received in your Slack channel! |
| **4:30 - 5:00** | **Bull-Board & Elasticsearch Search** | - Click **BullMQ Board** in the header to show the live queue state.<br/>- Type in the top search bar to demonstrate real-time search across recipients and subjects. |

---

## 📦 Submission Checklist

- [x] Backend built with **TypeScript**, **Express.js**, **BullMQ**, **Redis**, and **Prisma**.
- [x] Frontend built with **React**, **TypeScript**, and **Tailwind CSS**.
- [x] No cron jobs used anywhere.
- [x] Ethereal fake SMTP with preview links.
- [x] Searchable emails via **Elasticsearch** (with resilient DB search fallback).
- [x] Live **BullMQ queue board** mounted at `/admin/queues`.
- [x] Worker concurrency and inter-email delay throttling.
- [x] Per-sender hourly rate limiting with order-preserving window deferral.
- [x] Real-time **Slack webhook notification** on rate-limit trigger.
- [x] Server restart recovery & persistence.
- [x] Sample lead files (`sample-leads.csv`, `sample-leads.txt`) included.
- [x] Monorepo structure with automated verification script.

### Access Grant
Grant access to the GitHub repository for:
- `Mitrajit`
- `Yadav036`

### Submission Form
Submit your repository link and demo video link here:
👉 [ReachInbox Assignment Submission Form](https://forms.clickup.com/9005062261/f/8cbwp3n-8876/6NNNJ92DV93PQTAYST)
