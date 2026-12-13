# Oscorp Logistics — Warehouse Digital Twin & Chaos Fulfillment Control Tower

> An interactive, real-time **General E-Commerce Warehouse Digital Twin** built with a **Clean Light Enterprise SaaS** UI—combining **Enterprise WMS Operational Intelligence** with **Distributed Systems & Chaos Engineering Resilience**. Runs **100% client-side** at 60fps with zero backend cold starts for instant `$0/month` deployment on Vercel.

[![React 19](https://img.shields.io/badge/React-19-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-17_Passing-059669?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Vercel Ready](https://img.shields.io/badge/Deploy-Vercel_Free-0F172A?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

**Live Demo:** [`oscorp-logistics.vercel.app`](https://oscorp-logistics.vercel.app) *(deploy target on Vercel)* · **Author:** Saidur Rahman Sujon ([sr-sujon.com](https://sr-sujon.com)) · Author of *Architecting for Scale & Chaos*

### At a Glance
* **60fps Interactive Warehouse Digital Twin:** `32 × 20` e-commerce fulfillment grid with `120` lot-tracked bins, `4` pack stations, `3` outbound carrier docks, and a `10`-unit mixed fleet (Human Pickers + AMRs) with click-to-inspect telemetry.
* **Enterprise WMS Operations:** Live switching across **Single / Batch / Wave / Zone** picking, **FIFO / FEFO / Nearest-Bin** allocation, **A\* / Congestion A\* / S-Shape** routing, and one-click **ABC Auto-Reslot** optimization.
* **Chaos Mode & Self-Healing Guardrails:** Inject **5 live faults** (Aisle Blockages, Ghost Stock short-picks, `+2200ms` Scanner Lag, Carrier Dock Delays, Flash Sale 3x Surge) and toggle **Dynamic Re-routing**, **Idempotent Retry + DLQ**, and **Wave Backpressure**.
* **First-Time Friendly Onboarding & Docs:** Auto-launching **5-step Interactive Spotlight Tour** (with `Skip Tour` & replay), hover `(i)` contextual tooltips on every control/KPI, and an in-app **Ops Guide** with 1-click Scenario Playbooks & searchable Glossary.
* **Free `$0/month` Vercel Hosting:** 100% client-side 30Hz TypeScript simulation engine (`src/engine/`) with `<1s` instant load and zero backend cold starts.

<details open>
<summary><strong>Table of Contents</strong></summary>

1. [Executive Overview & Why This Project](#1-executive-overview--why-this-project)
2. [Warehouse Floorplan & Entity Model](#2-warehouse-floorplan--entity-model)
3. [WMS Operational Controls (`Ops` & `Inspect` Tabs)](#3-wms-operational-controls-ops--inspect-tabs)
4. [Chaos Engineering & Resilience Guardrails (`Chaos` Tab)](#4-chaos-engineering--resilience-guardrails-chaos-tab)
5. [Scenario Playbooks — How to Handle Each Scenario](#5-scenario-playbooks--how-to-handle-each-scenario)
6. [System Architecture & Production Enterprise Mapping](#6-system-architecture--production-enterprise-mapping)
7. [Tech Stack & Project Structure](#7-tech-stack--project-structure)
8. [Local Development & Automated Verification](#8-local-development--automated-verification)
9. [Free `$0/month` Deployment on Vercel](#9-free-0month-deployment-on-vercel)

</details>

---

## 1. Executive Overview & Why This Project

Most logistics portfolio projects stop at static CRUD tables. **Oscorp Logistics** lets engineering managers, logistics operators, and technical recruiters **see, tune, and stress-test** real warehouse mechanics live in the browser:

* **Domain Mastery (Enterprise WMS):** Live switching between Single, Batch, Wave, and Zone picking; lot-level FIFO, FEFO, and Nearest-Bin inventory allocation; A*, Congestion-Aware A*, and S-Shape routing; and one-click ABC Slotting optimization.
* **Systems Engineering Depth (Chaos & Resilience):** Interactive fault injection—blocked aisles, Ghost Stock short-picks, scanner/API latency spikes, outbound dock delays, and 3x flash-sale surges—paired with live toggleable resilience guardrails (**Dynamic Congestion Re-routing**, **Idempotent Retry + Dead-Letter Queue**, and **Wave Backpressure**).
* **Guided Onboarding & Built-In Operations Manual:** First-visit spotlight tour (skippable and replayable via `Tour`), non-clipping hover `(i)` explanations across every lever and KPI, and an in-app **`Ops Guide`** modal featuring step-by-step Scenario Playbooks and a searchable WMS/Chaos glossary.
* **Zero-Latency Recruiter UX:** The discrete-event simulation engine runs deterministically in pure TypeScript (`src/engine/`) at 30Hz while rendering on a 60fps HiDPI HTML5 Canvas—eliminating free-tier backend cold starts (`<1s` load on Vercel).

---

## 2. Warehouse Floorplan & Entity Model

The digital twin models a **`32 × 20` logical grid** (`2.0m / cell`, representing a `64m × 40m` fulfillment zone) built in [`src/engine/layout.ts`](src/engine/layout.ts):

| Zone / Area | Grid Coordinates | Count / Specs | Operational Role |
| :--- | :--- | :--- | :--- |
| **Inbound Docks** | `x: 0..1`, `y: 4..7` & `12..15` | 2 Docks (`INB-1`, `INB-2`) | Receiving bays feeding putaway staging |
| **Putaway Staging** | `x: 2..3`, `y: 4..15` | Walkable staging | Buffer between receiving and storage aisles |
| **Zone C (Bulk)** | `x: 6..7` | 24 double-sided rack bins | Bulk & lot-tracked consumables (capacity `36` units/bin) |
| **Zone B (Standard)** | `x: 10..11`, `14..15` | 48 double-sided rack bins | Apparel, home goods, office accessories (capacity `42` units/bin) |
| **Zone A (Fast Movers)** | `x: 18..19`, `22..23` | 48 double-sided rack bins | High-velocity electronics & essentials closest to Pack (capacity `48` units/bin) |
| **Pack & Sort Stations** | `x: 26..27`, `y: 4, 8, 12, 16` | 4 Stations (`PACK-1..4`) | `2.6s` base pack cycle with live queue badges & progress bars |
| **Outbound Docks** | `x: 30..31`, `y: 4..6, 9..11, 14..16` | 3 Docks (`DOCK-1..3`) | `Express Air`, `Standard Ground`, `Regional Freight` (staging cap `5` each) |

### Seeded SKU Catalog & Mixed Fleet
* **24 General E-Commerce SKUs (`120` total bins, 5 bins per SKU):**
  * **8 Class A SKUs** (`SKU-A101..A108`): High velocity weights (`9–14`), e.g., Earbuds, 65W GaN Chargers, Insulated Tumblers.
  * **8 Class B SKUs** (`SKU-B201..B208`): Medium velocity weights (`4–6`), e.g., Merino Sweaters, Laptop Stands.
  * **8 Class C SKUs** (`SKU-C301..C308`): Low velocity / bulk (`1.5–3`), e.g., Coffee Beans, HEPA Filters, Cast Iron Skillets.
  * Each bin holds deterministic multi-lot batches (`LotBatch` with `lotId`, `expiryDay`, `receivedTick`, `quantity`) so **FIFO**, **FEFO**, and **Nearest-Bin** make meaningfully different allocation choices.
* **10-Unit Mixed Fleet:**
  * **6 Human Pickers (`PK-01..PK-06`):** `3.2 cells/s` (`6.4 m/s`), `1.2s` base pick dwell, zone affinities across `ZONE_A` / `ZONE_B` / `ZONE_C`.
  * **4 AMRs (`AMR-01..AMR-04`):** `4.5 cells/s` (`9.0 m/s`), `0.9s` base pick dwell, autonomous tote transport.

### Worker Finite State Machine (FSM)
```text
IDLE ──▶ TRAVELING_TO_PICK ──▶ PICKING ──▶ TRAVELING_TO_PACK ──▶ RETURNING ──▶ IDLE
  ▲             │                 │                 │                │
  └─────────────┴─────────────────┴─────────────────┴────────────────┘
                        (if aisle blocked & rerouting OFF ──▶ BLOCKED)
```

---

## 3. WMS Operational Controls (`Ops` & `Inspect` Tabs)

### Picking Strategies
| Strategy | Behavior | Operational Tradeoff |
| :--- | :--- | :--- |
| **`SINGLE`** | 1 worker fulfills 1 order per trip. | Lowest order latency at low volume; highest travel meters per order. |
| **`BATCH`** | Groups up to `3` orders into one multi-stop pick route, amortizing travel across orders. | Cuts `Avg Pick Travel (m/order)` sharply and boosts UPH under surge. |
| **`WAVE`** | Buffers incoming orders for `12s` waves (with live countdown + manual **Release Wave Now** button). | Synchronizes floor waves with carrier cutoffs and reduces partial-aisle churn. |
| **`ZONE`** | Partitions multi-line orders into zone tasks (`ZONE_A`, `ZONE_B`, `ZONE_C`) picked in parallel by zone-assigned workers and consolidated at Pack. | Eliminates cross-warehouse deadheading; requires pre-pack synchronization (`pendingZoneCount`). |

### Inventory Allocation Rules
| Rule | Selection Criterion | Best For |
| :--- | :--- | :--- |
| **`FIFO`** | Picks the bin and lot with the earliest `receivedTick` (tie-broken by Manhattan distance). | Standard retail stock rotation to prevent aged inventory. |
| **`FEFO`** | Picks the bin and lot with the soonest `expiryDay` (tie-broken by Manhattan distance). | Perishables, consumables, and shelf-life-sensitive SKUs. |
| **`NEAREST`** | Picks the closest bin with sufficient stock from the worker's current position. | Maximum pick speed when lot age/expiry is non-critical. |

### Routing Engine
| Algorithm | Pathfinding Logic |
| :--- | :--- |
| **`A*`** | 4-directional Manhattan shortest path across walkable aisles (`AISLE`, `FLOOR`, `PUTAWAY`). |
| **`Congestion A*`** | Adds a scaled cost penalty (`4.8×` live heatmap intensity) to crowded cells so workers steer around congested corridors. |
| **`S-Shape`** | Enforces classic aisle-end cross-aisle snake traversal (`y = 2` / `y = 17`), letting users benchmark heuristic vs. shortest-path routing. |

### ABC Slotting Optimizer
The floor starts with **intentional slotting drift** (fast Class A SKUs scattered into far Zones B/C, slow Class C SKUs occupying prime Zone A slots).
* Click **`Auto-Reslot (ABC)`** to sort all `120` bins by proximity to the Pack corridor (`{ x: 25, y: 10 }`), placing all Class A SKUs in the closest 40 bins, Class B in the middle 40, and Class C in the farthest 40—displaying exact bins moved and `%` estimated travel reduction.
* Click **`Drift`** anytime to restore the drifted layout and re-run the before/after comparison.

### Visual Overlays & Interactive Inspector
* **Top-left Canvas Overlay Bar:** Toggle **`Heatmap`** (live decaying aisle traffic density), **`ABC Slotting`** (color-coded `A`/`B`/`C` rack tiles), **`Path Trails`** (dashed trajectory previews), and **`Block Aisle`** (interactive hazard placement).
* **Hover & Click-to-Inspect:** Hover any rack bin or worker for an instant tooltip; click to open the **`Inspect`** tab showing live bin occupancy, sorted lot inventory (highlighting the **`NEXT`** lot to be picked under active FIFO/FEFO), or worker telemetry and upcoming pick queue stops.

---

## 4. Chaos Engineering & Resilience Guardrails (`Chaos` Tab)

### 5 Interactive Fault Injectors
| Fault | How to Trigger | Failure Mode Simulated |
| :--- | :--- | :--- |
| **1. Aisle Blockage** | Toggle **`Block Aisle`** on canvas & click any aisle cell, or click **`+ Hazard`** in Chaos tab. | Forklift spill / obstruction blocks aisle traversal (`BLOCKED` cell). |
| **2. Ghost Stock / Short-Pick** | Enable **`25% Rate`** or click **`Trigger Now`** for an immediate next-pick fault. | Picker reaches bin and encounters missing inventory (`SHORT_PICK_GHOST_STOCK`). |
| **3. Scanner / WMS API Latency** | Toggle **`+2200ms`** latency spike. | Delays pick confirmations and pack station scans, inflating cycle times. |
| **4. Carrier Dock Delay** | Toggle **`DOCK-1 Express Carrier Delay`**. | Outbound Express dock stops departing; up to `5` orders stage at the dock before backpressure stalls upstream Pack Stations. |
| **5. Flash Sale 3x Surge** | Toggle **`Flash Sale 3x Order Surge`**. | Triples order arrival rate (`orderRatePerMin × 3`), testing WIP saturation. |

### 3 Toggleable Resilience Guardrails (Before vs. After)
| Guardrail | When OFF (Fragile) | When ON (Self-Healing) |
| :--- | :--- | :--- |
| **Dynamic Congestion Re-routing** | Workers hitting a blocked aisle enter `BLOCKED` state and stall until the hazard is manually cleared. | Immediately recalculates `CONGESTION_ASTAR` paths around blocked cells and recovers `BLOCKED` workers. |
| **Idempotent Retry + DLQ** | Ghost Stock adds a `3.5s` manual stall and leaves exceptions `PENDING` in the Dead-Letter Queue; scanner lag hits at `100%`. | Automatically reallocates picks to alternate bins (`DLQ_RECOVERED`) and dampens API confirmation latency via retry caching (`45%` impact). |
| **Wave Backpressure** | Surge orders flood floor queues unbounded, driving aisle congestion and SLA misses. | Caps active floor WIP at `14` orders, buffering excess intake into `backpressureBufferOrderIds` and draining smoothly below `12` WIP. |

### Telemetry Sparklines & Domain Event Bus
* **KPI Strip:** Live `UPH`, `Order Cycle Time` (`avg` & `p95`), `On-Time SLA %`, `Avg Pick Travel (m/order)`, and `Fleet Utilization %` with 2-second sampled SVG sparklines (`40`-point rolling window) plus `Throttled`, `DLQ`, and exception badges.
* **Domain Event Bus (`EventStreamBar`):** Collapsible bottom stream filterable by **`All`**, **`Orders`**, **`WMS`**, and **`Chaos & DLQ`**, with color-coded domain event badges (`ORDER_SHIPPED`, `SHORT_PICK_EXCEPTION`, `DLQ_RECOVERED`, `BACKPRESSURE_THROTTLE`, `AISLE_BLOCKED`, etc.).

---

## 5. Scenario Playbooks — How to Handle Each Scenario

Use the 3-button Scenario Bar in the top navigation bar to jump straight into a guided operational state:

### Playbook 1: `Baseline` (Steady-State Benchmarking)
1. **Goal:** Establish baseline KPIs and demonstrate core WMS optimization.
2. **Steps:**
   * Let `Baseline Shift` run for ~20 seconds at `1x` or `2x` speed to observe steady `18 ord/min` Single-Order FIFO fulfillment.
   * Enable the **`ABC Slotting`** overlay on the floorplan to see mixed `A`/`B`/`C` bins across all zones.
   * In the **`Ops`** tab, click **`Auto-Reslot (ABC)`**—watch Class A SKUs snap into Zone A near Pack Stations and observe `Avg Pick Travel` drop.
   * Switch Allocation to **`FEFO`** and click any rack bin to verify the **`NEXT`** badge shifts to the lot with the soonest `Expiry` (`D+...`).

### Playbook 2: `Black Friday 3x` (High-Throughput Surge Handling)
1. **Goal:** Handle a 3x demand spike without floor gridlock or SLA collapse.
2. **Steps:**
   * Click **`Black Friday 3x`** in the top bar. This activates the `3x` Flash Sale surge, switches to **`BATCH`** picking + **`FEFO`** + **`CONGESTION_ASTAR`**, and enables the **`Heatmap`** overlay.
   * Watch pickers batch 3 orders per trip and steer around hot amber/red aisle corridors.
   * Open **`Ops`** and click **`Auto-Reslot (ABC)`** to further cut travel distance during the surge.
   * Observe the **`Throttled`** badge on the Throughput KPI card whenever floor WIP hits `14`—proving **Wave Backpressure** is protecting Pack Stations from overflow.

### Playbook 3: `Chaos Drill` (Incident Response & Self-Healing Runbook)
1. **Goal:** Demonstrate failure visibility with guardrails OFF, then execute live self-healing recovery.
2. **Pre-injected Faults:** 2 blocked aisles at `(17, 6)` and `(21, 13)`, `+2200ms` scanner latency, `25%` Ghost Stock rate, and `DOCK-1 Express` carrier delay—with all 3 resilience guardrails initially **OFF**.
3. **Diagnosis (First 10–15s):**
   * Watch affected pickers turn **rose (`BLOCKED`)**, `DLQ` pending exceptions increment, and `DOCK-1` fill to `5/5` staging capacity (stalling upstream Pack Stations in rose).
4. **Mitigation & Recovery:**
   * Open the **`Chaos`** tab and click **`All On`** under **Resilience Guardrails** (or enable each toggle individually):
     * **Dynamic Re-routing** immediately frees `BLOCKED` workers onto detour paths.
     * **Idempotent Retry + DLQ** recovers pending DLQ entries and reallocates future Ghost Stock picks to alternate bins automatically.
     * **Wave Backpressure** stabilizes floor WIP.
   * Click **`DOCK-1 Express Carrier Delay`** in Fault Injectors to clear the carrier hold—all staged Express orders immediately flush to **`SHIPPED`** and Pack Stations resume.
   * Click **`Clear (2)`** under **Aisle Blockage** to remove the floor hazards and restore full throughput.

---

## 6. System Architecture & Production Enterprise Mapping

### Client-Side Real-Time Architecture
```mermaid
flowchart TD
  Engine["Pure TS Simulation Engine (src/engine/) - 30Hz Fixed Step"] -->|Mutates| SimRef["Mutable SimulationState Ref"]
  SimRef -->|Reads directly at 60fps| Canvas["HiDPI HTML5 Canvas (WarehouseCanvas.tsx)"]
  SimRef -->|Throttled 8Hz Snapshot| Hud["React 19 Control Tower HUD (TopBar, KpiStrip, ControlSidebar, EventStreamBar)"]
  Hud -->|User Actions & Chaos Triggers| Engine
  Canvas -->|Click-to-Inspect & Block Aisle| Engine
```

### Mapping to a Production Enterprise WMS Stack
Clicking **`System Design`** in the top bar opens the in-app Architecture Modal detailing how each client-side module translates to a production distributed architecture:

| Digital Twin Module | Production Enterprise Equivalent | Pattern / Responsibility |
| :--- | :--- | :--- |
| `simulation.ts` & `wms.ts` | **Java Spring Boot** Fulfillment Microservices | Order intake, wave scheduling, picking strategy orchestration |
| `RackBin` & `LotBatch` | **PostgreSQL** (`SELECT FOR UPDATE SKIP LOCKED`) | Transactional row-level FIFO/FEFO lot reservation & inventory consistency |
| `EventStreamBar` & `dlq` | **Apache Kafka** + Dead-Letter Topics (DLT) | Event-driven state transitions, idempotent retries, and exception replay |
| `heatmap` & `CONGESTION_ASTAR` | **Redis** Geospatial / Telemetry Cache | Real-time aisle density scoring & dynamic AMR routing |
| `waveBackpressure` | **Kubernetes** HPA + Reactive Backpressure | Protecting downstream packing & carrier APIs under 3x traffic spikes |

---

## 7. Tech Stack & Project Structure

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | React 19 + TypeScript 5.8 (Strict) | Component architecture & type-safe domain modeling |
| **Styling & Icons** | Tailwind CSS v4 + Lucide React | Clean Light Enterprise SaaS surfaces (`#F8FAFC` / `#FFFFFF`), `Inter` + `JetBrains Mono` |
| **Visualization** | HiDPI HTML5 Canvas + Custom SVG Sparklines | 60fps floorplan rendering, zoom/pan, heatmaps, and live telemetry |
| **Simulation Core** | Pure TypeScript (`src/engine/`) | Zero-dependency discrete-event + A* pathfinding engine |
| **Testing** | Vitest 3 | Deterministic unit & integration tests across pathfinding, WMS, simulation, and chaos |
| **Build & Hosting** | Vite 7 + Vercel (`vercel.json`) | Sub-second load, `$0/month` static SPA hosting |

```text
oscorp-logistics/
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json                         # Zero-config Vercel SPA rewrite & Vite build config
├── vite.config.ts
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx                         # 30Hz sim accumulator + 8Hz UI snapshot bridge
    ├── index.css                       # Tailwind v4 theme + Inter/JetBrains Mono fonts
    ├── engine/                         # Framework-agnostic simulation core
    │   ├── types.ts                    # Domain models, chaos/resilience/DLQ/telemetry types
    │   ├── layout.ts                   # 32x20 floorplan, 120 bins, 24 SKUs, 10 workers
    │   ├── pathfinding.ts              # A*, Congestion-Aware A*, S-Shape traversal
    │   ├── wms.ts                      # FIFO/FEFO/Nearest allocation & ABC Auto-Reslot
    │   ├── chaos.ts                    # Aisle blocks, rerouting, DLQ retry, dock delay
    │   ├── scenarios.ts                # Baseline, Black Friday 3x, Chaos Drill presets
    │   └── simulation.ts               # Fixed-step tick engine, worker FSM, KPI metrics
    ├── data/
    │   └── helpContent.ts              # Tour steps, hover (i) tooltips, glossary & playbooks
    ├── components/                     # Clean Light Enterprise SaaS UI
    │   ├── TopBar.tsx                  # Brand, Scenario bar, Shift timer, Guides & System Design
    │   ├── KpiStrip.tsx                # 5 live KPI cards with sparklines & alert chips
    │   ├── Sparkline.tsx               # Lightweight SVG area/line trend sparkline
    │   ├── WarehouseCanvas.tsx         # 60fps HiDPI floorplan, overlays, zoom/pan, tooltips
    │   ├── ControlSidebar.tsx          # Ops, Chaos, and Inspector tabs
    │   ├── EventStreamBar.tsx          # Collapsible filterable Domain Event Bus
    │   ├── InfoTooltip.tsx             # Viewport-safe portal hover (i) popover
    │   ├── OnboardingTour.tsx          # 5-step first-visit spotlight walkthrough
    │   ├── OperationalGuideModal.tsx   # Scenario Playbooks, Glossary & Controls Guide
    │   └── ArchitectureModal.tsx       # System Design & Tradeoffs dialog
    └── tests/                          # Vitest suite (17 tests)
        ├── pathfinding.test.ts
        ├── simulation.test.ts
        ├── wms.test.ts
        ├── chaos.test.ts
        └── helpContent.test.ts
```

---

## 8. Local Development & Automated Verification

### Prerequisites
* **Node.js** `20+` (verified on `v22.18.0`) and **npm** `10+`

### Run Locally
```bash
# 1. Install dependencies
npm install

# 2. Start the Vite dev server (opens at http://localhost:5173)
npm run dev
```

### Run Tests, Typecheck & Production Build
```bash
# Run all 5 Vitest suites (17 tests)
npm test

# Strict TypeScript check
npm run typecheck

# Typecheck + production bundle into dist/
npm run build

# Preview the production bundle locally
npm run preview
```

### Automated Test Coverage
* [`src/tests/pathfinding.test.ts`](src/tests/pathfinding.test.ts) — Verifies shortest-path routing around racks, unreachable-cell handling, and congestion weight avoidance.
* [`src/tests/simulation.test.ts`](src/tests/simulation.test.ts) — Verifies all 120 rack bins and 4 pack stations are reachable and stepping 120 simulated seconds ships orders with valid worker bounds.
* [`src/tests/wms.test.ts`](src/tests/wms.test.ts) — Verifies `FIFO` vs `FEFO` vs `NEAREST` selection, `Auto-Reslot (ABC)` travel reduction & `Simulate Drift`, all 4 picking strategies (`SINGLE`, `BATCH`, `WAVE`, `ZONE`), and `S-Shape` / `Congestion A*` routing.
* [`src/tests/chaos.test.ts`](src/tests/chaos.test.ts) — Verifies aisle blockage + `dynamicRerouting` recovery, Ghost Stock + `idempotentRetryDlq` ON/OFF DLQ behavior, `DOCK-1` delay staging & flush, and 60s stability across all 3 scenarios.
* [`src/tests/helpContent.test.ts`](src/tests/helpContent.test.ts) — Verifies all 5 onboarding tour steps, scenario playbooks, tooltip copy, and WMS/Chaos glossary categories.

---

## 9. Free `$0/month` Deployment on Vercel

This repository is preconfigured with [`vercel.json`](vercel.json) for instant static SPA deployment on Vercel's free tier (no environment variables, database, or paid API keys required):

1. Push the repository to **GitHub** (`git add . && git commit -m "feat: Oscorp Logistics Warehouse Digital Twin" && git push`).
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. Keep the auto-detected settings (`Framework: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy** — your live portfolio link will load in `<1s` worldwide with zero cold starts.
