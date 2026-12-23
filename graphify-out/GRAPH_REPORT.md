# Graph Report - oscorp-logistics  (2026-12-24)

## Corpus Check
- 56 files · ~73,582 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 492 nodes · 1450 edges · 12 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3d697e29`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- simulation.ts
- lucide-react
- types.ts
- PlayPage.tsx
- DualComparePage.tsx
- missions.ts
- App.tsx
- package.json
- compilerOptions
- wms.ts
- Oscorp Logistics — Warehouse Operations Simulator & Chaos Fulfillment Digital Twin
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `PlayPage()` - 50 edges
2. `createInitialSimulation()` - 26 edges
3. `lucide-react` - 24 edges
4. `stepSimulation()` - 24 edges
5. `react` - 20 edges
6. `DualComparePage()` - 19 edges
7. `ControlSidebarProps` - 17 edges
8. `UiSnapshot` - 17 edges
9. `compilerOptions` - 16 edges
10. `LayoutId` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Automated Test Coverage` --references--> `formatCompareConfigLabel()`  [INFERRED]
  README.md → src/engine/comparison.ts
- `At a Glance` --references--> `formatCompareConfigLabel()`  [INFERRED]
  README.md → src/engine/comparison.ts
- `6. System Architecture & Production Enterprise Mapping` --references--> `LotBatch`  [INFERRED]
  README.md → src/engine/types.ts
- `6. System Architecture & Production Enterprise Mapping` --references--> `RackBin`  [INFERRED]
  README.md → src/engine/types.ts
- `OperationalGuideModalProps` --references--> `ScenarioId`  [EXTRACTED]
  src/components/OperationalGuideModal.tsx → src/engine/types.ts

## Import Cycles
- None detected.

## Communities (12 total, 0 thin omitted)

### Community 0 - "simulation.ts"
Cohesion: 0.07
Nodes (71): canBlockCell(), clearAllBlockedAisles(), dropRandomAisleBlock(), finalizeOrderShipment(), getNearestWalkableStart(), handleBlockedPathWorkers(), rerouteAllBlockedWorkers(), rerouteWorker() (+63 more)

### Community 1 - "lucide-react"
Cohesion: 0.05
Nodes (56): dependencies, lucide-react@^0.511.0, react@^19.1.0, react-dom@^19.1.0, lucide-react, react, react-dom, eventBadgeClass() (+48 more)

### Community 2 - "types.ts"
Cohesion: 0.05
Nodes (66): 6. System Architecture & Production Enterprise Mapping, ALLOCATION_DESCRIPTIONS, ALLOCATION_UNLOCK, ControlSidebar(), ControlSidebarProps, PICKING_DESCRIPTIONS, PICKING_UNLOCK, ROUTING_DESCRIPTIONS (+58 more)

### Community 3 - "PlayPage.tsx"
Cohesion: 0.06
Nodes (56): ArchitectureModalProps, DEMO_SLIDES, DemoSlideMeta, MissionDemoModal(), MissionDemoModalProps, SlideAnimation(), ArchitectureModal, MissionDemoModal (+48 more)

### Community 4 - "DualComparePage.tsx"
Cohesion: 0.08
Nodes (50): At a Glance, ComparisonAnalyticsPanel(), handleExportCsv(), handleExportJson(), ComparisonAnalyticsPanelProps, triggerDownload(), ALLOC_OPTIONS, COMPARE_INSETS (+42 more)

### Community 5 - "missions.ts"
Cohesion: 0.10
Nodes (34): vitest, MissionDebriefModal(), MissionDebriefModalProps, buildInitialState(), PlayPageProps, setDockDelayed(), createMissionSimulation(), evaluateMissionObjectives() (+26 more)

### Community 6 - "App.tsx"
Cohesion: 0.15
Nodes (24): App(), DualComparePage, parseRouteFromLocation(), PlayPage, RouteState, HeroLogisticsPreview(), HeroLogisticsPreviewProps, HomePage() (+16 more)

### Community 7 - "package.json"
Cohesion: 0.09
Nodes (24): devDependencies, tailwindcss@^4.1.7, @tailwindcss/vite@^4.1.7, @types/react@^19.1.4, @types/react-dom@^19.1.5, typescript@^5.8.3, @vitejs/plugin-react@^4.4.1, vitest@^3.1.4 (+16 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 9 - "wms.ts"
Cohesion: 0.28
Nodes (11): buildWarehouseBlueprint(), createDeterministicLots(), createSeededSkus(), getDriftedSkuForBinIndex(), zoneForCoords(), runAutoReslot(), runSimulateDrift(), computeVelocityWeightedAvgDistM() (+3 more)

### Community 10 - "Oscorp Logistics — Warehouse Operations Simulator & Chaos Fulfillment Digital Twin"
Cohesion: 0.18
Nodes (11): 1. Executive Overview & Pages (`/` and `/play`), 2. 48 × 28 Warehouse Layouts & Delivery Truck Yards, 3. 10-Mission Progressive Campaign, 4. WMS Operational Controls (`Ops` & `Inspect` Tabs), 5. Chaos Engineering & Resilience Guardrails (`Chaos` Tab), 7. Tech Stack & Project Structure, 8. Local Development & Automated Verification, Automated Test Coverage (+3 more)

### Community 11 - "vercel.json"
Cohesion: 0.33
Nodes (5): buildCommand, framework, outputDirectory, rewrites, $schema

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lucide-react` connect `lucide-react` to `types.ts`, `PlayPage.tsx`, `DualComparePage.tsx`, `missions.ts`, `App.tsx`, `package.json`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `simulation.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06751054852320675 - nodes in this community are weakly interconnected._
- **Why does `react` connect `lucide-react` to `types.ts`, `PlayPage.tsx`, `DualComparePage.tsx`, `App.tsx`, `package.json`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.05146242132543503 - nodes in this community are weakly interconnected._
- **Why does `Oscorp Logistics — Warehouse Operations Simulator & Chaos Fulfillment Digital Twin` connect `Oscorp Logistics — Warehouse Operations Simulator & Chaos Fulfillment Digital Twin` to `types.ts`, `DualComparePage.tsx`, `missions.ts`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05472837022132797 - nodes in this community are weakly interconnected._
- **Should `PlayPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.061072261072261075 - nodes in this community are weakly interconnected._