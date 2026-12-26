<div align="center">
  <img src="public/logofinal.png" alt="WhatDevSaid Logo" height="84" />

  <h1>WhatDevSaid</h1>

  <p><strong>Translate Code into Client Confidence.</strong></p>

  <p>
    A simple project tracker with AI-translated updates that turns technical developer tasks<br />
    into plain-English progress reports for non-technical clients.
  </p>

  <p>
    <a href="https://lelouchlynx.github.io/WhatDevSaid/"><img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-10b981?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live Demo" /></a>
    <img src="https://img.shields.io/badge/React-19-20232a?style=for-the-badge&logo=react&logoColor=61dafb" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-1e1e2e?style=for-the-badge&logo=vite&logoColor=646cff" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Express-5-111827?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/SQLite-better--sqlite3-0f172a?style=for-the-badge&logo=sqlite&logoColor=38bdf8" alt="SQLite" />
    <img src="https://img.shields.io/badge/AI-Groq_API-f55036?style=for-the-badge" alt="Groq AI" />
    <img src="https://img.shields.io/badge/License-MIT-3b82f6?style=for-the-badge" alt="MIT License" />
  </p>

  <p>
    <a href="https://lelouchlynx.github.io/WhatDevSaid/"><strong>Try Live Demo</strong></a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#features">Features</a> ·
    <a href="#architecture">Architecture</a> ·
    <a href="#running-locally">Local Setup</a>
  </p>
</div>

<br />

<p align="center">
  <img src="docs/screenshots/landing-dev.png" alt="WhatDevSaid landing page showing live developer-to-client translation card" width="100%" />
</p>

---

## Why WhatDevSaid?

Developers speak in commits, middleware, and auth flows. Clients care whether the product is faster, safer, and on track. **WhatDevSaid** sits in the middle: developers keep working on a normal Kanban board, while clients see a calm, jargon-free timeline with contextual feedback threads attached to every milestone.

| Developer Input | Client Sees |
| :--- | :--- |
| `Refactor AuthController to use JWT stateless auth payload` | **Login Security Update** — Upgraded security and user login reliability so signing in stays fast and safe. |
| `Implement Redis caching for user sessions` | **Speed Optimization** — Optimized how the platform handles data behind the scenes so pages load noticeably faster. |
| `Setup CI/CD pipeline in GitHub Actions config` | **Automated Deployment Setup** — Configured automatic publishing so new updates reach your users faster. |

---

## Background

Originally built in **May 2026** as a university project for *IT Professional Communication* at **Siam University** (Group *The Urban*). Now maintained as a personal side project / demo.

---

## Screenshots

<table>
  <tr>
    <th width="50%">Developer Entry View</th>
    <th width="50%">Client Entry View</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/landing-dev.png" alt="Landing page developer perspective" width="100%" /></td>
    <td><img src="docs/screenshots/landing-client.png" alt="Landing page client perspective" width="100%" /></td>
  </tr>
  <tr>
    <th>Developer Kanban Board (Dark Theme)</th>
    <th>Client Progress Timeline (Light Theme)</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dev-kanban.jpg" alt="Developer Kanban board with To Do, In Progress, and Done columns" width="100%" /></td>
    <td><img src="docs/screenshots/client-timeline.png" alt="Client progress timeline with project health metrics" width="100%" /></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/feedback-thread.png" alt="Contextual client-developer feedback thread on a completed task" width="680" /><br />
  <sub>Contextual two-way feedback threads stay anchored directly to each translated update.</sub>
</p>

---

## Try the Live Demo

