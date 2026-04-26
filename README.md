# 🧠 Neo Catalog

> **An AI-powered Data Intelligence Assistant** built on top of [OpenMetadata](https://open-metadata.org), powered by **Gemini 2.0 Flash** with multi-model fallback, multi-turn conversations, and real-time catalog tool-calling.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Cloud%20Run-4285F4?style=for-the-badge&logo=googlecloud&logoColor=white)](https://neo-assistant-603698625720.us-central1.run.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Gemini](https://img.shields.io/badge/Gemini-2.0%20Flash-blue?style=for-the-badge&logo=google)](https://ai.google.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔍 **Catalog Search** | Natural language search across tables, dashboards, and pipelines |
| 🗂️ **Schema Inspection** | View detailed column metadata, data types, and tags |
| 📊 **Data Profiling** | Row counts, storage size, and freshness timestamps |
| 🧬 **Lineage Graph** | Trace upstream and downstream data dependencies |
| ✅ **DQ Checks** | Inspect data quality test results per table |
| 📖 **Business Glossary** | Bridge technical assets to business definitions |
| 👥 **People Search** | Find table owners and responsible teams |
| 📝 **Notion Logging** | Log governance issues directly to Notion databases |
| 🔗 **Direct Catalog Links** | Every response includes a clickable link to the OpenMetadata UI |
| 🔁 **Multi-Model Fallback** | Auto-switches to Gemini 1.5 Flash on quota limits |

---

## 🏗️ Architecture

```
User Query
    │
    ▼
┌─────────────────┐
│  Next.js App     │  (App Router, TypeScript, Tailwind 4)
│  app/page.tsx    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────┐
│  /api/chat       │────▶│  lib/router.ts   │  Task Detection
│  (POST)          │     └──────────────────┘
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌──────────────────────┐
│  Gemini 2.0      │────▶│  lib/tools.ts         │  Tool Executor
│  Function Call   │     │  - search_assets      │
│  Loop (max 5)    │     │  - get_table_schema   │
└────────┬────────┘     │  - get_lineage        │
         │              │  - list_dq_checks     │
         │              │  - get_table_profile  │
         │              │  - search_people      │
         │              │  - search_glossary    │
         │              │  - get_sample_data    │
         │              └──────────┬───────────┘
         │                         │
         │              ┌──────────▼───────────┐
         │              │  lib/om-client.ts     │  OpenMetadata API
         │              │  (REST API Client)    │
         │              └──────────────────────┘
         │
         ▼
┌─────────────────┐
│  lib/notion-     │  Optional: Log issues to Notion
│  logger.ts       │
└─────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 20
- A [Gemini API Key](https://ai.google.dev/)
- An [OpenMetadata](https://sandbox.open-metadata.org) instance (or use the public sandbox)
- *(Optional)* A [Notion](https://notion.so) integration token

### 1. Clone & Install

```bash
git clone https://github.com/vrushabhzade/Neo-catalog.git
cd Neo-catalog
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Required
GEMINI_API_KEY=your_gemini_api_key_here
OM_HOST=https://sandbox.open-metadata.org
OM_TOKEN=your_openmetadata_jwt_token

# Optional — Notion Logging
NOTION_API_KEY=secret_your_notion_key
NOTION_QUERY_LOG_DB_ID=your_notion_db_id
NOTION_DQ_ISSUES_DB_ID=your_notion_db_id
```

> 💡 **How to get an OM Token**: Log in to your OpenMetadata instance → Profile → Access Token.

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 📦 Deployment (Google Cloud Run)

This project ships with a production-ready, multi-stage `Dockerfile` using **Node.js 20 Alpine**.

### One-Command Deploy

```bash
gcloud run deploy neo-assistant \
  --source . \
  --project YOUR_GCP_PROJECT_ID \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_API_KEY=...,OM_HOST=...,OM_TOKEN=..."
```

The `next.config.ts` is pre-configured with `output: 'standalone'` for optimal container size.

---

## 🗂️ Project Structure

```
Neo-catalog/
├── app/
│   ├── api/chat/route.ts      # Core AI API route (Gemini + tool loop)
│   ├── globals.css            # Tailwind 4 design tokens, glassmorphism
│   ├── layout.tsx             # Root layout with metadata
│   └── page.tsx               # Main chat UI
├── lib/
│   ├── gemini.ts              # Gemini summarization utility (with fallback)
│   ├── notion-logger.ts       # Notion API integration for logging
│   ├── om-client.ts           # OpenMetadata REST API client
│   ├── router.ts              # Lightweight task intent detector
│   └── tools.ts               # Tool executor (maps function names → OM calls)
├── public/                    # Static assets
├── Dockerfile                 # Multi-stage production image (Node 20 Alpine)
├── .dockerignore
├── .env.example               # Environment variable template
├── next.config.ts             # Next.js config (standalone output)
└── package.json
```

---

## 💬 Example Queries

```
"Search for the dim_address table and give me the catalog link"
"Show me the schema for sample_data.ecommerce_db.shopify.orders"
"What are the data quality checks for the customer table?"
"Who owns the revenue dashboard?"
"What does 'Customer Lifetime Value' mean in the business glossary?"
"Show me the lineage for the orders table"
"Log a DQ issue: orders table has 12% null values in the amount column"
```

---

## 🔑 Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | ✅ | Google Gemini API key |
| `OM_HOST` | ✅ | OpenMetadata instance URL |
| `OM_TOKEN` | ✅ | OpenMetadata JWT token |
| `NOTION_API_KEY` | ❌ | Notion integration secret |
| `NOTION_QUERY_LOG_DB_ID` | ❌ | Notion DB ID for query logs |
| `NOTION_DQ_ISSUES_DB_ID` | ❌ | Notion DB ID for DQ issues |

---

## 📜 License

MIT © [Vrushabh Zade](https://github.com/vrushabhzade)
