# Oscorp Logistics — Warehouse Operations Simulator & Chaos Fulfillment Digital Twin

> An interactive **Logistics Operations Simulator & Real-Time Warehouse Digital Twin** built with a **Clean Light Enterprise SaaS** UI—featuring an executive **Homepage (`/`)**, a **Fixed-Viewport Control Tower (`/play`) with Smooth Collapsible Top / Left / Right HUDs**, **10-Mission Progressive Campaign & Free Sandbox**, **5 Warehouse Topologies (`48 × 28`)**, **Motorized Sortation Conveyor Belts**, and **Physical Pallet Jack, Reach Forklift & Outbound Dock Loader Operations**. Runs **100% client-side** at 60fps with zero backend setup.

[![Version 1.4.0](https://img.shields.io/badge/Version-1.4.0-2563EB?style=flat-square)](package.json)
[![React 19](https://img.shields.io/badge/React-19-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-44_Passing-059669?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

**Live Demo:** [`oscorp-logistics.vercel.app`](https://oscorp-logistics.vercel.app) · **Author:** Saidur Rahman Sujon ([sr-sujon.com](https://sr-sujon.com)) · Author of [*Architecting for Scale & Chaos*](https://sujoncyb.gumroad.com/l/the-solution-architects-handbook)

### At a Glance
* **Plain-English Visual Basics (7 Animated Lessons):** Beginner-friendly animated SVG tutorials (`Learn the Basics` CTA on the Homepage, clickable End-to-End process cards, and first/default tab in `Ops Guide`) walking through *Unloading New Stock*, *Refilling Low Shelves*, *Smart Shelf Placement*, *Collecting Customer Orders*, *Packing & Conveyor Belts*, *Loading Trucks on Time*, and *Charging & Fixing Hiccups*.
* **10-Step Guided Practice (`M0`) with Translucent-White Spotlight Coachmarks:** Interactive `/play?mode=practice` walkthrough with a soft white veil focusing attention directly beside each panel or target—**Part 1 · Learn the HUD** explains *Top Scoreboard*, *Left Monitor*, *Right Ops*, and *Inspecting shelves/workers*, while **Part 2 · Hands-On Shift** highlights live click targets for *Auto-Reslot (ABC)*, *Batch Picking*, *UNLOAD*, *RESTOCK*, *FIX PRINTER*, and *DISPATCH*.
* **Fixed-Background Control Tower & Smooth Collapsible HUDs (`/play`):** The `48 × 28` floorplan stays locked in a full-viewport (`h-screen overflow-hidden`) canvas with pan clamping, `touch-none` ergonomics, disabled accidental wheel-zoom, keyboard shortcuts (`Space`, `1/2/3`, `[` / `]`, `T`, `R`, `Esc`), and opt-in Web Audio sound cues (muted by default). Surrounded by independently collapsible **Top HUD**, **Left HUD** (`LeftHudDrawer` with **locate-on-map radar ping** alerts), and **Right HUD** (`ControlSidebar`).
* **Motorized Conveyor Belts & Outbound Dock Loaders:** Packed orders exit `Pack 1..5` onto animated roller **Outfeed & Sortation Conveyor Belts** (`x = 39` spine → dock spurs) where **Outbound Dock Loader (`LDR`)** operator machines physically carry parcels to docked trailers along the outbound apron (`x = 40`).
* **Staggered `RESTOCK` Alerts, Map-Only Actions & Repair Cooldowns:** Low-stock `RESTOCK` popups surface realistically over time (1 initial, +1 every `14s` or `6s` post-clear, capped at `3` concurrent) instead of flooding at `t = 0`. In Campaign Mode, players click pulsing popups directly on the floorplan to **`UNLOAD`**, **`RESTOCK`**, **`DISPATCH`** (`100%` full or `≤15s` amber **`CUTOFF`** override), and resolve real-world incidents with live **`5s–9s` repair cooldowns**.
* **Sandbox Autopilot vs. Manual Mode:** In **Free Sandbox**, switch live between **Autopilot Mode** (default — the warehouse autonomously handles **`UNLOADING`**, **`RESTOCKING`**, **`FIXING`**, **`REPAIRING`**, **`CALLING INFRA`**, **`CLEARING`**, and **`DISPATCHING`** with calm progress pills while you tune order rate, strategies, and chaos to stress-test SLA) and **Manual Mode** (hands-on clickable floor action popups alongside unrestricted controls).
* **Dual Comparison Mode (`/play?mode=compare`):** Run **Twin A vs. Twin B** side-by-side in lockstep Autopilot using a **deterministic seeded PRNG** (`src/engine/prng.ts`) so both warehouses face the exact same order stream, SKU mix, and shared chaos faults. Includes **4 one-click benchmark presets**, live auto-generated twin titles (`formatCompareConfigLabel`, e.g., `Single · FEFO · C-A* · ABC`, `Guardrails OFF`), **`Custom Config`** state + mid-run **`Reset from 00:00`** benchmark hint, **`Fast-Run +60s`**, a **6-perspective winner verdict** (*Throughput*, *On-Time SLA*, *Cycle Time*, *Pick Travel*, *Fleet Utilization*, *Fault Resilience*), and **CSV / JSON export**.
* **Homepage Reset Progress, Anti-Cheat Shift Flow & Fast Code-Splitting:** Reset campaign progress back to Mission 1 from the Homepage **Reset Progress** control (mid-shift `Reset` is hidden in Campaign Mode). Includes SVG favicon + Open Graph metadata, **`React.lazy` code-splitting** for `/play`, `/play?mode=compare`, and heavy modals, and **`v1.4.0`** footer badge.
* **48 × 28 Multi-Layout Digital Twin:** Switch across **5 distinct warehouse floorplans** (`Classic`, `Narrow Aisle`, `Split-Wing`, `Cross-Dock`, `Mega Hub`) scaling from `120` to `192` lot-tracked bins, **`8` Temporary Putaway Staging Slots (`STG-1..8`)**, a Facility **IT / Network Hub (`NET-HUB`)**, and **`16–21` operator & machine units** (`6–8` Pickers, `4–6` AMRs, `2` Receiving Electric Pallet Jacks `EPJ`, `2` Putaway Reach Forklifts `FLT`, `2–3` Outbound Dock Loaders `LDR`).
* **Physical Inbound Receiving, Staging & Outbound Trucks:** West Yard `SUPPLY_SEMI` trucks unload onto dock aprons where **Receiving `EPJ` Operators** haul pallets into **Temporary Staging (`STG-1..8`)**, and **Putaway `FORKLIFT` Operators** physically drive stock into low rack bins on **`RESTOCK`**; East Yard Express Vans, Ground Box Trucks, and Freight Semis load packed orders and depart.
* **Enterprise WMS + Chaos Resilience:** Live **Single / Batch / Wave / Zone** picking, **FIFO / FEFO / Nearest** allocation, **A\* / Congestion A\* / S-Shape** routing, **ABC Auto-Reslot**, **5 live Chaos faults**, and **3 self-healing guardrails** (**Dynamic Re-routing**, **Idempotent Retry + DLQ**, **Wave Backpressure**).
* **Guided Onboarding:** Auto-launching **Animated Pre-Mission 1 Operations Demo**, **5-step Interactive Spotlight Tour** (`Skip Tour` & replay), hover `(i)` tooltips across every lever/KPI, and an in-app **Ops Guide** with Scenario Playbooks & searchable Glossary.

<details open>
<summary><strong>Table of Contents</strong></summary>

1. [Executive Overview & Pages (`/` and `/play`)](#1-executive-overview--pages--and-play)
2. [48 × 28 Warehouse Layouts & Delivery Truck Yards](#2-48--28-warehouse-layouts--delivery-truck-yards)
3. [10-Mission Progressive Campaign](#3-10-mission-progressive-campaign)
4. [WMS Operational Controls (`Ops` & `Inspect` Tabs)](#4-wms-operational-controls-ops--inspect-tabs)
5. [Chaos Engineering & Resilience Guardrails (`Chaos` Tab)](#5-chaos-engineering--resilience-guardrails-chaos-tab)
6. [System Architecture & Production Enterprise Mapping](#6-system-architecture--production-enterprise-mapping)
7. [Tech Stack & Project Structure](#7-tech-stack--project-structure)
8. [Local Development & Automated Verification](#8-local-development--automated-verification)

</details>

---

## 1. Executive Overview & Pages (`/` and `/play`)

Most logistics portfolio projects stop at static CRUD dashboards. **Oscorp Logistics** turns enterprise fulfillment into an interactive operational simulator that teaches both **Warehouse Management (WMS)** and **Fault-Tolerant Distributed Systems**:

* **Homepage (`/` — `HomePage.tsx`):** Highlights **`Learn the Basics`** (7 animated plain-English lessons), **`Missions`**, and **`Free Sandbox`**, presents the clickable End-to-End fulfillment pipeline, an interactive **`M0 · GUIDED PRACTICE`** card + **10-Mission Campaign Map** (with saved `S/A/B/C` ranks & stars in `localStorage`, **Reset Progress**, passcode-gated **Unlock All**, and `v1.3.0` footer), and a dual-audience **"Behind the Operations"** section (`Operations Impact` ↔ `Technical View`).
* **Play Page (`/play` — `PlayPage.tsx`):**
  * **Fixed Background + Collapsible HUDs:** Full-viewport fixed floorplan canvas with pan clamping, `touch-none`, disabled wheel-zoom, keyboard shortcuts (`Space`, `1/2/3`, `[` / `]`, `T`, `R`, `Esc`), and optional muted-by-default sound cues, paired with smooth collapsible **Top HUD**, **Left HUD** (`LeftHudDrawer` with clickable locate-on-map radar pings), and **Right HUD** (`ControlSidebar`). Narrow viewports (`< 1024px`) auto-collapse the Right HUD for breathing room.
  * **Guided Practice (`/play?mode=practice`):** Untimed **10-step walkthrough** with a translucent-white spotlight scrim (`PracticeSpotlightOverlay`), floating descriptions beside every HUD panel, and pulsing canvas targets for hands-on warehouse actions.
  * **Campaign Mode (`/play?mission=1..10`):** Play escalating timed shifts (`90s → 300s`) starting with an **Animated Operations Demo** before Mission 1, progressive level-by-level **Ops & Chaos unlocks**, strict simulator upper limits (fixed order rate, reslot/supply/restock caps, full-capacity outbound dispatch with `≤15s` SLA cutoff override, locked manual fault injection, no mid-shift reset), map-only clickable floor popups & `5s–9s` incident repair cooldowns, and an end-of-shift `MissionDebriefModal` scorecard.
  * **Free Sandbox (`/play?mode=sandbox`):** Unrestricted control tower with **`Autopilot` | `Manual`** mode toggle, 3 Scenario Presets (`Baseline`, `Black Friday 3x`, `Chaos Drill`), a 5-Layout Floorplan switcher, manual Supply Truck dispatch, and full Chaos injectors.
  * **Dual Comparison Mode (`/play?mode=compare`):** Side-by-side A vs. B digital twin benchmark running both warehouses deterministically from the same seed in Autopilot with shared chaos controls, `Fast-Run +60s`, a 6-perspective scorecard & plain-English verdict, and CSV/JSON export.

---

## 2. 48 × 28 Warehouse Layouts & Delivery Truck Yards

The simulation expands across a **`48 × 28` logical grid** (`2.0m / cell` = `96m × 56m`) built in [`src/engine/layout.ts`](src/engine/layout.ts):

* **West Truck Yard (`x: 0..4`) & Inbound Bays (`x: 5..6`):** Animated `SUPPLY_SEMI` trucks drive in and dock at `INB-1..3`; clicking **`UNLOAD`** dispatches **Receiving Electric Pallet Jack (`EPJ`)** operators to haul `4 × 60u` pallets (`240u`) onto the staging floor before trucks pull away.
* **Temporary Putaway Staging (`x: 7..11`) & Interior Fulfillment Floor (`x: 12..40`):** **`8` Temporary Staging Slots (`STG-1..8` at `x: 8, 10`)** buffer inbound inventory until **Putaway Reach Forklift (`FORKLIFT`)** operators drive pallets to rack bins on **`RESTOCK`**, alongside storage racks (`Zones C / B / A` across `x: 12..34`), `4–5` Pack & Sort stations (`x: 36..37`), motorized **Pack Outfeed & Sortation Conveyor Belts (`x: 38..39`)**, Facility **IT / Network Hub (`NET-HUB` at `x: 36..37, y: 1..2`)**, and a `16–21` unit mixed operator & MHE fleet (`6–8` Human Pickers at `7.6 m/s`, `4–6` AMRs at `10.4 m/s`, `2` Receiving `EPJ`s, `2` Putaway `FORKLIFT`s, and `2–3` Outbound `DOCK_LOADER`s at `x: 40`).
* **East Dispatch Yard (`x: 43..47`) & Outbound Bays (`x: 41..42`):** `EXPRESS_VAN` (cap `6`), `GROUND_BOX` (cap `10`), and `FREIGHT_SEMI` (cap `12`) trucks dock, receive packed cartons carried off the conveyor spurs by **Dock Loader (`LDR`)** machines, display live cargo fill bars, and depart when full (or via `≤15s` amber carrier `CUTOFF`).

### The 5 Warehouse Topologies
| Layout ID | Rack Bins | Inbound / Pack / Outbound | Fleet | Architectural Challenge |
| :--- | :---: | :---: | :---: | :--- |
| **`CLASSIC`** | `120` | `2 / 4 / 3` | `16` (`6` Pickers, `4` AMRs, `2` EPJ, `2` Forklifts, `2` Loaders) | Open linear cross-aisles for core slotting, staging, conveyor & truck flow |
| **`NARROW_AISLE`** | `168` | `2 / 4 / 3` | `16` (`6` Pickers, `4` AMRs, `2` EPJ, `2` Forklifts, `2` Loaders) | Tight 1-cell vertical corridors → rewards `Batch` & `Congestion A*` |
| **`SPLIT_WING`** | `120` | `2 / 4 / 3` | `18` (`7` Pickers, `5` AMRs, `2` EPJ, `2` Forklifts, `2` Loaders) | Central structural wall with 2 bridge passes → rewards `Zone` & `Wave` |
| **`CROSS_DOCK`** | `120` | `3 / 4 / 4` | `19` (`7` Pickers, `5` AMRs, `2` EPJ, `2` Forklifts, `3` Loaders) | Wide 6-row Express highway for rapid conveyor sortation & truck turnaround |
| **`MEGA_HUB`** | `192` | `3 / 5 / 4` | `21` (`8` Pickers, `6` AMRs, `2` EPJ, `2` Forklifts, `3` Loaders) | 3-tier high-bay mega hub under multi-fault stress |

---

## 3. 10-Mission Progressive Campaign

Each mission scales shift duration (`90s → 300s`, playable faster at `2x / 5x`), requires active floor decisions (cannot be won AFK), introduces harder layouts, and teaches a concrete operational & distributed-systems principle in [`src/engine/missions.ts`](src/engine/missions.ts):

| # | Mission | Tier | Shift | Layout | Key Objectives & Manual Floor Challenges |
| :-: | :--- | :--- | :-: | :--- | :--- |
| **1** | **Morning Opening** | Easy | `90s` | `CLASSIC` | Ship `10` orders, run `Auto-Reslot (ABC)`, restock `2` low bins, SLA `≥ 92%` |
| **2** | **Receiving Rush** | Easy | `110s` | `CLASSIC` | Low starting stock + auto-refill OFF + Label `Print Error` (`6s`); ship `15` orders, unload `2` semis to staging, restock `3` bins via forklift, SLA `≥ 92%` |
| **3** | **Freshness First** | Easy+ | `130s` | `NARROW_AISLE` | `Print Error` (`6s`); ship `20` orders using `FEFO` & `Batch`, dispatch `2` outbound trucks, SLA `≥ 90%` |
| **4** | **Congestion Control** | Medium | `150s` | `NARROW_AISLE` | `Pack 2 Jam` (`5s`) + `RF Scanner Fault` (`6s`); ship `28` orders using `Congestion A*`, Avg Travel `≤ 80m`, SLA `≥ 90%` |
| **5** | **Split-Wing Sync** | Medium | `170s` | `SPLIT_WING` | `Print Error` (`6s`) + `RF Scanner Fault` (`6s`); ship `34` orders using `Zone` picking, restock `3` bins, dispatch `3` trucks, SLA `≥ 88%` |
| **6** | **Carrier Cutoffs** | Medium+ | `190s` | `SPLIT_WING` | `Network Outage / CALL INFRA` (`9s`); ship `42` orders using `Wave` picking, dispatch `4` outbound trucks, SLA `≥ 88%` |
| **7** | **Black Friday 3x** | Hard | `210s` | `CROSS_DOCK` | `3x` Flash Sale + `Pack 3 Jam` (`5s`) + `Print Error` (`6s`); ship `58` orders, enable `Wave Backpressure`, clear jams, SLA `≥ 85%` |
| **8** | **Forklift Spill & Lag** | Hard | `230s` | `CROSS_DOCK` | Dual aisle hazards (`5s` clear) + `Network Outage / CALL INFRA` (`9s`); ship `54` orders, `0` blocked workers, dispatch `4` trucks, SLA `≥ 85%` |
| **9** | **Ghost Stock Storm** | Very Hard | `260s` | `MEGA_HUB` | `25%` Ghost Stock + `DOCK-1` hold + `Print Error` (`6s`) + `Network Outage` (`9s`); ship `68` orders, `0` DLQ, unload `3` supply trucks, restock `4` bins, SLA `≥ 82%` |
| **10** | **Peak Shift Architect** | Boss | `300s` | `MEGA_HUB` | Multi-wave storm (`3x` surge, aisle hazard, `Pack 2 Jam`, `Network Outage`, `Print Error`, Ghost Stock, `DOCK-1` hold); ship `95` orders, `Auto-Reslot`, `0` DLQ, clear jams, SLA `≥ 85%` |

### Progressive Unlocks & Simulator Rule Limits (Campaign Mode)
In Campaign missions (`M1`–`M10`), `Ops` and `Chaos` capabilities unlock progressively and enforce per-shift upper limits so every shift rewards discipline rather than brute-force tweaking (while **Free Sandbox** remains 100% unrestricted):

* **Mission 1:** `Auto-Reslot (1×)` + manual bin restocks (`max 6`); `Picking`, `Allocation`, `Routing`, `Supply Dispatch`, `Order Rate`, and the **`Chaos` tab** are locked.
* **Mission 2:** Unlocks manual **`Dispatch Supply Truck` (`max 3`)**; restock limit rises to `8`.
* **Mission 3:** Unlocks **`Batch` picking** and **`FEFO` / `Nearest` allocation** (`Reslots max 2`).
* **Mission 4:** Unlocks **`Congestion A*` & `S-Shape` routing**.
* **Mission 5:** Unlocks **`Zone` picking**.
* **Mission 6:** Unlocks **`Wave` picking** (full `Ops` strategy suite unlocked).
* **Mission 7:** Unlocks the **`Chaos` tab** (`Wave Backpressure` guardrail unlocked; manual fault injectors stay locked per mission rules).
* **Mission 8:** Unlocks **`Dynamic Re-routing`**, **`Idempotent Retry + DLQ`**, and manual **`Retry Pending` DLQ**.
* **Missions 9–10:** Unlocks **Clear `DOCK-1` Express Hold** under `Chaos` (`Reslots max 3`, `Supply Dispatch max 6`, `Restocks max 16–18`).

---

## 4. WMS Operational Controls (`Ops` & `Inspect` Tabs)

* **Picking Strategies:** **`Single`** (`1` order/trip), **`Batch`** (`3` orders/trip, amortized travel), **`Wave`** (`12s` timed buffer + `Release Wave Now`), **`Zone`** (parallel Zone A/B/C picking synchronized pre-pack).
* **Inventory Allocation:** **`FIFO`** (oldest `receivedTick`), **`FEFO`** (soonest `expiryDay`), **`NEAREST`** (minimum Manhattan distance).
* **Routing Engine:** **`A*`** (shortest path), **`Congestion A*`** (`4.8×` live heatmap penalty), **`S-Shape`** (aisle-end snake traversal).
* **ABC Slotting Optimizer:** **`Auto-Reslot (ABC)`** re-indexes all `120–192` bins by proximity to the Pack corridor and reports exact travel savings (`%`), with **`Drift`** to reset.
* **Truck Yard & Receiving Card:** Shows live `Supply Recv` / `Outbound Sent` counts, low-stock bin alerts, **`Dispatch Inbound Supply Truck`**, and Sandbox **Floorplan Layout** selector.
* **Visual Overlays & Inspector:** Toggle **`Heatmap`**, **`ABC Slotting`**, **`Path Trails`**, **`Conveyors`**, and **`Block Aisle`** inside the collapsible Left HUD (`LeftHudDrawer`); click any rack bin, picker, AMR, Pallet Jack, Forklift, or Dock Loader to inspect live lots and chores in the collapsible Right HUD.

---

## 5. Chaos Engineering & Resilience Guardrails (`Chaos` Tab)

| 5 Fault Injectors | 3 Self-Healing Guardrails |
| :--- | :--- |
| 1. **Aisle Blockage** (interactive map click or `+ Hazard`) | **Dynamic Congestion Re-routing** — auto-detours around blocked tiles |
| 2. **Ghost Stock / Short-Pick** (`25%` rate or `Trigger Now`) | **Idempotent Retry + DLQ** — reallocates to alternate bins & dampens lag (`45%`) |
| 3. **Scanner / WMS API Latency** (`+2200ms` dwell lag) | **Wave Backpressure** — caps active floor WIP at `14` orders, draining cleanly `< 12` |
| 4. **DOCK-1 Express Carrier Delay** (stalls outbound truck & pack stations) | **Manual DLQ Retry** & **Clear Carrier Hold** flush controls |
| 5. **Flash Sale 3x Order Surge** (`3×` intake multiplier) | **Domain Event Bus** (`EventStreamBar`) + live **KPI Sparklines** |

---

## 6. System Architecture & Production Enterprise Mapping

```mermaid
flowchart TD
  Router["Client Router (App.tsx): / Homepage, /play Tower & /play?mode=compare"] --> Home["HomePage.tsx (10-Mission Map + Process Showcase)"]
  Router --> Play["PlayPage.tsx (Mission HUD + Control Tower)"]
  Router --> Compare["DualComparePage.tsx (A vs B Autopilot Twins)"]
  Compare -->|Lockstep Seeded PRNG| Engine["Pure TS Engine (src/engine/) - 30Hz Fixed Step"]
  Engine -->|Mutates| SimRef["Mutable SimulationState Ref"]
  SimRef -->|Reads at 60fps| Canvas["HiDPI Canvas (48x28 Yards, Staging, Conveyors, MHE Fleet)"]
  SimRef -->|Throttled 8Hz Snapshot| Hud["Collapsible Control Tower HUDs (Top HUD, LeftHudDrawer, ControlSidebar)"]
  Hud -->|WMS, Truck Dispatch & Chaos Actions| Engine
```

| Digital Twin Module | Production Enterprise Equivalent | Pattern / Responsibility |
| :--- | :--- | :--- |
| `simulation.ts` & `wms.ts` | **Java Spring Boot** Fulfillment Services | Order intake, wave scheduling, picking orchestration |
| `RackBin` & `LotBatch` | **PostgreSQL** (`SELECT FOR UPDATE SKIP LOCKED`) | Transactional FIFO/FEFO lot reservation |
| `EventStreamBar` & `dlq` | **Apache Kafka** + Dead-Letter Topics (DLT) | Domain events, idempotent retries & exception replay |
| `trucks.ts` & `heatmap` | **Redis** Yard & Spatial Telemetry Cache | Dock scheduling, congestion scoring & AMR routing |
| `waveBackpressure` | **Kubernetes** HPA + Reactive Backpressure | Protecting downstream packing under 3x surge |

---

## 7. Tech Stack & Project Structure

* **Frontend:** React 19, TypeScript 5.8 (Strict), Tailwind CSS v4, Lucide Icons
* **Simulation & Testing:** Pure TypeScript (`src/engine/`) + Vitest 3 (`44` tests across `9` suites)
* **Build Tooling:** Vite 7 (`React.lazy` route & modal code-splitting)

```text
oscorp-logistics/
├── index.html                          # SEO, Open Graph & SVG favicon metadata
├── package.json
├── public/
│   └── favicon.svg                     # Branded warehouse app icon
├── tsconfig.json
├── vercel.json
├── vite.config.ts
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx                         # History router (/ ↔ /play) + lazy PlayPage + progress
    ├── index.css
    ├── utils/
    │   └── sound.ts                    # Opt-in Web Audio UI tones (muted by default)
    ├── engine/                         # Framework-agnostic simulation core
    │   ├── types.ts                    # 48x28 grid, staging, conveyors, MHE, incidents, DLQ types
    │   ├── prng.ts                     # Deterministic Mulberry32 seeded PRNG for fair A/B tests
    │   ├── layout.ts                   # 5 warehouse floorplans (CLASSIC .. MEGA_HUB)
    │   ├── pathfinding.ts              # A*, Congestion-Aware A*, S-Shape traversal
    │   ├── wms.ts                      # FIFO/FEFO/Nearest allocation & ABC Auto-Reslot
    │   ├── chaos.ts                    # Aisle blocks, rerouting, DLQ retry, dock delay
    │   ├── trucks.ts                   # Animated Inbound Supply, Staging & Outbound Distribution trucks
    │   ├── scenarios.ts                # Sandbox scenario presets (Autopilot / Manual aware)
    │   ├── comparison.ts               # Dual A/B presets, lockstep runner, verdict & CSV/JSON export
    │   ├── practice.ts                 # 10-step M0 Guided Practice engine (HUD Tour + Hands-On)
    │   ├── missions.ts                 # 10 progressive missions, scripted incidents & S/A/B/C grading
    │   ├── campaignProgress.ts         # localStorage persistence & Unlock-All passcode gate
    │   └── simulation.ts               # 30Hz loop, Autopilot gerund telemetry, conveyors & KPIs
    ├── data/
    │   ├── helpContent.ts              # Tour steps, (i) tooltips, glossary & playbooks
    │   └── logisticsTutorials.ts       # 7 plain-English animated warehouse basics lessons
    ├── components/
    │   ├── HomePage.tsx                # Executive landing page, M0 card & 10-Mission Map
    │   ├── HeroLogisticsPreview.tsx    # Animated SVG warehouse blueprint in Hero
    │   ├── PlayPage.tsx                # Fixed-viewport Control Tower, shortcuts & lazy modals
    │   ├── LeftHudDrawer.tsx           # Collapsible Left HUD (Overlays, Locate-Ping Alerts & Events)
    │   ├── MissionHudBar.tsx           # Live countdown, objectives & compact HUD strip
    │   ├── MissionDebriefModal.tsx     # End-of-shift S/A/B/C scorecard & takeaways
    │   ├── MissionDemoModal.tsx        # Animated 4-slide pre-Mission 1 operations demo
    │   ├── LogisticsTutorialsPanel.tsx # 7 interactive 3-phase animated SVG warehouse lessons
    │   ├── LogisticsTutorialsModal.tsx # Modal wrapper for Homepage tutorial lessons
    │   ├── PracticeCoachBar.tsx        # Slim M0 progress bar & completion modal
    │   ├── PracticeSpotlightOverlay.tsx # Translucent-white scrim & floating HUD/target popovers
    │   ├── TopBar.tsx                  # Home nav, HUD/sound toggles, shortcuts & guides
    │   ├── KpiStrip.tsx                # 5 live KPI cards with sparklines & alert chips
    │   ├── Sparkline.tsx               # Lightweight SVG trend sparkline
    │   ├── WarehouseCanvas.tsx         # 60fps 48x28 canvas, pan clamp, radar ping & spotlights
    │   ├── ControlSidebar.tsx          # Ops (with Truck & Layout), Chaos, Inspector tabs
    │   ├── EventStreamBar.tsx          # Collapsible filterable Domain Event Bus (bar & drawer variants)
    │   ├── InfoTooltip.tsx             # Viewport-safe portal hover (i) popover
    │   ├── OnboardingTour.tsx          # 5-step first-visit spotlight walkthrough
    │   ├── OperationalGuideModal.tsx   # Visual Basics, Scenario Playbooks, Glossary & Controls
    │   ├── DualComparePage.tsx         # Side-by-side A vs. B Dual Comparison Digital Twin
    │   ├── ComparisonAnalyticsPanel.tsx # 6-perspective scorecard, verdict & CSV/JSON export
    │   └── ArchitectureModal.tsx       # System Design & Tradeoffs dialog
    └── tests/                          # Vitest suite (9 files, 44 tests)
        ├── pathfinding.test.ts
        ├── simulation.test.ts
        ├── wms.test.ts
        ├── chaos.test.ts
        ├── trucks.test.ts
        ├── missions.test.ts
        ├── comparison.test.ts
        ├── practice.test.ts
        └── helpContent.test.ts
```

---

## 8. Local Development & Automated Verification

```bash
# Install dependencies & launch dev server (http://localhost:5173)
npm install
npm run dev

# Run all 9 Vitest suites (44 tests)
npm test

# Strict TypeScript check & production Vite build
npm run typecheck
npm run build
npm run preview
```

### Automated Test Coverage
* [`src/tests/pathfinding.test.ts`](src/tests/pathfinding.test.ts) — Shortest-path routing, unreachable-cell handling, and congestion weights.
* [`src/tests/simulation.test.ts`](src/tests/simulation.test.ts) — Verifies **all 5 layouts** (`CLASSIC`, `NARROW_AISLE`, `SPLIT_WING`, `CROSS_DOCK`, `MEGA_HUB`) have 100% reachable bins/pack stations/staging slots/`NET-HUB`, valid `48 × 28` worker/MHE bounds (`EPJ`, `Forklift`, `Dock Loader`), motorized pack-to-dock conveyor belt parcel transport, full physical `UNLOAD → EPJ → Staging → Forklift → Bin` replenishment, and `5s–9s` incident resolution cooldowns.
* [`src/tests/wms.test.ts`](src/tests/wms.test.ts) — `FIFO` vs `FEFO` vs `NEAREST`, `Auto-Reslot (ABC)` & `Drift`, all 4 picking strategies (`SINGLE`, `BATCH`, `WAVE`, `ZONE`), and `S-Shape` / `Congestion A*`.
* [`src/tests/chaos.test.ts`](src/tests/chaos.test.ts) — Aisle blockage + `dynamicRerouting`, Ghost Stock + `idempotentRetryDlq`, `DOCK-1` staging & flush, and scenario stability.
* [`src/tests/trucks.test.ts`](src/tests/trucks.test.ts) — Inbound Supply Truck replenishment of low bins and Outbound Distribution Truck loading & departure.
* [`src/tests/missions.test.ts`](src/tests/missions.test.ts) — Verifies all 10 missions have strictly increasing durations (`90s → 300s`), score `0` on AFK across all 10 missions, enforce full-capacity dispatch + `15s` SLA cutoff override, enforce level-by-level `Ops`/`Chaos` locks & shift upper limits (`M1..M10` vs unrestricted Sandbox), stagger `RESTOCK_BIN` alerts over time (capped at `3` concurrent), reset campaign progress cleanly, grade Mission 1, Mission 4 (`Avg Travel ≤ 80m`), and Mission 7 (`Wave Backpressure + Single + Nearest + Auto-Reslot`, `SLA ≥ 85%`) as passing, and trigger/resolve scripted real-world incidents with cooldowns.
* [`src/tests/comparison.test.ts`](src/tests/comparison.test.ts) — Deterministic seeded PRNG parity, Autopilot gerund status pills (`UNLOADING`, `RESTOCKING`, `FIXING`, `DISPATCHING`) & auto-recovery, `AUTOPILOT ↔ MANUAL` switching, all `4` benchmark presets, `6`-perspective verdict calculation, dynamic `formatCompareConfigLabel` formatting, and CSV/JSON exports.
* [`src/tests/practice.test.ts`](src/tests/practice.test.ts) — Verifies all `10` Guided Practice steps (`4` HUD Tour steps + `6` Hands-On steps), confirmation gating for HUD explanations, and sequential completion of `RESLOT`, `BATCH`, `UNLOAD`, `RESTOCK`, `FIX_PRINTER`, and `DISPATCH`.
* [`src/tests/helpContent.test.ts`](src/tests/helpContent.test.ts) — Tour steps, scenario playbooks, tooltips, glossary categories, and all `7` plain-English animated warehouse basics lessons.
