# Oscorp Logistics — Multi-Domain Logistics Operations Simulator & Digital Twin

> An interactive **Ocean-to-Doorstep Logistics Operations Simulator & Real-Time Digital Twin** combining two complete domains in a **Clean Light Enterprise SaaS** UI: **Warehouse Fulfillment (WMS at `/play`)** and **Container Port Terminal (TOS at `/port`)**. Features a **Combined-First Dual-Preview Homepage (`/`)**, **Fixed-Viewport Control Towers with Collapsible HUDs**, **10-Mission Warehouse & 6-Mission Port Campaigns**, **Dual A vs. B Seeded Comparison Modes**, **Plain-English Animated Visual Guides**, and **60fps Offscreen-Cached HiDPI Canvases**. Runs **100% client-side** with zero backend setup.

[![Version 1.6.0](https://img.shields.io/badge/Version-1.6.0-2563EB?style=flat-square)](package.json)
[![React 19](https://img.shields.io/badge/React-19-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-85_Passing-059669?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

**Live Demo:** [`oscorp-logistics.vercel.app`](https://oscorp-logistics.vercel.app) · **Author:** Saidur Rahman Sujon ([sr-sujon.com](https://sr-sujon.com)) · Author of [*Architecting for Scale & Chaos*](https://sujoncyb.gumroad.com/l/the-solution-architects-handbook)

### At a Glance
* **Two Complete Logistics Domains (Ocean-to-Doorstep):**
  * **Category 1 — Warehouse Fulfillment (WMS · `/play`):** `48 × 28` floorplan across **5 layouts** (`120–192` lot-tracked bins), **8 Staging Slots**, **Motorized Conveyor Belts**, **16–21 mixed fleet units**, **M0 Guided Practice + 10-Mission Campaign**, **Autopilot/Manual Sandbox**, and **Dual A vs. B Compare**.
  * **Category 2 — Container Port Terminal (TOS · `/port`) *(Upgraded in v1.6.0)*:** `56 × 36` multi-lane maritime terminal across **4 layouts** (including active **Intermodal Rail** & **5-tier Automated RMG / AGV**), **Two-Lane Collision-Free Shipping Channel**, **4-Lane Quay Apron Highway & Central Tractor Staging Bay**, **3D Vertical LIFO Container Stacking & Rehandle Physics**, **Synchronized STS & Smooth RTG/RMG Gantries**, **Physical Export Hauling & True Dual-Cycling**, **6-Mission Campaign (`P01–P06`)**, and **Port Dual A vs. B Compare**.
* **Combined-First Dual-Preview Homepage (`/`):** First-time visitors immediately see **both domains side by side** in the unified welcome Hero—ordered naturally along the supply chain from **`01` Container Port Terminal (TOS)** on the left to **`02` Warehouse Fulfillment (WMS)** on the right (with a desktop flow arrow)—with polished ship-to-doorstep welcome copy, live animated SVG previews (cab-first clockwise **`HeroPortPreview`** & **`HeroLogisticsPreview`**), completion badges (`Y/6` & `X/10`), and quick launchers, followed by an interactive **`#domain-details`** deep-dive switching between each domain's End-to-End flow, Campaign map, and *Behind the Operations* architecture view.
* **Beginner-Friendly Animated Visual Guides (Both Domains):**
  * **Warehouse Basics:** **7 animated SVG lessons** (`Learn the Basics` + first tab in `Ops Guide`) covering Receiving, Restock, ABC Slotting, Picking, Packing & Belts, Shipping Cutoffs, and Charging/Fixes.
  * **Container Port Operations Guide (5 Tabs):** **10 animated 3-phase SVG lessons** (`Berthing`, `STS Quay Cranes`, `Road Haulage`, `3D Stacks & Rehandles`, `Dual-Cycling`, `Reefers/Hazmat/Customs EDI`, `Gatehouse OCR & Rail`, plus real-world **Stowage/VGM/Twistlocks**, **Transshipment & Empty Depots**, and **EIR/VACIS/Demurrage vs. Detention**), a **12-operation Full Port Lifecycle Blueprint** (`LIVE IN SIM` vs. `REAL-WORLD OPS`), a **13-entry Visual Machines & Cargo Field Guide** (incl. Straddle Carrier, Reach Stacker & OOG), **3 Scenario Playbooks**, and a **31-term searchable Glossary + Shortcuts cheatsheet**.
* **High-Performance 60fps UI/UX Architecture (`v1.5.0`):**
  * **Offscreen static & yard-stack layer caching** (`stacksCanvasRef` + `lastRenderedTickRef` dedupe) + **`ResizeObserver`** (zero forced synchronous layouts in `rAF`) on **both** `WarehouseCanvas` and `PortCanvas`.
  * **60Hz fixed-step Port simulation loop** (`PortPlayPage`) with `skipMetrics` inside substeps and throttled `0.4s` metrics/React HUD snapshots.
  * **Zero-re-render GPU hover tooltips** positioned via `translate3d` refs directly inside `pointermove`.
  * **Pause & background-tab rendering** (`isPlaying`, `document.hidden`, `dirtyRef`), **adaptive Dual-Compare DPR** (`maxDpr={1.5}`), and **`React.memo`** across all 8 Control Tower HUD panels with stabilized callbacks and solid `bg-white` surfaces (no `backdrop-blur` readbacks over live 60fps canvases).
  * **Decoupled lightweight mission catalogs** ([`missionCatalog.ts`](src/data/missionCatalog.ts) & [`portMissionCatalog.ts`](src/data/portMissionCatalog.ts)) keeping both simulation engines strictly inside lazy route chunks—keeping the initial entry bundle lean at **`300.54 kB` (`88.30 kB` gzip)** (down from `436.08 kB` / `126.35 kB` gzip).
  * **Viewport-aware SVG animation pausing** ([`useInView.ts`](src/utils/useInView.ts)) pauses off-screen Homepage SVG animations automatically.
  * **Unified One-Page Web Manual (`/manual`):** Lazy-loaded, searchable, **Print/Save-PDF ready** handbook covering **both** domains end to end—**22 lifecycle operations** (`12` Port TOS + `10` WMS), **17 step-by-step concepts**, **21 inline-SVG equipment & cargo cards**, **9 layouts**, **6 scenario playbooks**, **16 campaign missions**, **`45` glossary terms**, shortcuts, and enterprise architecture—linked directly from the Homepage navbar and both simulator Guide modals (`?section=port|warehouse`).

<details open>
<summary><strong>Table of Contents</strong></summary>

1. [Executive Overview & Multi-Domain Pages](#1-executive-overview--multi-domain-pages)
2. [Category 1: Warehouse Fulfillment (WMS · `/play`)](#2-category-1-warehouse-fulfillment-wms--play)
3. [Category 2: Container Port Terminal (TOS · `/port`)](#3-category-2-container-port-terminal-tos--port)
4. [System Architecture & Production Enterprise Mapping](#4-system-architecture--production-enterprise-mapping)
5. [Tech Stack & Project Structure](#5-tech-stack--project-structure)
6. [Local Development & Automated Verification](#6-local-development--automated-verification)

</details>

---

## 1. Executive Overview & Multi-Domain Pages

Most logistics portfolio projects stop at static CRUD dashboards. **Oscorp Logistics** simulates both halves of modern global supply chains—**maritime container terminals** and **high-velocity fulfillment warehouses**—teaching operational trade-offs and distributed-systems resilience at 60fps:

| Route | Purpose | Key Features |
| :--- | :--- | :--- |
| **`/`** (or `/?category=warehouse`) | **Combined-First Homepage** | Unified Ocean-to-Doorstep Hero displaying **01 Container Port (TOS)** left → **02 Warehouse (WMS)** right (defaulting to Port on `/`), plus `#domain-details` deep-dive switcher, independent `localStorage` progress (`oscorp_port_campaign_progress_v1` & `oscorp_campaign_progress_v1`), Reset Progress, and passcode-gated Unlock All |
| **`/manual`** (or `/manual?section=port\|warehouse`) | **One-Page Web Manual** | Single-source-of-truth handbook covering all Port TOS & Warehouse WMS basics, 22 lifecycle operations, 21 machines/cargo, 45 glossary terms, live search, sticky TOC & Print/PDF export |
| **`/play?mission=1..10`** | **Warehouse Campaign** | Timed escalating shifts (`90s → 300s`), progressive WMS/Chaos unlocks, map-only clickable action popups, `5s–9s` incident repair cooldowns, and `MissionDebriefModal` |
| **`/play?mode=practice`** | **Guided Practice (`M0`)** | Untimed 10-step walkthrough with translucent-white spotlight coachmarks (4 HUD Tour steps + 6 Hands-On shift steps) |
| **`/play?mode=sandbox`** | **Warehouse Sandbox** | Unrestricted control tower with **`Autopilot` | `Manual`** mode, 3 scenarios, 5 layouts, and full Chaos injectors |
| **`/play?mode=compare`** | **Warehouse Dual Compare** | Side-by-side Twin A vs. Twin B with deterministic seeded PRNG (`Mulberry32`), 4 presets, `Fast-Run +60s`, 6-perspective verdict, and CSV/JSON export |
| **`/port?mission=1..6`** | **Container Port Campaign** | Timed maritime shifts (`90s → 240s`), progressive TOS/Chaos unlocks, anti-AFK manual berthing/dispatch & incident recovery, and `PortMissionDebriefModal` |
| **`/port?mode=sandbox`** | **Container Port Sandbox** | Unrestricted TOS control tower with **`Autopilot` | `Manual`** mode, 3 scenarios (`Baseline`, `Peak Season`, `Typhoon Drill`), 4 terminal layouts, and Yard Grooming / Scramble |
| **`/port?mode=compare`** | **Port Dual Compare** | Side-by-side Terminal A vs. Terminal B running deterministically from the same seed with 4 presets, shared fault buttons (`Wind`, `Crane`, `EDI`, `3× Surge`), `Fast-Run +60s`, 6-perspective verdict, and CSV/JSON export |

---

## 2. Category 1: Warehouse Fulfillment (WMS · `/play`)

Built on a **`48 × 28` logical grid** (`2.0m / cell` = `96m × 56m`) in [`src/engine/layout.ts`](src/engine/layout.ts):

* **Physical Inbound, Staging, Conveyors & Outbound Trucks:** West Yard `SUPPLY_SEMI` trucks unload onto dock aprons where **Receiving `EPJ` Operators** haul pallets into **`8` Temporary Staging Slots (`STG-1..8`)**, **Putaway Reach Forklifts (`FORKLIFT`)** restock low rack bins, packed orders ride animated **Outfeed & Sortation Conveyor Belts (`x = 39`)**, and **Outbound Dock Loaders (`LDR`)** load `EXPRESS_VAN`, `GROUND_BOX`, and `FREIGHT_SEMI` trailers.
* **WMS Physics & Vehicle Realism:** Rear **trailer doors dock flush** against loading bay bumpers with cab windshields & headlights facing the road; **single-lane dock headway (`3.2` cells)** prevents replacement trucks from overlapping departing semis; **oriented MHE/AMR/Picker vectors** rotate smoothly along `headingRad` with bounded **right-hand passing offsets (`±0.18` cells)** and trailing speed dampening (`0.8×`); and **conveyor belts freeze & space parcels (`0.6` cells)** cleanly during `NETWORK_OUTAGE`.
* **5 Warehouse Topologies:**

| Layout ID | Rack Bins | Inbound / Pack / Outbound | Fleet | Architectural Challenge |
| :--- | :---: | :---: | :---: | :--- |
| **`CLASSIC`** | `120` | `2 / 4 / 3` | `16` (`6` Pickers, `4` AMRs, `2` EPJ, `2` Forklifts, `2` Loaders) | Open linear cross-aisles for core slotting, staging, conveyor & truck flow |
| **`NARROW_AISLE`** | `168` | `2 / 4 / 3` | `16` (`6` Pickers, `4` AMRs, `2` EPJ, `2` Forklifts, `2` Loaders) | Tight 1-cell vertical corridors → rewards `Batch` & `Congestion A*` |
| **`SPLIT_WING`** | `120` | `2 / 4 / 3` | `18` (`7` Pickers, `5` AMRs, `2` EPJ, `2` Forklifts, `2` Loaders) | Central structural wall with 2 bridge passes → rewards `Zone` & `Wave` |
| **`CROSS_DOCK`** | `120` | `3 / 4 / 4` | `19` (`7` Pickers, `5` AMRs, `2` EPJ, `2` Forklifts, `3` Loaders) | Wide 6-row Express highway for rapid conveyor sortation & truck turnaround |
| **`MEGA_HUB`** | `192` | `3 / 5 / 4` | `21` (`8` Pickers, `6` AMRs, `2` EPJ, `2` Forklifts, `3` Loaders) | 3-tier high-bay mega hub under multi-fault stress |

* **WMS Controls:** **Single / Batch / Wave / Zone** picking, **FIFO / FEFO / Nearest** allocation, **A\* / Congestion A\* / S-Shape** routing, and **Auto-Reslot (ABC)** velocity optimization with exact travel-savings `%` report.
* **5 Chaos Faults & 3 Guardrails:** Aisle Blockage, Ghost Stock (`25%`), Scanner/WMS API Latency (`+2200ms`), `DOCK-1` Express Delay, Flash Sale `3×` Surge — protected by **Dynamic Congestion Re-routing**, **Idempotent Retry + DLQ**, and **Wave Backpressure**.
* **10-Mission Progressive Campaign (`M01–M10`):**

| # | Mission | Tier | Shift | Layout | Key Objectives & Challenges |
| :-: | :--- | :--- | :-: | :--- | :--- |
| **1** | **Morning Opening** | Easy | `90s` | `CLASSIC` | Ship `10` orders, `Auto-Reslot (ABC)`, restock `2` low bins, SLA `≥ 92%` |
| **2** | **Receiving Rush** | Easy | `110s` | `CLASSIC` | Low stock + auto-refill OFF + `Print Error`; ship `15`, unload `2` semis, restock `3` bins, SLA `≥ 92%` |
| **3** | **Freshness First** | Easy+ | `130s` | `NARROW_AISLE` | `Print Error`; ship `20` using `FEFO` & `Batch`, dispatch `2` outbound trucks, SLA `≥ 90%` |
| **4** | **Congestion Control** | Medium | `150s` | `NARROW_AISLE` | `Pack 2 Jam` + `RF Scanner Fault`; ship `28` with `Congestion A*`, Avg Travel `≤ 80m`, SLA `≥ 90%` |
| **5** | **Split-Wing Sync** | Medium | `170s` | `SPLIT_WING` | `Print Error` + `RF Fault`; ship `34` with `Zone` picking, restock `3` bins, dispatch `3` trucks, SLA `≥ 88%` |
| **6** | **Carrier Cutoffs** | Medium+ | `190s` | `SPLIT_WING` | `Network Outage / CALL INFRA`; ship `42` with `Wave` picking, dispatch `4` trucks, SLA `≥ 88%` |
| **7** | **Black Friday 3x** | Hard | `210s` | `CROSS_DOCK` | `3x` Flash Sale + `Pack 3 Jam` + `Print Error`; ship `58`, `Wave Backpressure`, SLA `≥ 85%` |
| **8** | **Forklift Spill & Lag** | Hard | `230s` | `CROSS_DOCK` | Dual aisle hazards + `Network Outage`; ship `54`, `0` blocked, dispatch `4` trucks, SLA `≥ 85%` |
| **9** | **Ghost Stock Storm** | Very Hard | `260s` | `MEGA_HUB` | `25%` Ghost Stock + `DOCK-1` hold + `Print Error` + `Network Outage`; ship `68`, `0` DLQ, SLA `≥ 82%` |
| **10** | **Peak Shift Architect** | Boss | `300s` | `MEGA_HUB` | Full multi-wave storm; ship `95`, `Auto-Reslot`, `0` DLQ, clear jams, SLA `≥ 85%` |

---

## 3. Category 2: Container Port Terminal (TOS · `/port`)

Built on an isolated, framework-agnostic **`56 × 36` logical grid** inside `src/engine/port/` and rendered with recognizable vector vehicle/crane art in [`src/components/port/PortCanvas.tsx`](src/components/port/PortCanvas.tsx):

### Physics Realism, Deadlock Freedom & Visual Clarity
* **Acyclic Two-Lane Shipping Channel (Zero Deadlocks):** Separates the **Outer Fairway (`FAIRWAY_Y = 1.7`, committed north of `3.55`, one-way east)** from recessed **Berth Pockets (`BERTH_POCKET_Y = 5.9`)** with a hold line (`3.55–4.05`). Vessels follow a 5-phase lifecycle (**`APPROACHING` → `DOCKING` → `BERTHED` → `UNDOCKING` → `DEPARTING`**) with a DAG right-of-way guarantee: undocking ships yield *only* south of `3.55` (with extra `+4.2` upstream clearance for oncoming traffic) and commit uninterrupted once cleared, while Eastbound fairway ships never stop for holding ships—eliminating staggered dual/triple dispatch freezes.
* **Disjoint Cargo-Deck STS Cranes & Synchronized Under-Crane Handoff:** Each berth partitions its vessel's container-bay deck span (clearing both stern bridge and bow taper) into non-overlapping per-crane rail zones with physical bumper separation (`STS_MIN_SEPARATION = 2.0`), deterministic phase-based trolley animation, and subtle bay repositioning. STS cranes **wait** until an assigned tractor physically arrives in `WAITING_CRANE` underneath the spreader before discharging, support **physical `EXPORT_HAUL` (`Yard → RTG/RMG → Tractor → STS → Vessel`)** and **true Dual-Cycling**, keep working through the `18s` cutoff dispatch alert, and conserve 100% of in-flight containers across crane faults or vessel departures.
* **Smooth Non-Teleporting RTG/RMG & Landside Lifting Cranes:** Yard gantries roll realistically along block rails (`2.2` cells/s RTG, `3.4` cells/s RMG) to pre-position for approaching tractors (`WAITING_YARD_CRANE`). On the landside, a synchronized **Intermodal Rail Gantry (`RAIL-RMG`)** loads flatbed railcars from `WAITING_RAIL_CRANE` tractors, while disjoint **Landside Reach Stackers (`RS-1` / `RS-2`)** extend telescopic booms to load/unload gatehouse drayage semi-trucks (`YARD_TRANSFER`).
* **Multi-Lane Roads, Distanced Staging Bay & Smooth Steering:** `buildOrthogonalRoadPath` routes **ITVs (`2.8` cells/s)** and **AGVs (`3.4` cells/s)** from the distanced central **Tractor Staging Bay (`TRACTOR_STANDBY_Y = 20.3`)** across a **dedicated Crane Loading Bay (`9.7`)**, **4-Lane Quay Apron Highway** (express/local per direction, double-amber centerline), **wide perimeter ring roads & interior cross-avenues** (`±0.55` inner / `±1.1` express lanes), and **2-Lane Rail Apron** (`26.75` / `27.55`)—with `lerpAngle` smooth steering (`renderHeadingRad`), `0.62×` corner deceleration, polite yielding (`2.4s` watchdog), and exact wait-graph cycle breaking. `GATE_OUT` drayage trucks yield cleanly at the highway merge band; Customs EDI DLQ retry unblocks **both** `DROP_EXPORT` and `PICKUP_IMPORT` trucks; and rail-bound tractors automatically **re-stack export boxes** if the train departs mid-haul.
* **Recognizable Fleet & Cargo Art + Collapsible Legend:**
  * **Container Ships:** Tapered bulbous bow, red waterline trim, white aft bridge + cyan windows + funnel, corrugated deck bays, mooring lines when berthed, animated wake trails when moving, and **high-contrast dark navy pill labels**.
  * **STS Quay Cranes:** Lattice truss cantilever booms riding quay rail bogies with moving spreader trolleys and carried corrugated boxes.
  * **RTG / RMG Yard Gantries:** Straddling H-frame portals with rubber tires (amber `RTG`) or steel rail bogies (indigo `RMG`) and animated vertical hoists.
  * **Oriented ITVs, AGVs, Drayage Semi-Trucks & Intermodal Rail Train:** White-cab ITVs with beacons, indigo autonomous AGVs with yellow corner lidar sensors, articulated semi-trucks turning cleanly through OCR gate booths (`G1–G5`), and coupled flatbed railcars with TEU counters.
  * **Cargo Markers & On-Canvas Legend:** Corrugated stacks displaying vertical height (`T1–T5`), **`*`** for frozen **Reefers (`-18°C`)**, **`!`** for segregated **Hazmat**, and a collapsible bottom-right **Terminal Legend**.

### The 4 Container Terminal Topologies
| Layout ID | Berths / STS | Yard Blocks | Max Tiers | Yard Fleet | Intermodal Rail |
| :--- | :---: | :---: | :---: | :--- | :---: |
| **`FEEDER_PORT`** | `2 / 4` | `4` | `4` | `4` RTGs, `6` ITVs, `3` Gate Lanes | — |
| **`DEEPWATER_HUB`** | `3 / 6` | `6` | `4` | `6` RTGs, `9` ITVs, `4` Gate Lanes | — |
| **`INTERMODAL_GATEWAY`** | `2 / 4` | `5` | `4` | `5` RTGs, `7` ITVs, `4` Gate Lanes | Active |
| **`AUTOMATED_RMG`** | `3 / 6` | `6` | `5` | `6` RMGs, `9` fast AGVs, `5` Gate Lanes | Active |

### TOS Operational Controls & 3D Stacking Physics
* **Yard Stacking Strategies:** **`Nearest`** (fast drop, high rehandle risk), **`Segregated`** (isolates `Import`, `Export`, `Reefer`, `Hazmat`), and **`Departure-Aware`** (places earlier-departure containers on top to eliminate buried urgent boxes).
* **Real LIFO Rehandle Engine:** Extracting a buried container pops every container above it, relocates blockers to open stacks (conserving 100% of containers), increments `totalRehandles`, and animates the RTG/RMG gantry. **`Yard Grooming`** reorders scrambled stacks and reports exact `buriedBefore → buriedAfter` savings `%`.
* **STS Crane Dispatch & Tractor Pooling:** **`FIFO`**, **`Shortest Turnaround`**, and **`Dual-Cycling`** (pairs import discharge + export load in one crane swing!) paired with **`Dedicated`** vs. **`Pooled`** ITV/AGV dispatch.
* **5 Port Chaos Faults & 3 Self-Healing Guardrails:**

| 5 Port Fault Injectors | 3 Self-Healing Guardrails |
| :--- | :--- |
| 1. **STS Crane Fault** (`6s` manual repair cooldown) | **Dynamic Crane & ITV Rebalancing** (softens wind penalty & covers faulted berths) |
| 2. **High Wind Berth Alert** (slows quay crane cycles) | **Idempotent Customs EDI Retry + DLQ** (replays failed customs clearances safely) |
| 3. **Customs EDI Outage** (queues clearances into DLQ) | **TAS Gate Backpressure** (Truck Appointment System caps concurrent gate trucks) |
| 4. **Reefer Power Trip** (temps climb toward `> -14°C` breach) | **Live Vertical Tier Stack Inspector** + **`Retry Pending` DLQ flush** |
| 5. **Drayage Gate Surge (`3×`)** (floods OCR gatehouse lanes) | **Domain Event Bus** + **KPI Sparklines** |

### 6-Mission Progressive Port Campaign (`P01–P06`)
| Code | Mission | Tier | Shift | Layout | Key Objectives & Challenges |
| :-: | :--- | :--- | :-: | :--- | :--- |
| **P01** | **First Vessel Call** | Easy | `110s` | `FEEDER_PORT` | Berth & turn `≥ 1` ship, `≥ 16 TEU`, clear Wind Gust, Berth SLA `≥ 85%` |
| **P02** | **The Rehandle Trap** | Easy+ | `130s` | `FEEDER_PORT` | Scrambled yard; run `Yard Grooming`, repair Crane Fault, turn `≥ 1` ship, `≥ 18 TEU`, Rehandle `≤ 18%` |
| **P03** | **Dual-Cycle Express** | Medium | `155s` | `DEEPWATER_HUB` | Enable `Dual-Cycling` & `Pooled` ITVs; `≥ 2` dual-cycles, turn `≥ 1` ship, `≥ 24 TEU`, clear Wind, SLA `≥ 85%` |
| **P04** | **Cold Chain & Customs** | Hard | `175s` | `DEEPWATER_HUB` | Scripted `Reefer Power Trip` + `EDI Outage`; turn `≥ 1` ship, resolve `≥ 2` incidents, `0` DLQ, Reefer SLA `≥ 85%` |
| **P05** | **Intermodal Gridlock** | Very Hard | `200s` | `INTERMODAL_GATEWAY` | `3×` surge + `STS Crane Fault` + Wind; repair crane, turn `≥ 1` ship, load `≥ 4 TEU` rail, Truck Turn `≤ 35s` |
| **P06** | **Typhoon Mega-Call** | Boss | `240s` | `AUTOMATED_RMG` | Wind + Crane Fault + EDI Outage + Reefer Trip + `3×` Surge; turn `≥ 2` ships, `≥ 36 TEU`, `≥ 3` resolved, Rehandle `≤ 20%` & `0` DLQ |

### Beginner-Friendly Port Guide (5 Tabs + 10 Animated Lessons)
* **`Port Guide` Modal (`PortOperationalGuideModal.tsx`):** Accessible inside `/port` with 5 lazy-loaded tabs clearly tagging **`LIVE IN SIM`** vs. **`REAL-WORLD OPS`**:
  1. **Visual Basics (10 Animated Lessons):** *Parking Giant Ships Safely*, *Lifting Steel Boxes Off the Ship*, *Driving Boxes Along Painted Roads*, *Stacking High Without Burying Urgent Boxes*, *Working Both Ways in One Swing*, *Frozen Cargo, Hazmat & Customs Checks*, *Leaving by Truck or Freight Train*, *Balancing Ship Weight & Locking Boxes* (`VGM/BAPLIE/Twistlocks`), *Ship-to-Ship Hub Transfers & Empty Boxes* (`Transshipment & Empty Depots`), and *Gate Damage Checks, X-Rays & Overtime Fees* (`EIR/VACIS/Demurrage vs. Detention`).
  2. **Full Port Lifecycle (12 Ops):** Filterable end-to-end maritime blueprint spanning **Waterside & Berth**, **Quay & Stowage**, **Yard & Special Cargo**, and **Gate, Customs & Commercial** with EDI code chips (`BAPLIE`, `COPARN`, `CODECO`, `VGM`, `EIR`), owner roles, and deep-links to animated lessons.
  3. **Meet the Machines & Cargo (13 Entries):** Visual field guide with mini inline SVG illustrations for all 10 simulated machines/containers plus real-world **Straddle Carrier**, **Reach Stacker**, and **OOG Flat-Rack Cargo**.
  4. **Scenario Playbooks:** Actionable guides for `Baseline`, `Peak Season`, and `Typhoon Drill` with one-click **`Launch Scenario`**.
  5. **Port Glossary & Controls:** Searchable 31-entry glossary across 5 categories (incl. `Docs & Commercial`) + keyboard shortcuts cheatsheet.

---

## 4. System Architecture & Production Enterprise Mapping

```mermaid
flowchart TD
  Router["Client Router (App.tsx): / Dual Home · /play Warehouse · /port Terminal"] --> Home["HomePage.tsx (Unified Hero + #domain-details Switcher)"]
  Home -->|Lightweight Catalogs| Cat["missionCatalog.ts & portMissionCatalog.ts (Zero Engine Imports)"]
  Router -->|Lazy Chunk| WhPlay["PlayPage.tsx & DualComparePage.tsx"]
  Router -->|Lazy Chunk| PtPlay["PortPlayPage.tsx & PortDualComparePage.tsx"]
  WhPlay --> WhEng["Warehouse Engine (src/engine/) · 30Hz Fixed Step"]
  PtPlay --> PtEng["Container Port Engine (src/engine/port/) · 30Hz Fixed Step"]
  WhEng --> WhCan["WarehouseCanvas.tsx (48x28 · Offscreen Cache + GPU Tooltip)"]
  PtEng --> PtCan["PortCanvas.tsx (56x36 · Offscreen Stack Cache + GPU Tooltip)"]
  WhEng -.-> Prng["Shared Deterministic Mulberry32 PRNG (prng.ts)"]
  PtEng -.-> Prng
```

| Digital Twin Module | Production Enterprise Equivalent | Pattern / Responsibility |
| :--- | :--- | :--- |
| `simulation.ts` & `wms.ts` | **Java Spring Boot** Fulfillment Services | Order intake, wave scheduling, picking orchestration |
| `port/tos.ts` & `YardStack` | **TOS Yard Planning** (LIFO Stack Heuristics) | Bounded vertical stacks, O(k) rehandles, grooming |
| `RackBin` & `LotBatch` | **PostgreSQL** (`SELECT FOR UPDATE SKIP LOCKED`) | Transactional FIFO/FEFO lot reservation |
| `EventStreamBar` & `dlq` | **Apache Kafka** + Dead-Letter Topics (DLT) | Domain events, Customs EDI & short-pick idempotent retries |
| `waveBackpressure` / `tasAppointmentBackpressure` | **Kubernetes** HPA / Token-Bucket Rate Limiting | Protecting downstream packing & gatehouses under `3×` surges |

---

## 5. Tech Stack & Project Structure

* **Frontend:** React 19, TypeScript 5.8 (Strict), Tailwind CSS v4, Lucide Icons
* **Simulation & Testing:** Pure TypeScript (`src/engine/` & `src/engine/port/`) + Vitest 3 (**`85` tests across `18` suites**)
* **Build Tooling:** Vite 7 (route-level & modal-level `React.lazy` code-splitting; initial entry chunk **`300.54 kB` / `88.30 kB` gzip**)

```text
oscorp-logistics/
├── index.html                                # Multi-domain SEO, Open Graph & SVG favicon
├── package.json                              # v1.6.0
├── vercel.json                               # SPA rewrite for /, /play, /port
├── src/
│   ├── App.tsx                               # Multi-domain router + lazy chunks + dual progress
│   ├── index.css                             # Warehouse + Port keyframes & .svg-anim-paused
│   ├── utils/
│   │   ├── sound.ts                          # Opt-in Web Audio UI tones (muted by default)
│   │   └── useInView.ts                      # IntersectionObserver hook to pause off-screen SVGs
│   ├── data/
│   │   ├── missionCatalog.ts                 # Lightweight Warehouse catalog (zero engine imports)
│   │   ├── portMissionCatalog.ts             # Lightweight Port catalog (zero engine imports)
│   │   ├── helpContent.ts                    # Warehouse tour, tooltips, glossary & playbooks
│   │   ├── logisticsTutorials.ts             # 7 plain-English Warehouse animated lessons
│   │   ├── portHelpContent.ts                # Port tooltips, 12-op lifecycle, 13 machines, 3 playbooks, 31-term glossary
│   │   └── portTutorials.ts                  # 10 plain-English Container Port animated lessons
│   ├── engine/
│   │   ├── prng.ts                           # Shared Mulberry32 deterministic PRNG
│   │   ├── campaignProgress.ts               # Independent Warehouse & Port localStorage keys
│   │   ├── types.ts, layout.ts, pathfinding.ts, wms.ts, chaos.ts, trucks.ts
│   │   ├── scenarios.ts, comparison.ts, practice.ts, missions.ts, simulation.ts
│   │   └── port/                             # Isolated Container Port (TOS) 30Hz engine
│   │       ├── types.ts                      # 56x36, 5-phase Vessel, Stack, Crane, ITV/AGV, Rail, DLQ
│   │       ├── layout.ts                     # 4 terminal layouts, fairway/berths, verticalAvenues
│   │       ├── tos.ts                        # LIFO rehandles, stacking heuristics, Yard Grooming
│   │       ├── chaos.ts                      # 5 port faults, incidents & Customs EDI DLQ retry
│   │       ├── simulation.ts                 # Collision-free vessels, orthogonal roads, dual-cycling
│   │       ├── scenarios.ts                  # BASELINE, PEAK_SEASON, TYPHOON_DRILL
│   │       ├── missions.ts                   # 6 progressive missions (P01-P06) & anti-AFK grading
│   │       └── comparison.ts                 # 4 A/B presets, shared faults, verdict & CSV/JSON export
│   ├── components/
│   │   ├── HomePage.tsx                      # Combined-first dual-preview Hero + #domain-details
│   │   ├── ManualPage.tsx                    # One-page Port TOS + WMS web manual (search, TOC, print/PDF)
│   │   ├── HeroLogisticsPreview.tsx          # Animated Warehouse SVG preview (in-view paused)
│   │   ├── PlayPage.tsx, DualComparePage.tsx, WarehouseCanvas.tsx
│   │   ├── TopBar.tsx, KpiStrip.tsx, LeftHudDrawer.tsx, ControlSidebar.tsx (React.memo)
│   │   ├── EventStreamBar.tsx, InfoTooltip.tsx, Sparkline.tsx, OnboardingTour.tsx
│   │   ├── MissionHudBar.tsx, MissionDebriefModal.tsx, MissionDemoModal.tsx
│   │   ├── LogisticsTutorialsPanel.tsx, LogisticsTutorialsModal.tsx
│   │   ├── OperationalGuideModal.tsx, ArchitectureModal.tsx
│   │   ├── PracticeCoachBar.tsx, PracticeSpotlightOverlay.tsx, ComparisonAnalyticsPanel.tsx
│   │   └── port/                             # Container Port Terminal (TOS) UI
│   │       ├── HeroPortPreview.tsx           # Animated cab-first clockwise Port SVG preview (in-view paused)
│   │       ├── PortCanvas.tsx                # 60fps offscreen-cached canvas, vector fleet & legend
│   │       ├── PortPlayPage.tsx              # Fixed-viewport TOS Control Tower & shortcuts
│   │       ├── PortDualComparePage.tsx       # Side-by-side Terminal A vs B benchmark
│   │       ├── PortTopBar.tsx, PortKpiStrip.tsx, PortLeftHudDrawer.tsx, PortControlSidebar.tsx (React.memo)
│   │       ├── PortMissionHudBar.tsx         # Top-left Mission Objectives & timer panel + debrief modal
│   │       ├── PortTutorialsPanel.tsx        # 10 interactive 3-phase animated SVG Port lessons
│   │       ├── PortTutorialsModal.tsx        # Modal wrapper for Homepage Port Basics
│   │       └── PortOperationalGuideModal.tsx # 5-tab Port Guide (Basics, Lifecycle, Machines, Playbooks, Glossary)
│   └── tests/                                # Vitest suite (18 files, 85 tests)
│       ├── pathfinding.test.ts, simulation.test.ts, wms.test.ts, chaos.test.ts
│       ├── trucks.test.ts, wmsPhysics.test.ts, missions.test.ts, comparison.test.ts
│       ├── practice.test.ts, helpContent.test.ts, catalogSync.test.ts
│       └── port/
│           ├── portSimulation.test.ts        # 4 layouts (56x36), 120s flow, zero ship overlap & road-only ITVs
│           ├── portDeadlocks.test.ts         # Fairway, STS deck bounds/bumpers, smooth RTG, export haul, DLQ & rail
│           ├── portTos.test.ts               # Rehandles, conservation, Grooming, dual-cycling
│           ├── portChaos.test.ts             # Crane faults, EDI DLQ, reefer cooling, 3 scenarios
│           ├── portMissions.test.ts          # 6 missions, AFK=0, scripted incidents
│           ├── portComparison.test.ts        # Seeded PRNG parity, 4 presets, CSV/JSON export
│           ├── portHelpContent.test.ts       # 10 lessons, 12 lifecycle ops, 13 machines, 3 playbooks, 31 glossary items
│           └── missionHelper.ts
```

---

## 6. Local Development & Automated Verification

```bash
# Install dependencies & launch dev server (http://localhost:5173)
npm install
npm run dev

# Run all 18 Vitest suites (78 tests)
npm test

# Strict TypeScript check & production Vite build
npm run typecheck
npm run build
npm run preview
```

### Automated Test Coverage (`18` Suites · `78` Tests)
* **Warehouse Core & UI (`11` suites):** `pathfinding.test.ts`, `simulation.test.ts` (all 5 layouts, reachability, conveyors, staging, cooldowns), `wms.test.ts`, `chaos.test.ts`, `trucks.test.ts`, [`wmsPhysics.test.ts`](src/tests/wmsPhysics.test.ts) (180s collision-free truck headway, zero rack/wall clipping & bounded lane offsets across all 5 layouts, finite `headingRad`, and conveyor `NETWORK_OUTAGE` pause/resume), `missions.test.ts` (10 missions, AFK=0, locks/caps, passing grades), `comparison.test.ts`, `practice.test.ts`, `helpContent.test.ts`, and `catalogSync.test.ts` (verifying lightweight catalogs stay 1-to-1 with both engines' mission definitions & layout names).
* **Container Port TOS (`7` suites in `src/tests/port/`):**
  * [`portSimulation.test.ts`](src/tests/port/portSimulation.test.ts) — Validates all 4 layouts (`52×31`), 120s ship/truck/rail flow, **zero vessel hull overlap over 180s** (2-berth & 3-berth), **zero tractor-over-stack collisions over 180s**, and clean initial stack seeding (`baseline` vs. `scrambleYard`).
  * [`portDeadlocks.test.ts`](src/tests/port/portDeadlocks.test.ts) — Stress-tests **staggered dual/triple vessel dispatches** (`0s–3s` offsets, zero overlap & 100% exit), **approaching vs. undocking fairway crossings**, **STS crane cutoff continuity & mid-cycle fault container conservation**, **`PICKUP_IMPORT` DLQ recovery & 3× Drayage Surge merge safety**, and **mid-haul rail departure container conservation**.
  * [`portTos.test.ts`](src/tests/port/portTos.test.ts) — LIFO rehandle counting with container conservation, `Yard Grooming` reduction of buried urgent boxes, and `DUAL_CYCLING` + `POOLED` execution.
  * [`portChaos.test.ts`](src/tests/port/portChaos.test.ts) — STS crane fault/repair cooldown, Customs EDI DLQ routing & recovery, reefer warming/cooling curve, and 60s zero-`NaN` stability across all 3 scenarios.
  * [`portMissions.test.ts`](src/tests/port/portMissions.test.ts) — Strictly increasing durations (`90s → 240s`), AFK score `0`, and scripted incidents across `P04–P06`.
  * [`portComparison.test.ts`](src/tests/port/portComparison.test.ts) — Deterministic seeded PRNG parity, 4 presets, 6-perspective verdicts, and CSV/JSON exports.
  * [`portHelpContent.test.ts`](src/tests/port/portHelpContent.test.ts) — Validates all 10 animated lessons, 12 end-to-end lifecycle operations, 13 machine field-guide entries, 3 playbooks, and 31 glossary entries across 5 categories.
