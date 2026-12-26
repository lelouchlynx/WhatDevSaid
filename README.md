# WhatDevSaid

**Translate Code into Client Confidence.**

**[Try the Live Demo](https://lelouchlynx.github.io/WhatDevSaid/)** — runs directly in your browser (no cloning or API keys needed). Click **Get Started** or **See Demo**, pick **Developer** or **Client**, and use the **Client View / Dev View** toggle in the header to test both sides.

WhatDevSaid is a full-stack web app that bridges the communication gap between developers and non-technical clients. Developers manage technical tasks on a Kanban board, and WhatDevSaid automatically translates those updates into plain-English, business-friendly progress entries on a shared client timeline.

## Background

Originally built in **May 2026** as a university project for *IT Professional Communication* at **Siam University** (Group *The Urban*). Now maintained as a personal portfolio side project.

## Demo Mode vs. Full-Stack Mode

- **GitHub Pages Demo (live link above):** Built with `VITE_DEMO_MODE=true`. Uses an in-browser API (`src/demo/demoApi.js`) backed by `localStorage` and a client-side jargon translator (`src/demo/demoTranslator.js`) so visitors can drag tasks, see updates translate, switch between Developer and Client views, reply in threads, manage projects/profiles, and reset demo data anytime. No backend or API key is exposed.
- **Local Full-Stack Mode:** Running `npm run dev:all` connects the React frontend to the Express 5 + SQLite backend (`server/`) and translates tasks live using the Groq API.

> **Demo-only / UI-only items:** The **Pricing / Upgrade modal** (no payment or tier enforcement) and the **Connect Slack** button (mock alert) are placeholders included for demo purposes.

## Features

- **Role-Based Dashboards:** Separate views and themes for **Developers** (dark Kanban board) and **Clients** (light progress timeline).
- **Interactive Kanban Board:** Drag-and-drop workflow (`To Do`, `In Progress`, `Done`) built with `@dnd-kit`, plus task archiving and a Recycle Bin (restore or permanently delete).
- **AI Jargon Translation:** Translates technical tasks into client-friendly headlines and summaries via **Groq** in full-stack mode (with automatic keyword fallback), or via the built-in rule-based translator on GitHub Pages.
- **Client Timeline & Health Metrics:** Shows completion percentage, recent completions, in-progress count, and a decryption reveal animation when updates are completed.
- **Contextual Feedback Threads:** Two-way comments attached directly to each task/timeline update.
- **Multi-Project & Team Management:** Create projects and invite or remove members by email.
- **Developer Profiles:** Developers can edit their headline, bio, skills, hourly rate, availability, and links; clients can view them from the project header.

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router 7 (`HashRouter`), `@dnd-kit`, Lucide React, Vanilla CSS
- **Backend (local mode):** Node.js, Express 5, SQLite (`better-sqlite3`), JWT + `bcryptjs`
- **AI Engine (local mode):** Groq API (`qwen/qwen3.8-27b` by default, configurable via `GROQ_MODEL`)
- **Hosting:** GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`)

## Demo Accounts

Works identically in both the live browser demo and local full-stack mode:

| Role | Email | Password |
| :--- | :--- | :--- |
| Developer | `dev@whatdevsaid.io` | `dev123` |
| Client | `client@whatdevsaid.io` | `client123` |

## Running Locally (Optional Full-Stack Mode)

```bash
git clone https://github.com/lelouchlynx/WhatDevSaid.git
cd WhatDevSaid
npm install
cp .env.example .env
```

Edit `.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
# Optional: override the default Groq model (default: qwen/qwen3.8-27b)
# GROQ_MODEL=qwen/qwen3.8-27b
JWT_SECRET=replace_with_a_strong_random_secret
PORT=3001
```

Then start both servers:

```bash
npm run dev:all
```

- **Frontend (Vite):** `http://localhost:5173` (proxies `/api` to port `3001`)
- **Backend (Express API):** `http://localhost:3001` (`http://localhost:3001/api/health`)

If `GROQ_API_KEY` is omitted, the backend still runs using its built-in keyword fallback translator.

## Project Structure

```text
WhatDevSaid/
├── .github/workflows/      # GitHub Pages build & deploy workflow
├── public/                 # Static assets (logo, avatar)
├── server/
│   ├── data/               # SQLite database (auto-created, gitignored)
│   ├── middleware/         # JWT auth & role checks
│   ├── routes/             # auth, projects, tasks, timeline, profile
│   ├── services/           # Groq AI translator + fallback logic
│   ├── db.js               # Schema & seed data
│   └── index.js            # Express entry point
├── src/
│   ├── components/         # DevDashboard, ClientDashboard, profiles, pricing modal
│   ├── context/            # AppContext (auth, state, API / demo switch)
│   ├── demo/               # In-browser localStorage API & demo translator
│   ├── utils/              # Base-path-safe asset URL helper
│   ├── Landing.jsx         # Marketing page & login/register modal
│   ├── Dashboard.jsx       # Role-based dashboard shell
│   └── main.jsx            # React entry point
├── .env.example
└── vite.config.js
```
