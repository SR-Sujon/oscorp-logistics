# Oscorp Logistics — Warehouse Operations Simulator & Chaos Fulfillment Digital Twin

> An interactive **Logistics Operations Simulator & Real-Time Warehouse Digital Twin** built with a **Clean Light Enterprise SaaS** UI—featuring an executive **Homepage (`/`)**, a **10-Mission Progressive Campaign & Free Sandbox (`/play`)**, **5 Warehouse Topologies (`40 × 24`)**, and **Animated Inbound & Outbound Delivery Trucks**. Runs **100% client-side** at 60fps with zero backend setup.

[![Version 1.0.0](https://img.shields.io/badge/Version-1.0.0-2563EB?style=flat-square)](package.json)
[![React 19](https://img.shields.io/badge/React-19-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-30_Passing-059669?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

**Live Demo:** [`oscorp-logistics.vercel.app`](https://oscorp-logistics.vercel.app) · **Author:** Saidur Rahman Sujon ([sr-sujon.com](https://sr-sujon.com)) · Author of [*Architecting for Scale & Chaos*](https://sujoncyb.gumroad.com/l/the-solution-architects-handbook)

### At a Glance
* **Two-Page Simulator & Control Tower (`/` + `/play`):** Executive Homepage introducing the fulfillment loop, a **10-Mission Campaign** (`90s → 300s`, `S/A/B/C` Architect ranks + passcode-gated **Unlock All**), and an unrestricted **Free Sandbox**.
* **Interactive On-Map Floor Actions:** In Campaign Mode, shifts cannot be won AFK—players actively click pulsing on-map popups (and HUD action pills) to **`RESTOCK`** low bins, **`UNLOAD`** inbound supply semis, **`DISPATCH`** `100%`-full outbound carriers (with an automatic `≤15s` amber **`CUTOFF`** override if an order nears SLA expiry), **`FIX JAM`** stalled pack stations, and **`CLEAR`** blocked aisle hazards.
* **Animated Pre-Mission 1 Operations Demo:** Before Shift 1 begins (with the timer paused), an interactive 4-slide animated SVG demo (`MissionDemoModal`) walks players through `Auto-Reslot (ABC)`, `RESTOCK`, `UNLOAD`/`DISPATCH`, and `FIX JAM`.
* **Homepage Reset Progress & Anti-Cheat Shift Flow:** Reset all campaign progress back to Mission 1 directly from the Homepage **Reset Progress** control (mid-shift `Reset` is hidden in Campaign Mode so shifts cannot be aborted mid-run to cheat). Displays **`v1.0.0`** in the Homepage footer.
* **40 × 24 Multi-Layout Digital Twin:** Switch across **5 distinct warehouse floorplans** (`Classic`, `Narrow Aisle`, `Split-Wing`, `Cross-Dock`, `Mega Hub`) scaling from `120` to `192` lot-tracked bins and `10–14` Pickers/AMRs.
* **Animated Inbound & Outbound Delivery Trucks:** West Yard Supply Semis unload replenishment lots into low-stock bins (on schedule or via manager **Dispatch Supply Truck**), while East Yard Express Vans, Ground Box Trucks, and Freight Semis load packed orders and depart.
* **Enterprise WMS + Chaos Resilience:** Live **Single / Batch / Wave / Zone** picking, **FIFO / FEFO / Nearest** allocation, **A\* / Congestion A\* / S-Shape** routing, **ABC Auto-Reslot**, **5 live Chaos faults**, and **3 self-healing guardrails** (**Dynamic Re-routing**, **Idempotent Retry + DLQ**, **Wave Backpressure**).
* **Guided Onboarding:** Auto-launching **Animated Pre-Mission 1 Operations Demo**, **5-step Interactive Spotlight Tour** (`Skip Tour` & replay), hover `(i)` tooltips across every lever/KPI, and an in-app **Ops Guide** with Scenario Playbooks & searchable Glossary.

<details open>
<summary><strong>Table of Contents</strong></summary>

1. [Executive Overview & Pages (`/` and `/play`)](#1-executive-overview--pages--and-play)
2. [40 × 24 Warehouse Layouts & Delivery Truck Yards](#2-40--24-warehouse-layouts--delivery-truck-yards)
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

* **Homepage (`/` — `HomePage.tsx`):** Presents the end-to-end fulfillment pipeline, an interactive **10-Mission Campaign Map** (with saved `S/A/B/C` ranks & stars in `localStorage`, **Reset Progress** back to Mission 1, a passcode-gated **Unlock All** control, and a `v1.0.0` footer), and a dual-audience **"Behind the Operations"** section (`Operations Impact` ↔ `Technical View`).
* **Play Page (`/play` — `PlayPage.tsx`):**
  * **Campaign Mode (`/play?mission=1..10`):** Play escalating timed shifts (`90s → 300s`) starting with an **Animated Operations Demo** before Mission 1, progressive level-by-level **Ops & Chaos unlocks**, strict simulator upper limits (fixed order rate, reslot/supply/restock caps, full-capacity outbound dispatch with `≤15s` SLA cutoff override, locked manual fault injection, no mid-shift reset), clickable floor action popups, and an end-of-shift `MissionDebriefModal` scorecard.
  * **Free Sandbox (`/play?mode=sandbox`):** Unrestricted control tower with 3 Scenario Presets (`Baseline`, `Black Friday 3x`, `Chaos Drill`), a 5-Layout Floorplan switcher, manual Supply Truck dispatch, and full Chaos injectors.

---

## 2. 40 × 24 Warehouse Layouts & Delivery Truck Yards

The simulation expands across a **`40 × 24` logical grid** (`2.0m / cell` = `80m × 48m`) built in [`src/engine/layout.ts`](src/engine/layout.ts):

* **West Truck Yard (`x: 0..3`) & Inbound Bays (`x: 4..5`):** Animated `SUPPLY_SEMI` trucks drive in, back into `INB-1..3`, unload `240`-unit replenishment manifests over `4.2s` into the `14` lowest-stock rack bins, and pull away.
* **Interior Fulfillment Floor (`x: 6..33`):** Putaway staging (`x: 6..7`), storage racks (`Zones C / B / A`), `4–5` Pack & Sort stations (`x: 30..31`), and a `10–14` unit mixed fleet (`6–8` Human Pickers at `6.8 m/s`, `4–6` AMRs at `9.6 m/s`).
* **East Dispatch Yard (`x: 36..39`) & Outbound Bays (`x: 34..35`):** `EXPRESS_VAN` (cap `6`), `GROUND_BOX` (cap `10`), and `FREIGHT_SEMI` (cap `12`) trucks dock, display live cargo fill bars, and depart when full or at carrier cutoff.

### The 5 Warehouse Topologies
| Layout ID | Rack Bins | Inbound / Pack / Outbound | Fleet | Architectural Challenge |
| :--- | :---: | :---: | :---: | :--- |
| **`CLASSIC`** | `120` | `2 / 4 / 3` | `10` (`6` Pickers, `4` AMRs) | Open linear cross-aisles for core slotting & truck flow |
| **`NARROW_AISLE`** | `168` | `2 / 4 / 3` | `10` (`6` Pickers, `4` AMRs) | Tight 1-cell vertical corridors → rewards `Batch` & `Congestion A*` |
| **`SPLIT_WING`** | `120` | `2 / 4 / 3` | `12` (`7` Pickers, `5` AMRs) | Central structural wall with 2 bridge passes → rewards `Zone` & `Wave` |
| **`CROSS_DOCK`** | `120` | `3 / 4 / 4` | `12` (`7` Pickers, `5` AMRs) | Wide 6-row Express highway for rapid truck turnaround |
| **`MEGA_HUB`** | `192` | `3 / 5 / 4` | `14` (`8` Pickers, `6` AMRs) | 3-tier high-bay mega hub under multi-fault stress |

---

## 3. 10-Mission Progressive Campaign

Each mission scales shift duration (`90s → 300s`, playable faster at `2x / 5x`), requires active floor decisions (cannot be won AFK), introduces harder layouts, and teaches a concrete operational & distributed-systems principle in [`src/engine/missions.ts`](src/engine/missions.ts):

| # | Mission | Tier | Shift | Layout | Key Objectives & Manual Floor Challenges |
| :-: | :--- | :--- | :-: | :--- | :--- |
| **1** | **Morning Opening** | Easy | `90s` | `CLASSIC` | Ship `10` orders, run `Auto-Reslot (ABC)`, restock `2` low bins, SLA `≥ 92%` |
| **2** | **Receiving Rush** | Easy | `110s` | `CLASSIC` | Low starting stock + auto-refill OFF; ship `15` orders, unload `2` supply trucks, restock `3` bins, SLA `≥ 92%` |
| **3** | **Freshness First** | Easy+ | `130s` | `NARROW_AISLE` | Ship `20` orders using `FEFO` & `Batch`, dispatch `2` outbound trucks, SLA `≥ 90%` |
| **4** | **Congestion Control** | Medium | `150s` | `NARROW_AISLE` | Ship `28` orders using `Congestion A*`, clear Pack 2 conveyor jam, Avg Travel `≤ 44m`, SLA `≥ 90%` |
| **5** | **Split-Wing Sync** | Medium | `170s` | `SPLIT_WING` | Ship `34` orders using `Zone` picking, restock `3` bins, dispatch `3` trucks, SLA `≥ 88%` |
| **6** | **Carrier Cutoffs** | Medium+ | `190s` | `SPLIT_WING` | Ship `42` orders using `Wave` picking, dispatch `4` outbound trucks, SLA `≥ 88%` |
| **7** | **Black Friday 3x** | Hard | `210s` | `CROSS_DOCK` | `3x` Flash Sale + Pack 3 jam; ship `58` orders, enable `Wave Backpressure`, clear jams, SLA `≥ 85%` |
| **8** | **Forklift Spill & Lag** | Hard | `230s` | `CROSS_DOCK` | Dual aisle blocks + `+2200ms` scanner spike; ship `54` orders, `0` blocked workers, dispatch `4` trucks, SLA `≥ 85%` |
| **9** | **Ghost Stock Storm** | Very Hard | `260s` | `MEGA_HUB` | `25%` Ghost Stock + `DOCK-1` hold + low bins; ship `68` orders, `0` DLQ, unload `3` supply trucks, restock `4` bins, SLA `≥ 82%` |
| **10** | **Peak Shift Architect** | Boss | `300s` | `MEGA_HUB` | 5-wave storm (3x surge, aisle block, Pack 2 jam, Ghost Stock, `DOCK-1` hold); ship `95` orders, `Auto-Reslot`, `0` DLQ, clear jams, SLA `≥ 85%` |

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
* **Visual Overlays & Inspector:** Toggle **`Heatmap`**, **`ABC Slotting`**, **`Path Trails`**, and **`Block Aisle`**; click any rack bin or worker to inspect live inventory lots (`NEXT` highlight) and pick queues.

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
  Router["Client Router (App.tsx): / Homepage & /play Campaign/Sandbox"] --> Home["HomePage.tsx (10-Mission Map + Process Showcase)"]
  Router --> Play["PlayPage.tsx (Mission HUD + Control Tower)"]
  Engine["Pure TS Engine (src/engine/) - 30Hz Fixed Step"] -->|Mutates| SimRef["Mutable SimulationState Ref"]
  SimRef -->|Reads at 60fps| Canvas["HiDPI Canvas (40x24 Yards, Trucks, Fleet, Overlays)"]
  SimRef -->|Throttled 8Hz Snapshot| Hud["React 19 HUD (MissionHudBar, KpiStrip, ControlSidebar, EventStreamBar)"]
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
* **Simulation & Testing:** Pure TypeScript (`src/engine/`) + Vitest 3 (`30` tests across `7` suites)
* **Build Tooling:** Vite 7

```text
oscorp-logistics/
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json
├── vite.config.ts
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx                         # History router (/ HomePage ↔ /play PlayPage) + progress
    ├── index.css
    ├── engine/                         # Framework-agnostic simulation core
    │   ├── types.ts                    # 40x24 grid, layouts, trucks, chaos, DLQ, metrics types
    │   ├── layout.ts                   # 5 warehouse floorplans (CLASSIC .. MEGA_HUB)
    │   ├── pathfinding.ts              # A*, Congestion-Aware A*, S-Shape traversal
    │   ├── wms.ts                      # FIFO/FEFO/Nearest allocation & ABC Auto-Reslot
    │   ├── chaos.ts                    # Aisle blocks, rerouting, DLQ retry, dock delay
    │   ├── trucks.ts                   # Animated Inbound Supply & Outbound Distribution trucks
    │   ├── scenarios.ts                # Sandbox scenario presets
    │   ├── missions.ts                 # 10 progressive missions, scripted events & S/A/B/C grading
    │   ├── campaignProgress.ts         # localStorage persistence & Unlock-All passcode gate
    │   └── simulation.ts               # 30Hz fixed-step loop, FSM, trucks & KPIs
    ├── data/
    │   └── helpContent.ts              # Tour steps, (i) tooltips, glossary & playbooks
    ├── components/
    │   ├── HomePage.tsx                # Executive landing page & 10-Mission Campaign Map
    │   ├── HeroLogisticsPreview.tsx    # Animated SVG warehouse blueprint in Hero
    │   ├── PlayPage.tsx                # Campaign & Sandbox Control Tower workspace
    │   ├── MissionHudBar.tsx           # Live countdown, objectives & scripted alerts
    │   ├── MissionDebriefModal.tsx     # End-of-shift S/A/B/C scorecard & takeaways
    │   ├── MissionDemoModal.tsx        # Animated 4-slide pre-Mission 1 operations demo
    │   ├── TopBar.tsx                  # Home nav, mode badge, scenarios/playback, guides
    │   ├── KpiStrip.tsx                # 5 live KPI cards with sparklines & alert chips
    │   ├── Sparkline.tsx               # Lightweight SVG trend sparkline
    │   ├── WarehouseCanvas.tsx         # 60fps 40x24 floorplan, truck yards, animated trucks
    │   ├── ControlSidebar.tsx          # Ops (with Truck & Layout), Chaos, Inspector tabs
    │   ├── EventStreamBar.tsx          # Collapsible filterable Domain Event Bus
    │   ├── InfoTooltip.tsx             # Viewport-safe portal hover (i) popover
    │   ├── OnboardingTour.tsx          # 5-step first-visit spotlight walkthrough
    │   ├── OperationalGuideModal.tsx   # Scenario Playbooks, Glossary & Controls Guide
    │   └── ArchitectureModal.tsx       # System Design & Tradeoffs dialog
    └── tests/                          # Vitest suite (7 files, 30 tests)
        ├── pathfinding.test.ts
        ├── simulation.test.ts
        ├── wms.test.ts
        ├── chaos.test.ts
        ├── trucks.test.ts
        ├── missions.test.ts
        └── helpContent.test.ts
```

---

## 8. Local Development & Automated Verification

```bash
# Install dependencies & launch dev server (http://localhost:5173)
npm install
npm run dev

# Run all 7 Vitest suites (30 tests)
npm test

# Strict TypeScript check & production Vite build
npm run typecheck
npm run build
npm run preview
```

### Automated Test Coverage
* [`src/tests/pathfinding.test.ts`](src/tests/pathfinding.test.ts) — Shortest-path routing, unreachable-cell handling, and congestion weights.
* [`src/tests/simulation.test.ts`](src/tests/simulation.test.ts) — Verifies **all 5 layouts** (`CLASSIC`, `NARROW_AISLE`, `SPLIT_WING`, `CROSS_DOCK`, `MEGA_HUB`) have 100% reachable bins/pack stations and valid worker bounds.
* [`src/tests/wms.test.ts`](src/tests/wms.test.ts) — `FIFO` vs `FEFO` vs `NEAREST`, `Auto-Reslot (ABC)` & `Drift`, all 4 picking strategies (`SINGLE`, `BATCH`, `WAVE`, `ZONE`), and `S-Shape` / `Congestion A*`.
* [`src/tests/chaos.test.ts`](src/tests/chaos.test.ts) — Aisle blockage + `dynamicRerouting`, Ghost Stock + `idempotentRetryDlq`, `DOCK-1` staging & flush, and scenario stability.
* [`src/tests/trucks.test.ts`](src/tests/trucks.test.ts) — Inbound Supply Truck replenishment of low bins and Outbound Distribution Truck loading & departure.
* [`src/tests/missions.test.ts`](src/tests/missions.test.ts) — Verifies all 10 missions have strictly increasing durations (`90s → 300s`), score `0` on AFK across all 10 missions, enforce full-capacity dispatch + `15s` SLA cutoff override, enforce level-by-level `Ops`/`Chaos` locks & shift upper limits (`M1..M10` vs unrestricted Sandbox), reset campaign progress cleanly, and grade Mission 1 active play as passing.
* [`src/tests/helpContent.test.ts`](src/tests/helpContent.test.ts) — Tour steps, scenario playbooks, tooltips, and glossary categories.