**No cloning, no server, no API key needed:** open **[lelouchlynx.github.io/WhatDevSaid](https://lelouchlynx.github.io/WhatDevSaid/)**, click **Get Started** or **See Demo**, and sign in with one click using either demo account. Use the **Client View / Dev View** button in the header to switch perspectives on the same live data, or click the reset icon anytime to restore the starter board.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Developer** | `dev@whatdevsaid.io` | `dev123` |
| **Client** | `client@whatdevsaid.io` | `client123` |

> **Demo-only placeholders:** The **Pricing / Upgrade** modal (no payment or tier enforcement) and the **Connect Slack** button (mock alert) are UI-only placeholders included for the demo.

---

## Features

- **Dual Role Dashboards & Themes** — Dark obsidian Kanban workspace for developers and a crisp light progress timeline for clients, switched automatically by account role.
- **Drag-and-Drop Kanban** — Move tasks across `To Do`, `In Progress`, and `Done` with `@dnd-kit`, plus quick-add templates, archiving, and a Recycle Bin (restore or permanently delete).
- **Automatic Jargon Translation** — Creating or moving a task automatically generates a plain-English headline and summary. Uses **Groq** live in full-stack mode (with keyword fallback) and a client-side translator on GitHub Pages.
- **Decryption Reveal Animation** — Completed timeline items visually transform from raw developer input into readable business language.
- **Project Health Metrics** — Live completion percentage, recent completions, and in-progress task counts on the client dashboard.
- **Contextual Feedback Threads** — Clients and developers comment directly on each timeline update instead of losing context in chat streams.
- **Multi-Project & Team Management** — Create projects and invite or remove members by email.
- **Developer Profiles** — Editable headline, bio, skills, hourly rate, availability badge, and links viewable by clients from the project header.

---

## Architecture

The same React frontend runs in **two modes** via `VITE_DEMO_MODE`:

```mermaid
flowchart LR
  UI["React 19 + Vite 8 Frontend"] --> Ctx["AppContext API Layer"]

  subgraph Demo["GitHub Pages Demo Mode (VITE_DEMO_MODE=true)"]
    Ctx --> DemoAPI["In-Browser Demo API"]
    DemoAPI --> LS[("localStorage")]
    DemoAPI --> RuleTr["Client-Side Translator"]
  end

  subgraph Full["Local Full-Stack Mode (npm run dev:all)"]
    Ctx -->|"REST /api (JWT)"| Express["Express 5 Server"]
    Express --> SQLite[("SQLite (better-sqlite3)")]
    Express --> Groq["Groq AI API (fallback ready)"]
  end
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router 7 (`HashRouter`), `@dnd-kit`, Lucide React, Vanilla CSS |
| **Backend** *(local mode)* | Node.js, Express 5, SQLite (`better-sqlite3`), JWT, `bcryptjs` |
| **AI** *(local mode)* | Groq API (`qwen/qwen3.8-27b` default, configurable via `GROQ_MODEL`) |
| **Deployment** | GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`) |

---

## Running Locally

Optional — only needed if you want to run the Express + SQLite backend and live Groq AI translation locally.

```bash
git clone https://github.com/lelouchlynx/WhatDevSaid.git
cd WhatDevSaid
npm install
cp .env.example .env
```

Update `.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
# Optional: override the default Groq model (default: qwen/qwen3.8-27b)
# GROQ_MODEL=qwen/qwen3.8-27b
JWT_SECRET=replace_with_a_strong_random_secret
PORT=3001
```

Start both servers:

```bash
npm run dev:all
```

- **Frontend:** `http://localhost:5173` (proxies `/api` to port `3001`)
- **Backend API:** `http://localhost:3001` (`http://localhost:3001/api/health`)

If `GROQ_API_KEY` is omitted, the backend still runs using its built-in keyword fallback translator.

---

## Project Structure

```text
WhatDevSaid/
├── .github/workflows/      # GitHub Pages build & deploy workflow
├── docs/screenshots/       # README product screenshots
├── public/                 # Static assets (logo, avatar)
├── server/
│   ├── data/               # SQLite database (auto-created, gitignored)
│   ├── middleware/         # JWT auth & role guards
│   ├── routes/             # auth, projects, tasks, timeline, profile
│   ├── services/           # Groq AI translator + keyword fallback
│   ├── db.js               # Schema & demo seed data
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

## License

[MIT](LICENSE) © 2026 lelouchlynx

<div align="center">
  <sub>Built with React, Vite, Express, SQLite, and Groq · <a href="https://lelouchlynx.github.io/WhatDevSaid/">Live Demo</a></sub>
</div>
