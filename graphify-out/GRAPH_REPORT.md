# Graph Report - oscorp-logistics  (2026-12-26)

## Corpus Check
- 92 files · ~134,606 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 830 nodes · 2628 edges · 38 communities (37 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cf34fd5b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- engine/simulation.ts
- helpContent.ts
- ControlSidebar.tsx
- PlayPage.tsx
- DualComparePage.tsx
- engine/missions.ts
- lucide-react
- package.json
- compilerOptions
- wms.ts
- port/simulation.ts
- vercel.json
- PortCanvas.tsx
- port/types.ts
- PortPlayPage.tsx
- PortOperationalGuideModal.tsx
- port/comparison.ts
- port/chaos.ts
- engine/types.ts
- react
- engine/layout.ts
- WarehouseCanvas.tsx
- engine/chaos.ts
- trucks.ts
- missions.test.ts
- MissionHudBar.tsx
- PracticeSpotlightOverlay.tsx
- port/missions.ts
- lucide-react
- LeftHudDrawer.tsx
- Oscorp Logistics — Multi-Domain Logistics Operations Simulator & Digital Twin
- ManualPage.tsx
- ComparisonAnalyticsPanel.tsx
- tos.ts
- MissionDemoModal.tsx
- sound.ts
- dependencies
- README.md

## God Nodes (most connected - your core abstractions)
1. `PlayPage()` - 50 edges
2. `PortPlayPage()` - 40 edges
3. `lucide-react` - 37 edges
4. `react` - 34 edges
5. `appendPortEvent()` - 29 edges
6. `createInitialSimulation()` - 27 edges
7. `stepSimulation()` - 25 edges
8. `createInitialPortSimulation()` - 24 edges
9. `stepPortSimulation()` - 23 edges
10. `vitest` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Physics Realism, Deadlock Freedom & Visual Clarity` --references--> `buildOrthogonalRoadPath()`  [INFERRED]
  README.md → src/engine/port/simulation.ts
- `Physics Realism, Deadlock Freedom & Visual Clarity` --references--> `lerpAngle()`  [INFERRED]
  README.md → src/engine/port/simulation.ts
- `4. System Architecture & Production Enterprise Mapping` --references--> `YardStack`  [INFERRED]
  README.md → src/engine/port/types.ts
- `4. System Architecture & Production Enterprise Mapping` --references--> `LotBatch`  [INFERRED]
  README.md → src/engine/types.ts
- `4. System Architecture & Production Enterprise Mapping` --references--> `RackBin`  [INFERRED]
  README.md → src/engine/types.ts

## Import Cycles
- None detected.

## Communities (38 total, 1 thin omitted)

### Community 0 - "engine/simulation.ts"
Cohesion: 0.11
Nodes (36): vitest, orderStopsForRouting(), advanceWorkerAlongPath(), assignMachineChores(), assignOrdersToIdleWorkers(), assignPendingZoneTasks(), computeMetrics(), createInitialSimulation() (+28 more)

### Community 1 - "helpContent.ts"
Cohesion: 0.10
Nodes (26): computeCardPosition(), OnboardingTourProps, TargetRect, GuideTab, OperationalGuideModal(), OperationalGuideModalProps, TopBarProps, GLOSSARY_ITEMS (+18 more)

### Community 2 - "ControlSidebar.tsx"
Cohesion: 0.21
Nodes (11): ALLOCATION_DESCRIPTIONS, ALLOCATION_UNLOCK, ControlSidebar, PICKING_DESCRIPTIONS, PICKING_UNLOCK, ROUTING_DESCRIPTIONS, ROUTING_UNLOCK, shortStateLabel() (+3 more)

### Community 3 - "PlayPage.tsx"
Cohesion: 0.11
Nodes (31): handleDropSyncedHazard(), OnboardingTour(), ArchitectureModal, buildInitialState(), MissionDemoModal, OperationalGuideModal, PlayPage(), takeUiSnapshot() (+23 more)

### Community 4 - "DualComparePage.tsx"
Cohesion: 0.10
Nodes (36): ALLOC_OPTIONS, COMPARE_INSETS, DualComparePage(), handleFastForward(), handleSharedEnvChange(), updateTwin(), DualComparePageProps, formatTimer() (+28 more)

### Community 5 - "engine/missions.ts"
Cohesion: 0.20
Nodes (17): TwinPaneConfigBarProps, MissionDebriefModal(), MissionDebriefModalProps, PlayPageProps, CompareConfig, getMissionById(), MissionDifficulty, MissionObjectiveSpec (+9 more)

### Community 6 - "lucide-react"
Cohesion: 0.07
Nodes (48): App(), DualComparePage, ManualPage, parseRouteFromLocation(), PlayPage, PortDualComparePage, PortPlayPage, RouteState (+40 more)

### Community 7 - "package.json"
Cohesion: 0.09
Nodes (24): devDependencies, tailwindcss@^4.1.7, @tailwindcss/vite@^4.1.7, @types/react@^19.1.4, @types/react-dom@^19.1.5, typescript@^5.8.3, @vitejs/plugin-react@^4.4.1, vitest@^3.1.4 (+16 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 9 - "wms.ts"
Cohesion: 0.44
Nodes (7): createDeterministicLots(), getDriftedSkuForBinIndex(), runSimulateDrift(), computeVelocityWeightedAvgDistM(), getPackCorridorCenter(), optimizeAbcSlotting(), simulateSlottingDrift()

### Community 10 - "port/simulation.ts"
Cohesion: 0.13
Nodes (40): enqueuePortDlq(), buildOrthogonalRoadPath(), CARRIER_PREFIXES, computePortMetricsEmpty(), createInitialPortSimulation(), departVessel(), dispatchTractorForExport(), dispatchTractorToCrane() (+32 more)

### Community 11 - "vercel.json"
Cohesion: 0.33
Nodes (5): buildCommand, framework, outputDirectory, rewrites, $schema

### Community 12 - "PortCanvas.tsx"
Cohesion: 0.08
Nodes (38): ActionHitBox, DEFAULT_INSETS, PortCanvasProps, PortLocatePing, PortSafeInsets, BERTH_POCKET_Y, BlockSpec, buildPortBlueprint() (+30 more)

### Community 13 - "port/types.ts"
Cohesion: 0.11
Nodes (41): PORT_LAYOUT_IDS, PortControlSidebarProps, PortSidebarTab, fmtSec(), PortLeftHudDrawer, PortLeftHudDrawerProps, PortUiSnapshot, PortCompareConfig (+33 more)

### Community 14 - "PortPlayPage.tsx"
Cohesion: 0.15
Nodes (28): PortControlSidebar, PortKpiStrip, PortMissionDebriefModal(), PortMissionHudBar(), buildInitial(), PortOperationalGuideModal, PortPlayPage(), takeSnapshot() (+20 more)

### Community 15 - "PortOperationalGuideModal.tsx"
Cohesion: 0.12
Nodes (27): MachineMiniSvg(), PortGuideTab, PortOperationalGuideModal(), PortOperationalGuideModalProps, PortTutorialsModal(), PortTutorialsModalProps, PortLessonAnimation(), PortTutorialsPanel() (+19 more)

### Community 16 - "port/comparison.ts"
Cohesion: 0.12
Nodes (30): containerColor(), drawContainerShip(), drawCorrugatedBox(), drawDrayageTruck(), drawRailTrain(), drawStsCrane(), drawTractor(), drawYardCrane() (+22 more)

### Community 17 - "port/chaos.ts"
Cohesion: 0.31
Nodes (14): addOrFindIncident(), repairStsCraneImmediate(), runRetryPortDlq(), startCraneRepair(), stepPortIncidents(), toggleCustomsEdiOutage(), toggleDrayageSurge(), toggleHighWind() (+6 more)

### Community 18 - "engine/types.ts"
Cohesion: 0.08
Nodes (34): ControlSidebarProps, KpiStripProps, UiSnapshot, LayoutMeta, AbcClass, ActiveIncident, CellType, ChaosConfig (+26 more)

### Community 19 - "react"
Cohesion: 0.16
Nodes (15): react, InfoTooltip(), InfoTooltipProps, PopoverCoords, KpiStrip, routingLabel(), PortKpiStripProps, Sparkline() (+7 more)

### Community 20 - "engine/layout.ts"
Cohesion: 0.14
Nodes (21): 4. System Architecture & Production Enterprise Mapping, HoverInfo, buildWarehouseBlueprint(), createSeededSkus(), GRID_HEIGHT, GRID_WIDTH, LAYOUT_SPECS, LayoutSpec (+13 more)

### Community 21 - "WarehouseCanvas.tsx"
Cohesion: 0.33
Nodes (8): DEFAULT_INSETS, WarehouseCanvasProps, ZONE_BANDS, DeliveryTruck, ManualActionKind, SelectedEntity, SimulationState, VisualOverlays

### Community 22 - "engine/chaos.ts"
Cohesion: 0.18
Nodes (18): canBlockCell(), clearAllBlockedAisles(), dropRandomAisleBlock(), getNearestWalkableStart(), handleBlockedPathWorkers(), rerouteAllBlockedWorkers(), rerouteWorker(), setDockDelayed() (+10 more)

### Community 23 - "trucks.ts"
Cohesion: 0.24
Nodes (13): finalizeOrderShipment(), completeOutboundLoad(), computeAllowedHorizontalStep(), createInitialTrucks(), enqueueReceivingTasksForTruck(), hasImminentSlaCutoff(), loadOrderIntoDockedTruck(), loadOrderOntoOutboundTruck() (+5 more)

### Community 24 - "missions.test.ts"
Cohesion: 0.18
Nodes (18): processMissionTick(), createPracticeSimulation(), isPracticeStepComplete(), PRACTICE_STEPS, PracticeHudTarget, PracticePhase, PracticeStepId, PracticeStepSpec (+10 more)

### Community 25 - "MissionHudBar.tsx"
Cohesion: 0.39
Nodes (7): formatCountdown(), MissionHudBar(), MissionHudBarProps, promptStyle(), LAYOUT_META, MissionDefinition, ObjectiveStatus

### Community 26 - "PracticeSpotlightOverlay.tsx"
Cohesion: 0.38
Nodes (6): clampRect(), computePopoverStyle(), CutoutRect, PopoverPlacement, PracticeSpotlightOverlay(), PracticeSpotlightOverlayProps

### Community 27 - "port/missions.ts"
Cohesion: 0.13
Nodes (24): PortMissionDebriefModalProps, PortMissionHudBarProps, PortPlayPageProps, emitA(), emitB(), emit(), createPortMissionSimulation(), emitFor() (+16 more)

### Community 28 - "lucide-react"
Cohesion: 0.19
Nodes (11): lucide-react, ArchitectureModalProps, LogisticsTutorialsModal(), LogisticsTutorialsModalProps, LessonAnimation(), LogisticsTutorialsPanel(), LogisticsTutorialsPanelProps, WarehouseLifecycleOperation (+3 more)

### Community 29 - "LeftHudDrawer.tsx"
Cohesion: 0.24
Nodes (13): eventBadgeClass(), EventFilter, EventStreamBar(), EventStreamBarProps, formatTime(), matchesFilter(), alertBadgeStyle(), alertPriority() (+5 more)

### Community 30 - "Oscorp Logistics — Multi-Domain Logistics Operations Simulator & Digital Twin"
Cohesion: 0.15
Nodes (13): 1. Executive Overview & Multi-Domain Pages, 2. Category 1: Warehouse Fulfillment (WMS · `/play`), 3. Category 2: Container Port Terminal (TOS · `/port`), 5. Tech Stack & Project Structure, 6. Local Development & Automated Verification, 6-Mission Progressive Port Campaign (`P01–P06`), At a Glance, Automated Test Coverage (`18` Suites · `78` Tests) (+5 more)

### Community 31 - "ManualPage.tsx"
Cohesion: 0.19
Nodes (10): ChapterNavItem, CHAPTERS, ManualPage(), ManualPageProps, ManualSectionFocus, PORT_LAYOUT_SPECS, PortMiniSvg(), ScopeBadge() (+2 more)

### Community 32 - "ComparisonAnalyticsPanel.tsx"
Cohesion: 0.33
Nodes (9): ComparisonAnalyticsPanel(), handleExportCsv(), handleExportJson(), ComparisonAnalyticsPanelProps, triggerDownload(), buildComparisonCsv(), buildComparisonJson(), ComparisonVerdict (+1 more)

### Community 33 - "tos.ts"
Cohesion: 0.42
Nodes (8): countBuriedUrgentContainers(), isContainerBuried(), refreshStackRiskFlags(), runYardHousekeeping(), simulateYardScramble(), stackHasRehandleRisk(), targetBlockKindFor(), PortEventType

### Community 34 - "MissionDemoModal.tsx"
Cohesion: 0.40
Nodes (5): DEMO_SLIDES, DemoSlideMeta, MissionDemoModal(), MissionDemoModalProps, SlideAnimation()

### Community 35 - "sound.ts"
Cohesion: 0.40
Nodes (5): getAudioContext(), playUiTone(), TONE_PATTERNS, ToneNote, UiToneKind

### Community 36 - "dependencies"
Cohesion: 0.40
Nodes (5): dependencies, lucide-react@^0.511.0, react@^19.1.0, react-dom@^19.1.0, react-dom

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lucide-react` connect `lucide-react` to `helpContent.ts`, `ControlSidebar.tsx`, `PlayPage.tsx`, `DualComparePage.tsx`, `engine/missions.ts`, `lucide-react`, `package.json`, `PortCanvas.tsx`, `port/types.ts`, `PortPlayPage.tsx`, `PortOperationalGuideModal.tsx`, `port/comparison.ts`, `react`, `WarehouseCanvas.tsx`, `MissionHudBar.tsx`, `PracticeSpotlightOverlay.tsx`, `port/missions.ts`, `LeftHudDrawer.tsx`, `ManualPage.tsx`, `ComparisonAnalyticsPanel.tsx`, `MissionDemoModal.tsx`, `dependencies`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
- **Should `engine/simulation.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11341463414634147 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `helpContent.ts`, `ControlSidebar.tsx`, `MissionDemoModal.tsx`, `dependencies`, `DualComparePage.tsx`, `lucide-react`, `package.json`, `PlayPage.tsx`, `PortCanvas.tsx`, `port/types.ts`, `PortPlayPage.tsx`, `PortOperationalGuideModal.tsx`, `port/comparison.ts`, `WarehouseCanvas.tsx`, `PracticeSpotlightOverlay.tsx`, `lucide-react`, `LeftHudDrawer.tsx`, `ManualPage.tsx`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `helpContent.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0967741935483871 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `engine/simulation.ts` to `helpContent.ts`, `README.md`, `lucide-react`, `package.json`, `wms.ts`, `PortCanvas.tsx`, `PortPlayPage.tsx`, `PortOperationalGuideModal.tsx`, `port/comparison.ts`, `port/chaos.ts`, `engine/chaos.ts`, `missions.test.ts`, `port/missions.ts`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `PlayPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11363636363636363 - nodes in this community are weakly interconnected._
- **Should `DualComparePage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09878048780487805 - nodes in this community are weakly interconnected._