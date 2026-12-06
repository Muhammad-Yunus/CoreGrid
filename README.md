<div align="center">

# CoreGrid

### Metadata-Driven Low-Code Meta-Platform & Visual Automation Studio

Build enterprise web apps, IoT operational dashboards, approval workflows, and REST/MQTT integrations from live metadata—featuring an OutSystems-style Runtime UI Composer, Decision Table Rule Engine, Node-RED-inspired DAG Flow Engine, Cascading Org ACL, and built-in Git-style Versioning.

<p>
  <img src="https://img.shields.io/badge/React-19.0-61DAFB?style=flat-square&logo=react&logoColor=0f172a" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Crypto_Vault-AES--256--GCM-059669?style=flat-square&logo=letsencrypt&logoColor=white" alt="AES-256-GCM Vault" />
  <img src="https://img.shields.io/badge/GitOps-YAML%20%2F%20JSON-F59E0B?style=flat-square&logo=yaml&logoColor=white" alt="GitOps YAML/JSON" />
  <img src="https://img.shields.io/badge/Architecture-Dual--Layer_Studio_%26_Runtime-2563EB?style=flat-square" alt="Architecture" />
</p>

[Visual Showcase](#-visual-showcase) · [Project Structure](#-project-structure) · [System Architecture](#-apps-system-architecture) · [Tech Stack](#-tech-stack) · [How to Build](#-how-to-build) · [How to Deploy](#-how-to-deploy)

</div>

---

## 📸 Visual Showcase

### App Runtime — Visual UI Design Mode & Block Inspector

<p align="center">
  <img src="docs/Screenshot_2026-12-06_194321_52067897.png" alt="CoreGrid App Runtime UI Design Mode & Block Inspector" width="100%" />
</p>

### Platform Studio, Global Governance & App Runtime (18 Screens · Scrollable 2-Column Grid)

<div style="max-height: 780px; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px;">
<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_194325_cba213a6.png" alt="Theme & Scoped CSS Studio" width="100%" />
      <br />
      <sub><strong>1. Theme &amp; Scoped CSS Studio</strong> · Design Tokens, Presets &amp; Linted CSS</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191832_1310c2dd.png" alt="Data Modeler Schema & Records" width="100%" />
      <br />
      <sub><strong>2. Data Modeler</strong> · Typed Schema Fields &amp; Records Inspector</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191836_c542dece.png" alt="Data Modeler ERD Viewer" width="100%" />
      <br />
      <sub><strong>3. Interactive ERD</strong> · Entity Relations &amp; Foreign Key Graph</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191842_61327222.png" alt="Dynamic Rule Engine Studio" width="100%" />
      <br />
      <sub><strong>4. Rule Engine</strong> · Decision Matrix &amp; Live Simulator</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191901_84ec98c2.png" alt="Flow Engine Visual DAG" width="100%" />
      <br />
      <sub><strong>5. Flow Engine</strong> · Visual DAG, Node Inspector &amp; Step Replay</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191905_93c3a22a.png" alt="ACL Role Registry" width="100%" />
      <br />
      <sub><strong>6. ACL · Roles</strong> · Dynamic Role &amp; Rank Registry</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191908_192d36d8.png" alt="Collection ACL Matrix" width="100%" />
      <br />
      <sub><strong>7. ACL · Collection Matrix</strong> · CRUD, Row Predicate &amp; Field Masks</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191913_732c8998.png" alt="ACL Workspace Members" width="100%" />
      <br />
      <sub><strong>8. ACL · Workspace Members</strong> · User, Position &amp; Org Group Role Mapping</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191924_ae150ee3.png" alt="Combined Role Group Position ACL" width="100%" />
      <br />
      <sub><strong>9. ACL · Combined Policies</strong> · Role + Group + Position &amp; Simulator</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_191932_d514dbd5.png" alt="Versioning Commit History" width="100%" />
      <br />
      <sub><strong>10. Versioning</strong> · Commit Timeline, Auto-Commit &amp; Rollback</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192003_f3bfc31a.png" alt="Configuration Vault AES-256-GCM" width="100%" />
      <br />
      <sub><strong>11. Platform Config · Vault</strong> · Encrypted AES-256-GCM Integrations</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192006_59c28589.png" alt="Platform Governance Users" width="100%" />
      <br />
      <sub><strong>12. Platform Config · Users</strong> · Governance &amp; IT/App User Roles</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192010_49269c9c.png" alt="Global App User Directory Org Groups" width="100%" />
      <br />
      <sub><strong>13. Global Directory · Org Groups</strong> · Cross-Workspace Org Hierarchy</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192013_14a2b376.png" alt="Global App User Directory Positions" width="100%" />
      <br />
      <sub><strong>14. Global Directory · Positions</strong> · Company-Wide Positions Registry</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192016_0f0f8908.png" alt="Global App User Directory Employee" width="100%" />
      <br />
      <sub><strong>15. Global Directory · Employee</strong> · App Users Org &amp; Position Master</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192042_cc2aee09.png" alt="App User View Overview" width="100%" />
      <br />
      <sub><strong>16. App User View · Overview</strong> · Simplified Header, KPIs &amp; Kanban</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192045_8530a8b2.png" alt="App User View Purchase Orders" width="100%" />
      <br />
      <sub><strong>17. App User View · Purchase Orders</strong> · Dynamic Table &amp; Bound Form</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/Screenshot_2026-12-06_192049_83aaffbd.png" alt="App User View Vendors" width="100%" />
      <br />
      <sub><strong>18. App User View · Vendors</strong> · Suppliers Directory Grid</sub>
    </td>
  </tr>
</table>
</div>

---

## 📁 Project Structure

```text
coregrid/
├── docs/                                # Documentation screenshots & visual assets
│   └── Screenshot_2026-12-06_*.png
├── index.html                           # HTML entry point, fonts & OpenGraph metadata
├── metadata.json                        # App capability manifest
├── package.json                         # Scripts & package dependencies
├── tsconfig.json                        # TypeScript compiler configuration
├── vite.config.ts                       # Vite 8 + Tailwind CSS v4 build setup
├── .env.example                         # Environment variable template
├── .gitignore                           # Ignores dist, env files, & public/assets/aistudio/
└── src/
    ├── App.tsx                          # Top bar, mode switcher, role/actor simulator & commit prompt host
    ├── main.tsx                         # React 19 root mount
    ├── index.css                        # Global Tailwind v4 stylesheet & theme tokens
    ├── types/
    │   └── coregrid.ts                  # Canonical metadata AST (Collections, Rules, Flows, ACL, Widgets, Commits)
    ├── data/
    │   └── seedWorkspaces.ts            # Seeded Procurement & Blank workspace blueprints
    ├── hooks/
    │   └── useCoreGridStore.ts          # Persistent store, diff-gated commit prompt timer, auto-commit & rollback
    ├── engine/
    │   ├── coreEngine.ts                # Expression evaluator, CRUD validation, Decision Table & Combined ACL resolver
    │   ├── flowRuntime.ts               # Node-RED DAG executor (msg envelope, Split/Batch, Wait Until, Approval Gate, Replay)
    │   ├── versionEngine.ts             # Deterministic snapshot diffing, commit generation & rollback engine
    │   ├── cryptoVault.ts               # Web Crypto AES-256-GCM encryption & key rotation for integration credentials
    │   └── codeLinter.ts                # Real-time linter & syntax validator for JS, Expressions, CSS, YAML & JSON
    └── components/
        ├── common/
        │   ├── CommitModal.tsx          # Diff-aware commit & snooze prompt dialog
        │   └── LightCodeEditor.tsx      # Light-themed syntax-highlighted & linted editor
        ├── runtime/
        │   ├── AppRuntime.tsx           # Dual-mode Runtime & OutSystems-style Visual Screen Composer
        │   ├── BlockConfigDrawer.tsx    # 3-tab block inspector (Element, Data & Action, Style & CSS)
        │   ├── RuntimeWidgetRenderer.tsx# Dynamic 24-column responsive widget renderer
        │   ├── ThemeCssEditorPanel.tsx  # Design tokens & custom CSS editor
        │   ├── widgetCatalog.ts         # Widget registry, reusable blocks & enterprise/IoT screen templates
        │   ├── DynamicTable.tsx         # ACL-filtered data grid with sorting, search & CSV export
        │   ├── DynamicForm.tsx          # Validation, dynamic defaults & beforeSave/afterSave hook runner
        │   ├── DynamicKanban.tsx        # Enum-grouped pipeline board with rule-checked transitions
        │   ├── DynamicKPI.tsx           # Live collection aggregate cards
        │   └── widgets/
        │       ├── sharedWidgetTypes.ts
        │       ├── GeneralLayoutNavWidgets.tsx
        │       ├── DataEntryWidgets.tsx
        │       └── DataDisplayFeedbackWidgets.tsx
        └── studio/
            ├── PlatformStudio.tsx       # Studio navigation shell (Data, Rules, Flow, ACL, Versioning, Config)
            ├── DataModelerTab.tsx       # 12-type Schema Builder & Records Inspector
            ├── ErdViewer.tsx            # Interactive draggable Entity Relationship Diagram
            ├── RuleEngineTab.tsx        # Decision Table author, Cross-Table Aggregates & Live Simulator
            ├── FlowEngineTab.tsx        # Node-RED DAG canvas, node inspector, debug console & replay debugger
            ├── AclTab.tsx               # Roles, Collection ACL, Org Groups/Jabatan/Members & Combined Policy Simulator
            ├── VersioningTab.tsx        # Commit timeline, rollback & GitOps YAML/JSON editor
            └── IntegrationsVaultPanel.tsx# Multi-profile encrypted Configuration Vault
```

---

## 🏗️ Apps System Architecture

CoreGrid separates **how applications are designed** from **how applications execute**, compiling a single declarative `CoreGridWorkspace` metadata graph into live UI screens, database constraints, decision rules, access policies, and workflow pipelines.

```mermaid
flowchart TB
    subgraph UI["Top Shell (src/App.tsx)"]
        Switcher["App Runtime | Platform Studio"]
        ActorSim["Role & Org Actor Simulator"]
        CommitBar["Diff-Gated Commit & Auto-Commit Engine"]
    end

    subgraph Runtime["App Runtime Layer (OutSystems-Style Composer & Live App)"]
        Pages["Screen Router & Templates (Enterprise + IoT)"]
        Composer["24-Col Grid Composer · Reusable Blocks · Theme & CSS"]
        Widgets["Widget Catalog (General, Layout, Nav, Data Entry, Charts/IoT, CRUD/Kanban)"]
    end

    subgraph Studio["Platform Studio Layer"]
        DM["Data Modeler & Interactive ERD"]
        RE["Rule Engine (Decision Tables & Cross-Table Aggregates)"]
        FE["Flow Engine (Visual DAG · msg.payload/topic · Step Replay)"]
        ACL["ACL Matrix (Roles + Cascading Org Groups + Jabatan)"]
        VER["Versioning & GitOps YAML/JSON"]
        VAULT["Configuration Vault (AES-256-GCM)"]
    end

    subgraph Kernel["Client Execution Kernel (src/engine/)"]
        Core["coreEngine.ts · CRUD, Hooks, Expressions & ACL Resolver"]
        FlowRT["flowRuntime.ts · DAG Topological Runner, Wait/Approval & Error Catch"]
        VerEng["versionEngine.ts · Snapshot Diffing & Rollback"]
        Crypto["cryptoVault.ts · Web Crypto Encryption"]
        Linter["codeLinter.ts · Live JS/Expr/CSS/YAML/JSON Linting"]
    end

    Switcher --> Runtime
    Switcher --> Studio
    ActorSim --> Core
    Widgets --> Core
    DM --> Core
    RE --> Core
    ACL --> Core
    FE --> FlowRT
    VAULT --> Crypto
    VAULT --> FlowRT
    VER --> VerEng
    CommitBar --> VerEng
    Core --> FlowRT
    Studio --> Linter
    Composer --> Linter
```

### Key Architectural Pillars

1. **Single Metadata AST (`CoreGridWorkspace`)**: Collections, pages, widgets, reusable blocks, theme tokens, decision tables, flow DAGs, roles, org hierarchy, ACL rules, and encrypted integration references live in one serializable blueprint.
2. **Hooked Data Lifecycle (`coreEngine.ts`)**: Every record mutation in `App Runtime` passes through:
   - Effective **Combined ACL** check (Role Rank + Cascading Org Group + Jabatan + Row-level predicates + Hidden/Read-only field masks).
   - **Dynamic Defaults & Validation** (supports `{{now}}`, `{{getDate()}}`, `{{seq()}}`, etc.).
   - **`beforeSave` Decision Tables** (evaluates conditions & cross-table aggregates; can mutate fields, trigger flows, or reject saves).
   - **`afterSave` / `onCreate` / `onUpdate` / `onDelete` Flow Triggers**.
3. **Node-RED-Style Visual Flow Runtime (`flowRuntime.ts`)**:
   - Passes structured `msg` envelopes (`msg.payload`, `msg.topic`, `msg.meta`) with `flow_process_id` and `flow_node_transaction_id`.
   - Supports **HTTP In / Request / Response**, **MQTT Publish & Subscribe**, **Telegram Bot**, **SMTP Email**, **Team Alerts**, **Condition & Switch**, **Function (JS)**, **Split / Batch / Join**, **Wait Until (DateTime expression)**, **Human Approval Gate** (aligned with ACL Roles & Org Groups), **Trigger Subflow**, and **Catch Error** nodes.
   - Built-in DAG cycle checker, live debug trace console, and **Replay from Failed Step**.
4. **Diff-Gated Versioning & Rollback (`useCoreGridStore.ts` + `versionEngine.ts`)**:
   - Computes structural diffs against the active `HEAD` snapshot across schemas, pages, blocks, theme CSS, rules, flows, ACL, integrations, and records.
   - Commit prompt modal only fires when genuine uncommitted diffs remain pending past the configured waiting period (`promptAfterSeconds`), preventing noisy popups when the working tree is clean.
5. **Client-Side AES-256-GCM Secrets Vault (`cryptoVault.ts`)**:
   - Encrypts API keys, Bearer/Basic credentials, SMTP passwords, Telegram tokens, and MQTT broker secrets via Web Crypto API with key rotation support.

---

## 🛠️ Tech Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React | `^19.0.1` | Component rendering & interactive studio/runtime state |
| **Language** | TypeScript | `^7.0.2` | Strict static typing across metadata AST & engines |
| **Build Tool** | Vite | `^8.3.0` | Fast ES module bundling & dev server on port `3000` |
| **Styling** | Tailwind CSS + `@tailwindcss/vite` | `^4.3.3` | Utility-first design system & runtime theme composition |
| **Icons** | Lucide React | `^0.546.0` | Crisp technical iconography for studio & widgets |
| **GitOps Serialization** | `js-yaml` | `^5.5.0` | Bidirectional YAML / JSON workspace export & validation |
| **Motion** | `motion` | `^12.23.24` | Smooth UI transitions |
| **Security & Crypto** | Web Crypto API (`AES-256-GCM`) | Browser Native | Zero-dependency secret encryption & key rotation |
| **Persistence** | `localStorage` + Snapshot Tree | Browser Native | Workspace storage, commit history & instant rollback |

---

## ⚙️ How to Build

### Prerequisites
- **Node.js** `>= 20.x` (or **Bun** `>= 1.1`)
- **npm** `>= 10.x`

### 1. Clone & Configure Environment
```bash
git clone <your-repo-url>
cd coregrid
cp .env.example .env
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Local Development Server (Port `3000`)
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 4. Type-Check & Build Production Bundle
```bash
# Run strict TypeScript check
npm run lint

# Build optimized production assets into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## 🚀 How to Deploy

Because CoreGrid compiles into a self-contained static Single-Page Application (`dist/`), you can deploy it to any static edge host, CDN, or container platform.

### Option A — Vercel / Netlify / Cloudflare Pages (Recommended)
1. **Build Command**: `npm run build`
2. **Output Directory**: `dist`
3. **Node Version**: `20.x`
4. **Environment Variables**: Add `APP_URL` (and `GEMINI_API_KEY` if server-side AI integrations are enabled in your deployment).
5. Configure SPA fallback rewrite so all routes resolve to `/index.html`:
   - **Vercel (`vercel.json`)**:
     ```json
     {
       "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
     }
     ```
   - **Netlify (`_redirects` in `public/`)**:
     ```text
     /*  /index.html  200
     ```

### Option B — Docker + Nginx (Self-Hosted / Cloud Run)
Create a minimal `Dockerfile` for production container deployment:
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 8080
CMD ["sh", "-c", "sed -i 's/listen  *80;/listen 8080;/' /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
```
Build and run locally or push to Google Cloud Run:
```bash
docker build -t coregrid:latest .
docker run -p 8080:8080 coregrid:latest
```

### Git Hygiene Note (`public/assets/aistudio`)
`public/assets/aistudio/` is excluded via `.gitignore`. If your remote repository previously tracked that directory, untrack it from Git before pushing:
```bash
git rm -r --cached public/assets/aistudio
git commit -m "chore: untrack public/assets/aistudio and store docs screenshots in docs/"
```
