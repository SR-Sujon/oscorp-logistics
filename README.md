# Oscorp Logistics — Multi-Domain Logistics Operations Simulator & Digital Twin

> An interactive **Sea · Air · Doorstep Logistics Operations Simulator & Real-Time Digital Twin** uniting three complete logistics domains in a **Clean Light Enterprise SaaS** UI: **Container Port Terminal (TOS at `/port`)**, **International Air Cargo Terminal (CMS at `/air`)**, and **Warehouse Fulfillment (WMS at `/play`)**. Features a **Unified Serial-Showcase Homepage (`/`)**, **Fixed-Viewport Control Towers with Collapsible HUDs**, **6-Mission Port, 6-Mission Air Cargo & 10-Mission Warehouse Campaigns**, **Dual A vs. B Seeded Comparison Modes**, **Procedural Web Audio Airport Soundscape & Synced ATC/Pilot VHF Radio**, **Plain-English Animated Visual Guides**, and **60fps Offscreen-Cached HiDPI Canvases**. Runs **100% client-side** with zero backend setup.

[![Version 1.7.0](https://img.shields.io/badge/Version-1.7.0-2563EB?style=flat-square)](package.json)
[![React 19](https://img.shields.io/badge/React-19-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-101_Passing-059669?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

**Live Demo:** [`oscorp-logistics.vercel.app`](https://oscorp-logistics.vercel.app) · **Author:** Saidur Rahman Sujon ([sr-sujon.com](https://sr-sujon.com)) · Author of [*Architecting for Scale & Chaos*](https://sujoncyb.gumroad.com/l/the-solution-architects-handbook)

### At a Glance
* **Three Complete Logistics Domains (Sea · Air · Doorstep):**
  * **Domain 01 — Container Port Terminal (TOS · `/port`):** `56 × 36` multi-lane maritime terminal across **4 layouts** (including active **Intermodal Rail** & **5-tier Automated RMG / AGV**), **Two-Lane Collision-Free Shipping Channel**, **4-Lane Quay Apron Highway & Central Tractor Staging Bay**, **3D Vertical LIFO Container Stacking & Rehandle Physics**, **Synchronized STS & Smooth RTG/RMG Gantries**, **Physical Export Hauling & True Dual-Cycling**, **6-Mission Campaign (`P01–P06`)**, and **Port Dual A vs. B Compare**.
  * **Domain 02 — International Air Cargo Terminal (CMS · `/air`) *(New in v1.7.0)*:** `80 × 78` L-shaped dual-hall international airport cargo hub (**Hall A `CTB-1`** + **Hall B Express Annex `CTB-2`**) across **4 layouts**, **3-Lane International Airfield** (`09L` Landing → East 180° U-Turn Pad → `Taxiway Bravo` Westbound Return → `09R` Takeoff with 2.5D angled descent/climb-out & live **ATC Runway Status Signals**), **Heavy Widebody Manifests (`10–20` ULDs/flight)**, **1 Dedicated `DT-*` Electric GSE Tug per Loader** across a **5-Lane Airside GSE Highway**, **Automated ETV ULD Racks (`CEIV Pharma +4°C`, `DGR/VAL`, `General`, `Export SPX`)**, **BUP Breakdown/Build-Up & Dual-View X-Ray / ETD Security**, **2-Lane Indoor MHE Forklift Corridor**, **4-Lane Landside Truck Highway**, **Procedural Airport Soundscape + Synced Natural-Voice ATC/Pilot VHF Radio**, **6-Mission Campaign (`A01–A06`)**, and **Air Dual A vs. B Compare**.
  * **Domain 03 — Warehouse Fulfillment (WMS · `/play`):** `48 × 28` floorplan across **5 layouts** (`120–192` lot-tracked bins), **8 Staging Slots**, **Motorized Conveyor Belts**, **16–21 mixed fleet units**, **M0 Guided Practice + 10-Mission Campaign**, **Autopilot/Manual Sandbox**, and **Dual A vs. B Compare**.
* **Unified Serial-Showcase Homepage (`/`):** Visitors see all three domains in synchronized full-width horizontal cards ordered naturally along the global supply chain—**`01` Container Port Terminal (TOS)** → **`02` International Air Cargo Terminal (CMS)** → **`03` Warehouse Fulfillment (WMS)**—with matching 4-metric live preview footers (**`HeroPortPreview`**, **`HeroAirCargoPreview`**, **`HeroLogisticsPreview`**), independent campaign progress badges (`Y/6`, `Z/6`, `X/10`), and an interactive **`#domain-details`** deep-dive switching between End-to-End Flow, Campaign Shift Maps, and *Behind the Operations* architecture across all 3 domains.
* **Beginner-Friendly Animated Visual Guides (All Three Domains):**
  * **Container Port Guide (5 Tabs):** **10 animated 3-phase SVG lessons**, **12-op Full Port Lifecycle**, **13 Visual Machines & Cargo**, **3 Scenario Playbooks**, and **31-term Glossary**.
  * **Air Cargo Guide (5 Tabs):** **8 interactive lessons** (Widebody Turnaround, MDL/LDL & 5-Lane GSE, Automated ETV Racks, CEIV Pharma `+4°C` Cold Chain, BUP Breakdown/Build-Up, Dual-View X-Ray / ETD & e-AWB Customs, TDAS Landside Docks, and Chaos Guardrails), **12-op Air Cargo Lifecycle**, **12 Machines & ULDs**, **3 Playbooks**, and **30-term Glossary**.
  * **Warehouse Basics:** **7 animated SVG lessons** (`Learn the Basics` + `Ops Guide`) covering Receiving, Restock, ABC Slotting, Picking, Packing & Belts, Shipping Cutoffs, and Charging/Fixes.
* **High-Performance 60fps UI/UX Architecture (`v1.5.0–v1.7.0`):**
  * **3-layer offscreen static & rack/stack canvas caching** + **`ResizeObserver`** (zero forced synchronous layouts in `rAF`) across `WarehouseCanvas`, `PortCanvas`, and `AirCanvas`.
  * **60Hz fixed-step simulation loops** with `skipMetrics` inside substeps and throttled `0.4s` metrics/React HUD snapshots.
  * **Zero-re-render GPU hover tooltips** positioned via `translate3d` refs directly inside `pointermove`.
  * **Pause & background-tab rendering** (`isPlaying`, `document.hidden`, `dirtyRef`), **adaptive Dual-Compare DPR** (`maxDpr={1.5}`), and **`React.memo`** across all Control Tower HUD panels with solid `bg-white` surfaces (no `backdrop-blur` over live 60fps canvases).
  * **Decoupled lightweight mission catalogs** ([`missionCatalog.ts`](src/data/missionCatalog.ts), [`portMissionCatalog.ts`](src/data/portMissionCatalog.ts), [`airMissionCatalog.ts`](src/data/airMissionCatalog.ts)) keeping all three simulation engines strictly inside lazy route chunks—keeping the initial entry bundle lean at **`333.62 kB` (`93.49 kB` gzip)**.
  * **Viewport-aware SVG animation pausing** ([`useInView.ts`](src/utils/useInView.ts)) pauses off-screen Homepage SVG animations automatically.
  * **Unified One-Page Web Manual (`/manual`):** Lazy-loaded, searchable, **Print/Save-PDF ready** handbook covering Port TOS & Warehouse WMS end to end, linked directly from the Homepage navbar and Guide modals.

<details open>
<summary><strong>Table of Contents</strong></summary>

1. [Executive Overview & Multi-Domain Pages](#1-executive-overview--multi-domain-pages)
2. [Domain 03: Warehouse Fulfillment (WMS · `/play`)](#2-domain-03-warehouse-fulfillment-wms--play)
3. [Domain 01: Container Port Terminal (TOS · `/port`)](#3-domain-01-container-port-terminal-tos--port)
4. [Domain 02: International Air Cargo Terminal (CMS · `/air`)](#4-domain-02-international-air-cargo-terminal-cms--air)
5. [System Architecture & Production Enterprise Mapping](#5-system-architecture--production-enterprise-mapping)
6. [Tech Stack & Project Structure](#6-tech-stack--project-structure)
7. [Local Development & Automated Verification](#7-local-development--automated-verification)

</details>

---

## 1. Executive Overview & Multi-Domain Pages

Most logistics portfolio projects stop at static CRUD dashboards. **Oscorp Logistics** simulates all three pillars of modern global supply chains—**maritime container terminals**, **international air cargo gateways**, and **high-velocity fulfillment warehouses**—teaching operational trade-offs and distributed-systems resilience at 60fps:

| Route | Purpose | Key Features |
| :--- | :--- | :--- |
| **`/`** (or `/?category=port\|air\|warehouse`) | **Unified Serial-Showcase Homepage** | Sea · Air · Doorstep showcase displaying **01 Container Port (TOS)**, **02 Air Cargo Terminal (CMS)**, and **03 Warehouse Fulfillment (WMS)** with live SVG previews, `#domain-details` deep-dive switcher, independent `localStorage` progress (`port`, `air`, `warehouse`), Reset Progress, and passcode-gated Unlock All |
| **`/manual`** (or `/manual?section=port\|warehouse`) | **One-Page Web Manual** | Single-source-of-truth handbook covering Port TOS & Warehouse WMS basics, lifecycle operations, machines/cargo, glossary terms, live search, sticky TOC & Print/PDF export |
| **`/port?mission=1..6`** | **Container Port Campaign** | Timed maritime shifts (`110s → 240s`), progressive TOS/Chaos unlocks, anti-AFK manual berthing/dispatch & incident recovery |
| **`/port?mode=sandbox`** | **Container Port Sandbox** | Unrestricted TOS control tower with **`Autopilot` \| `Manual`** mode, 3 scenarios (`Baseline`, `Peak Season`, `Typhoon Drill`), 4 layouts, and Yard Grooming / Scramble |
| **`/port?mode=compare`** | **Port Dual Compare** | Side-by-side Terminal A vs. Terminal B with deterministic `Mulberry32` seed, 4 presets, shared faults, `Fast-Run +60s`, 6-perspective verdict, and CSV/JSON export |
| **`/air?mission=1..6`** | **Air Cargo Campaign** | Timed airside shifts (`110s → 240s`, `A01–A06`), progressive CMS/Chaos unlocks, anti-AFK manual flight parking/pushback & ETD/chiller/loader incident recovery |
| **`/air?mode=sandbox`** | **Air Cargo Sandbox** | Unrestricted CMS control tower with **`Autopilot` \| `Manual`** mode, 3 scenarios (`Baseline`, `Express Wave`, `Fog & Pharma Drill`), 4 L-shaped layouts, full vehicle inspector, and live airport audio + ATC/Pilot VHF radio |
| **`/air?mode=compare`** | **Air Dual Compare** | Side-by-side Air Hub A vs. Air Hub B running deterministically from the same seed with 4 presets, shared fault injectors (`Fog`, `Chiller`, `X-Ray`, `EDI`, `3× Surge`), `Fast-Run +60s`, 6-perspective verdict, and CSV/JSON export |
| **`/play?mission=1..10`** | **Warehouse Campaign** | Timed escalating shifts (`90s → 300s`), progressive WMS/Chaos unlocks, map-only clickable action popups, and `MissionDebriefModal` |
| **`/play?mode=practice`** | **Guided Practice (`M0`)** | Untimed 10-step walkthrough with translucent-white spotlight coachmarks (4 HUD Tour steps + 6 Hands-On shift steps) |
| **`/play?mode=sandbox`** | **Warehouse Sandbox** | Unrestricted control tower with **`Autopilot` \| `Manual`** mode, 3 scenarios, 5 layouts, and full Chaos injectors |
| **`/play?mode=compare`** | **Warehouse Dual Compare** | Side-by-side Twin A vs. Twin B with deterministic `Mulberry32` seed, 4 presets, `Fast-Run +60s`, 6-perspective verdict, and CSV/JSON export |

---

## 2. Domain 03: Warehouse Fulfillment (WMS · `/play`)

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

## 3. Domain 01: Container Port Terminal (TOS · `/port`)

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

## 4. Domain 02: International Air Cargo Terminal (CMS · `/air`)

Built on an isolated, framework-agnostic **`80 × 78` L-shaped dual-hall airport complex** inside `src/engine/air/` and rendered at 60fps in [`src/components/air/AirCanvas.tsx`](src/components/air/AirCanvas.tsx):

### Airfield Physics, Dedicated GSE Corridors & Realistic Audio
* **3-Lane International Airfield (`8.0`-Cell Pitch — Zero Wingtip Overlap):** Separates **Lane 1 (`09L` Landing Runway, Eastbound)** with 2.5D angled descent & touchdown smoke puffs, an **East 180° Paved U-Turn Turnaround Pad**, **Lane 2 (`Taxiway Bravo`, Westbound Return)**, and **Lane 3 (`09R` Departure & Takeoff Runway, Eastbound)** with realistic tail-first pushback, a **2.6-second Line-Up-and-Wait engine spool-up hold**, progressive takeoff roll acceleration, and 2.5D angled climb-out into the east horizon. Protected by live pulsing **ATC Runway Status Signal Lights (`09L LANDING ACTIVE / CLEAR`, `09R TAKEOFF ACTIVE / CLEAR`)** and illuminated red hold-short stop bars across every stand crossing.
* **L-Shaped Dual-Hall Complex & East Apron:** Pairs **Hall A (`CTB-1` — Main Cargo Terminal)** with **Hall B (`CTB-2` — East L-Wing Express Annex)** connected via an elevated sky-bridge conveyor, featuring an Express Cross-Belt Sortation Loop, Bonded Customs Warehouse (`B1–B8`), Courier & ULD Buffer House (`C1–C4`), plus an **East Remote Apron**, **Octagonal ATC Control Tower**, and **Helipad (`H`)**.
* **Heavy Widebody Manifests & Dedicated Loader Tugs (Zero Deadlocks):** Freighters (`B737-800BCF`, `B767-300F`, `B777F`, `B747-8F`) carry **`10–20` import ULDs** + `5` export ULDs per turn. Every `MDL` (Main-Deck) and `LDL` (Lower-Deck) loader has its own **dedicated `DT-*` Electric GSE Tug** operating in a disjoint vertical corridor across a **5-lane Airside GSE Highway** (with center bypass lane), hauling up to **2 ULDs per dolly trip** straight down to its aligned Transfer Deck ball-mat intake — mathematically guaranteeing zero cross-traffic collisions or deadlocks across all 4 layouts.
* **Full Indoor Cargo Lifecycle & Synchronized Landside Handoffs:** Automated rail-guided **ETV Shuttles** slot ULDs into 4 color-coded rack zones (**`PHARMA COLD` with live `+4.0°C` monitoring**, **`DGR / VAL VAULT`**, **`GENERAL IMPORT RACKS`**, and **`EXPORT STAGING (SPX)`**), **BUP Workstations** strip imports (`BD · BREAKDOWN`) and build screened exports (`BU · BUILD-UP`), **Dual-View X-Ray / ETD Tunnels** screen outbound cargo, **2-Lane Indoor MHE Forklifts** synchronize physically with docked forwarder trucks (`BOX_TRUCK` & `REEFER_SEMI`), and a **4-Lane Outer Landside Truck Highway** dispatches cleared freight directly toward Oscorp Warehouses (`WMS`).
* **Click-to-Inspect Every Vehicle & Asset:** Clicking any Freighter, `DT-*` GSE Tug, `MDL`/`LDL` Loader, ETV Shuttle, Indoor Forklift, Forwarder Truck, ULD Rack Bay, X-Ray Tunnel, or Dock opens live telemetry in the Control Panel Inspector.
* **Procedural Web Audio Airport Soundscape & Synced ATC/Pilot VHF Radio ([`src/utils/airAudio.ts`](src/utils/airAudio.ts)):** Zero-dependency Web Audio synthesis of tarmac wind, distant APU hum, 09L tire chirp & reverse-thrust roar, 09R turbofan spool-up & jet blast, pushback beeps, hydraulic loader clunks, and ETV servos — paired with **natural/neural-ranked Web Speech API Pilot & ATC radio clearances** (*requesting landing*, *cleared to land*, *runway clear / taxi Bravo*, *pushback approved*, *cleared for takeoff*) with VHF mic-key squelch bursts synced to aircraft landing/takeoff pacing.

### The 4 Air Cargo Terminal Topologies
| Layout ID | Widebody Stands | Dedicated `DT` Tugs | ETV Shuttles | ULD Rack Bays | X-Ray Tunnels | Landside Docks |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **`REGIONAL_EXPRESS`** | `2` | `4` | `1` | `24` | `2` | `3` |
| **`INTL_GATEWAY`** | `3` | `6` | `2` | `36` | `3` | `4` |
| **`PHARMA_COLD_HUB`** | `2` | `4` | `2` | `30` (`14` Cold) | `2` | `4` |
| **`MEGA_EXPRESS_HUB`** | `3` | `6` | `2` (Fast) | `44` | `4` | `5` |

### CMS Controls, 5 Chaos Faults & 6-Mission Air Campaign (`A01–A06`)
* **CMS Controls:** Stand Dispatch (**`FIFO`**, **`STD`**, **`Pharma`**), ETV Bay Allocation (**`Nearest`**, **`Zoned`**, **`Wave`**), Security Screening (**`Std`**, **`SPX Fast`**, **`Balance`**), and one-click **`Optimize Cold & ETV Bays`**.
* **5 Air Chaos Faults & 3 Self-Healing Guardrails:** `Fog Ground Stop`, `X-Ray ETD Alarm Spike`, `Customs e-AWB EDI Outage`, `CEIV Pharma Chiller Outage`, and `3× Express Wave Surge` — protected by **Dynamic GSE/ETV Rebalance**, **Idempotent e-AWB Retry + DLQ**, and **TDAS Dock Backpressure**.
* **6-Mission Progressive Air Campaign (`A01–A06`):** `A01` *First Widebody Turn* (`110s`), `A02` *Scrambled Cold Room* (`130s`), `A03` *SPX Express Rush* (`155s`), `A04` *Chiller Trip & e-AWB Outage* (`175s`), `A05` *Fog Hold & X-Ray Spike* (`200s`), and `A06` *Peak Express Storm* (`240s` Boss on `MEGA_EXPRESS_HUB`).

---

## 5. System Architecture & Production Enterprise Mapping

```mermaid
flowchart TD
  Router["Client Router (App.tsx): / Sea·Air·Doorstep Home · /port · /air · /play · /manual"] --> Home["HomePage.tsx (Serial Showcase + #domain-details Switcher)"]
  Home -->|Lightweight Catalogs| Cat["portMissionCatalog · airMissionCatalog · missionCatalog (Zero Engine Imports)"]
  Router -->|Lazy Chunk| PtPlay["PortPlayPage & PortDualComparePage"]
  Router -->|Lazy Chunk| AirPlay["AirPlayPage & AirDualComparePage"]
  Router -->|Lazy Chunk| WhPlay["PlayPage & DualComparePage"]
  PtPlay --> PtEng["Port TOS Engine (src/engine/port/) · 60Hz Fixed Step"]
  AirPlay --> AirEng["Air CMS Engine (src/engine/air/) · 60Hz Fixed Step + airAudio.ts"]
  WhPlay --> WhEng["Warehouse WMS Engine (src/engine/) · 60Hz Fixed Step"]
  PtEng --> PtCan["PortCanvas.tsx (56x36 · Offscreen Cache + GPU Tooltip)"]
  AirEng --> AirCan["AirCanvas.tsx (80x78 · 3-Layer Cache + ATC Signals + GPU Tooltip)"]
  WhEng --> WhCan["WarehouseCanvas.tsx (48x28 · Offscreen Cache + GPU Tooltip)"]
  PtEng -.-> Prng["Shared Deterministic Mulberry32 PRNG (prng.ts)"]
  AirEng -.-> Prng
  WhEng -.-> Prng
```

| Digital Twin Module | Production Enterprise Equivalent | Pattern / Responsibility |
| :--- | :--- | :--- |
| `port/tos.ts` & `YardStack` | **TOS Yard Planning** (LIFO Stack Heuristics) | Bounded vertical stacks, O(k) rehandles, grooming |
| `air/cms.ts` & `air/simulation.ts` | **Air Cargo Management System (CMS / IATA ONE Record)** | Widebody turnaround STD windows, ETV ULD zoning, CEIV Pharma `+4°C`, X-Ray SPX/ETD & e-AWB |
| `simulation.ts` & `wms.ts` | **Java Spring Boot** Fulfillment Services | Order intake, wave scheduling, picking orchestration |
| `RackBin` & `LotBatch` | **PostgreSQL** (`SELECT FOR UPDATE SKIP LOCKED`) | Transactional FIFO/FEFO lot reservation |
| `EventStreamBar` & `dlq` | **Apache Kafka** + Dead-Letter Topics (DLT) | Domain events, Customs/e-AWB EDI & short-pick idempotent retries |
| `waveBackpressure` / `tas` / `tdas` | **Kubernetes** HPA / Token-Bucket Rate Limiting | Protecting downstream packing, OCR gates & TDAS docks under `3×` surges |

---

## 6. Tech Stack & Project Structure

* **Frontend:** React 19, TypeScript 5.8 (Strict), Tailwind CSS v4, Lucide Icons, Web Audio API & Web Speech API
* **Simulation & Testing:** Pure TypeScript (`src/engine/`, `src/engine/port/`, `src/engine/air/`) + Vitest 3 (**`101` tests across `25` suites**)
* **Build Tooling:** Vite 7 (route-level & modal-level `React.lazy` code-splitting; initial entry chunk **`333.62 kB` / `93.49 kB` gzip**)

```text
oscorp-logistics/
├── index.html                                # Multi-domain SEO, Open Graph & SVG favicon
├── package.json                              # v1.7.0
├── vercel.json                               # SPA rewrite for /, /port, /air, /play, /manual
├── src/
│   ├── App.tsx                               # Multi-domain router + lazy chunks + 3-domain progress
│   ├── index.css                             # Port + Air Cargo + Warehouse keyframes & .svg-anim-paused
│   ├── utils/
│   │   ├── sound.ts                          # Opt-in Web Audio UI tones (muted by default)
│   │   ├── airAudio.ts                       # Procedural airport soundscape + natural-voice ATC/Pilot VHF radio
│   │   └── useInView.ts                      # IntersectionObserver hook to pause off-screen SVGs
│   ├── data/
│   │   ├── portMissionCatalog.ts             # Lightweight Port catalog (zero engine imports)
│   │   ├── airMissionCatalog.ts              # Lightweight Air Cargo catalog (zero engine imports)
│   │   ├── missionCatalog.ts                 # Lightweight Warehouse catalog (zero engine imports)
│   │   ├── portHelpContent.ts, portTutorials.ts
│   │   ├── airHelpContent.ts, airTutorials.ts
│   │   └── helpContent.ts, logisticsTutorials.ts
│   ├── engine/
│   │   ├── prng.ts                           # Shared Mulberry32 deterministic PRNG
│   │   ├── campaignProgress.ts               # Independent Port, Air Cargo & Warehouse localStorage keys
│   │   ├── types.ts, layout.ts, pathfinding.ts, wms.ts, chaos.ts, trucks.ts, ...
│   │   ├── port/                             # Isolated Container Port (TOS) engine (56x36)
│   │   └── air/                              # Isolated Air Cargo Terminal (CMS) engine (80x78)
│   │       ├── types.ts                      # 3-lane airfield, widebody freighters, dedicated DT tugs, ETV, BUP, X-Ray, TDAS
│   │       ├── layout.ts                     # 4 L-shaped terminal layouts, 5-lane GSE corridor, 4-lane landside highway
│   │       ├── cms.ts                        # Zone segregation, CEIV Pharma optimization, SPX fast-track & scramble
│   │       ├── chaos.ts                      # 5 air faults, cold-room thermal curve, ETD & e-AWB DLQ recovery
│   │       ├── simulation.ts                 # 2.5D landing/takeoff, U-turn pad, 2-ULD dolly trips, synced forklift-truck handoffs
│   │       ├── scenarios.ts                  # BASELINE, EXPRESS_WAVE, FOG_PHARMA_DRILL
│   │       ├── missions.ts                   # 6 progressive missions (A01-A06) & anti-AFK grading
│   │       └── comparison.ts                 # 4 A/B presets, shared faults, 6-perspective verdict & CSV/JSON export
│   ├── components/
│   │   ├── HomePage.tsx                      # Unified 01 Port · 02 Air Cargo · 03 Warehouse Hero + #domain-details
│   │   ├── ManualPage.tsx                    # One-page web manual (search, TOC, print/PDF)
│   │   ├── port/                             # Container Port Terminal (TOS) UI
│   │   ├── air/                              # International Air Cargo Terminal (CMS) UI
│   │   │   ├── HeroAirCargoPreview.tsx       # Animated widebody SVG homepage showcase
│   │   │   ├── AirCanvas.tsx                 # 60fps 3-layer offscreen canvas, Hall A/B, RWSL signals & full vehicle inspector
│   │   │   ├── AirPlayPage.tsx               # Fixed-viewport CMS Control Tower, audio sync & shortcuts
│   │   │   ├── AirDualComparePage.tsx        # Side-by-side Air Hub A vs B benchmark
│   │   │   ├── AirTopBar.tsx, AirKpiStrip.tsx, AirLeftHudDrawer.tsx, AirControlSidebar.tsx (React.memo)
│   │   │   ├── AirMissionHudBar.tsx          # Mission objectives, timer & debrief modal
│   │   │   ├── AirTutorialsPanel.tsx, AirTutorialsModal.tsx, AirOperationalGuideModal.tsx
│   │   └── ...                               # Warehouse Fulfillment (WMS) UI
│   └── tests/                                # Vitest suite (25 files, 101 tests)
│       ├── ... (11 Warehouse & shared suites)
│       ├── port/ (7 Port TOS suites)
│       └── air/                              # 7 Air Cargo CMS suites
│           ├── airSimulation.test.ts         # 180s multi-layout ULD flow, zero wingtip overlap & truck turns
│           ├── airDeadlocks.test.ts          # 180s all-4-layout dedicated DT tug zero-wait & >=4.0-cell separation + ULD conservation
│           ├── airCms.test.ts                # Zone segregation, Optimize Cold & ETV Bays, SPX fast-track
│           ├── airChaos.test.ts              # Faults, chiller thermal curve, ETD & e-AWB DLQ, 3 scenarios
│           ├── airMissions.test.ts           # 6 missions (A01-A06), anti-AFK grading & scripted incidents
│           ├── airComparison.test.ts         # Seeded PRNG parity, 4 presets, CSV/JSON export
│           └── airHelpContent.test.ts        # 8 lessons, 12 ops, 12 machines, 3 playbooks, 30 glossary terms
```

---

## 7. Local Development & Automated Verification

```bash
# Install dependencies & launch dev server (http://localhost:5173)
npm install
npm run dev

# Run all 25 Vitest suites (101 tests)
npm test

# Strict TypeScript check & production Vite build
npm run typecheck
npm run build
npm run preview
```

### Automated Test Coverage (`25` Suites · `101` Tests)
* **Warehouse Core & Shared (`11` suites):** `pathfinding.test.ts`, `simulation.test.ts` (all 5 layouts, reachability, conveyors, staging, cooldowns), `wms.test.ts`, `chaos.test.ts`, `trucks.test.ts`, [`wmsPhysics.test.ts`](src/tests/wmsPhysics.test.ts) (180s collision-free truck headway, zero rack/wall clipping & bounded lane offsets across all 5 layouts, finite `headingRad`, and conveyor `NETWORK_OUTAGE` pause/resume), `missions.test.ts` (10 missions, AFK=0, locks/caps, passing grades), `comparison.test.ts`, `practice.test.ts`, `helpContent.test.ts`, and `catalogSync.test.ts` (verifying all three lightweight catalogs stay 1-to-1 with engine mission definitions & layout names).
* **Container Port TOS (`7` suites in `src/tests/port/`):**
  * [`portSimulation.test.ts`](src/tests/port/portSimulation.test.ts) — Validates all 4 layouts (`56×36`), 120s ship/truck/rail flow, **zero vessel hull overlap over 180s** (2-berth & 3-berth), **zero tractor-over-stack collisions over 180s**, and clean initial stack seeding.
  * [`portDeadlocks.test.ts`](src/tests/port/portDeadlocks.test.ts) — Stress-tests **staggered dual/triple vessel dispatches**, **approaching vs. undocking fairway crossings**, **STS crane cutoff continuity & mid-cycle fault container conservation**, **`PICKUP_IMPORT` DLQ recovery & 3× Drayage Surge merge safety**, and **mid-haul rail departure container conservation**.
  * [`portTos.test.ts`](src/tests/port/portTos.test.ts), [`portChaos.test.ts`](src/tests/port/portChaos.test.ts), [`portMissions.test.ts`](src/tests/port/portMissions.test.ts), [`portComparison.test.ts`](src/tests/port/portComparison.test.ts), and [`portHelpContent.test.ts`](src/tests/port/portHelpContent.test.ts).
* **International Air Cargo CMS (`7` suites in `src/tests/air/`):**
  * [`airSimulation.test.ts`](src/tests/air/airSimulation.test.ts) — Validates 180s ULD discharge/load, freighter turnaround, forwarder trucks, and **zero freighter wingtip/hull overlap** on 2-stand & 3-stand layouts.
  * [`airDeadlocks.test.ts`](src/tests/air/airDeadlocks.test.ts) — Verifies **mid-cycle loader fault ULD conservation**, **idempotent e-AWB Customs DLQ recovery**, and **180s across all 4 layouts** proving 1 dedicated `DT-*` tug per loader with **`0s` wait time**, **zero orphaned stand deadlocks**, and **`>= 4.0`-cell pairwise separation** on every tick.
  * [`airCms.test.ts`](src/tests/air/airCms.test.ts), [`airChaos.test.ts`](src/tests/air/airChaos.test.ts), [`airMissions.test.ts`](src/tests/air/airMissions.test.ts), [`airComparison.test.ts`](src/tests/air/airComparison.test.ts), and [`airHelpContent.test.ts`](src/tests/air/airHelpContent.test.ts).
