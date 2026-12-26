# WhatDevSaid

**Translate Code into Client Confidence.**

WhatDevSaid is a full-stack web app that bridges the communication gap between developers and non-technical clients. Developers manage technical tasks on a Kanban board, and WhatDevSaid automatically translates those updates into plain-English, business-friendly progress entries on a shared client timeline.

## Background

Originally built in **May 2026** as a university project for *IT Professional Communication* at **Siam University** (Group *The Urban*). Now maintained as a personal side project / demo.

## Features

- **Role-Based Dashboards:** Separate views and themes for **Developers** (dark Kanban board) and **Clients** (light progress timeline).
- **Interactive Kanban Board:** Drag-and-drop workflow (`To Do`, `In Progress`, `Done`) built with `@dnd-kit`, plus task archiving and a Recycle Bin (restore or permanently delete).
- **AI Jargon Translation (Groq):** Automatically generates client-friendly headlines and summaries on task creation and status updates using Groq, with an automatic keyword-matching fallback if no API key is configured.
- **Client Timeline & Health Metrics:** Shows completion percentage, recent completions, in-progress count, and a decryption reveal animation when updates are completed.
- **Contextual Feedback Threads:** Two-way comments attached directly to each task/timeline update, polled every 5 seconds.
- **Multi-Project & Team Management:** Create projects and invite or remove members by email.
- **Developer Profiles:** Developers can edit their headline, bio, skills, hourly rate, availability, and links; clients can view them from the project header.

> **Demo-only / UI-only items:** The **Pricing / Upgrade modal** (no payment or tier enforcement) and the **Connect Slack** button (mock alert) are placeholders included for demo purposes.

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router 7, `@dnd-kit`, Lucide React, Vanilla CSS
- **Backend:** Node.js, Express 5, SQLite (`better-sqlite3`), JWT + `bcryptjs`
- **AI Engine:** Groq API (`qwen/qwen3.8-27b` by default, configurable via `GROQ_MODEL`)

## Getting Started

### 1. Clone and install dependencies

```bash
git clone https://github.com/lelouchlynx/WhatDevSaid.git
cd WhatDevSaid
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
GROQ_API_KEY=your_groq_api_key_here
# Optional: override the default Groq model (default: qwen/qwen3.8-27b)
# GROQ_MODEL=qwen/qwen3.8-27b
JWT_SECRET=replace_with_a_strong_random_secret
PORT=3001
```

If `GROQ_API_KEY` is omitted, the app still runs using the built-in keyword fallback translator.

### 3. Run the app

```bash
npm run dev:all
```

- **Frontend (Vite):** `http://localhost:5173` (proxies `/api` to port `3001`)
- **Backend (Express API):** `http://localhost:3001` (`http://localhost:3001/api/health`)

### Demo Accounts

The SQLite database (`server/data/whatdevsaid.db`) seeds automatically on first startup:

| Role | Email | Password |
| :--- | :--- | :--- |
| Developer | `dev@whatdevsaid.io` | `dev123` |
| Client | `client@whatdevsaid.io` | `client123` |

## Project Structure

```text
WhatDevSaid/
├── public/                 # Static assets (logo, avatar, icons)
├── server/
│   ├── data/               # SQLite database (auto-created, gitignored)
│   ├── middleware/         # JWT auth & role checks
│   ├── routes/             # auth, projects, tasks, timeline, profile
│   ├── services/           # Groq AI translator + fallback logic
│   ├── db.js               # Schema & seed data
│   └── index.js            # Express entry point
├── src/
│   ├── components/         # DevDashboard, ClientDashboard, profiles, pricing modal
│   ├── context/            # AppContext (auth, state, API client)
│   ├── Landing.jsx         # Marketing page & login/register modal
│   ├── Dashboard.jsx       # Role-based dashboard shell
│   └── main.jsx            # React entry point
├── .env.example
└── vite.config.js
```
