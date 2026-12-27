# Graph Report - oscorp-logistics  (2026-12-27)

## Corpus Check
- 92 files · ~137,139 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 837 nodes · 2645 edges · 35 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1210dd6c`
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
- vitest
- port/simulation.ts
- vercel.json
- PortCanvas.tsx
- PortControlSidebar.tsx
- react
- PortOperationalGuideModal.tsx
- port/comparison.ts
- port/types.ts
- engine/types.ts
- TopBar.tsx
- engine/layout.ts
- WarehouseCanvas.tsx
- engine/chaos.ts
- trucks.ts
- PortCanvas.tsx
- MissionHudBar.tsx
- PracticeSpotlightOverlay.tsx
- KpiStrip.tsx
- lucide-react
- LeftHudDrawer.tsx
- Oscorp Logistics — Multi-Domain Logistics Operations Simulator & Digital Twin
- ManualPage.tsx
- PortLeftHudDrawer.tsx
- PortTutorialsModal.tsx
- MissionDemoModal.tsx

## God Nodes (most connected - your core abstractions)
1. `PlayPage()` - 50 edges
2. `PortPlayPage()` - 40 edges
3. `lucide-react` - 37 edges
4. `react` - 34 edges
5. `appendPortEvent()` - 29 edges
6. `createInitialSimulation()` - 27 edges
7. `stepSimulation()` - 25 edges
8. `createInitialPortSimulation()` - 24 edges
9. `stepPortSimulation()` - 24 edges
10. `PortUiSnapshot` - 20 edges

## Surprising Connections (you probably didn't know these)
- `4. System Architecture & Production Enterprise Mapping` --references--> `YardStack`  [INFERRED]
  README.md → src/engine/port/types.ts
- `Physics Realism, Deadlock Freedom & Visual Clarity` --references--> `buildOrthogonalRoadPath()`  [INFERRED]
  README.md → src/engine/port/simulation.ts
- `Physics Realism, Deadlock Freedom & Visual Clarity` --references--> `lerpAngle()`  [INFERRED]
  README.md → src/engine/port/simulation.ts
- `4. System Architecture & Production Enterprise Mapping` --references--> `LotBatch`  [INFERRED]
  README.md → src/engine/types.ts
- `4. System Architecture & Production Enterprise Mapping` --references--> `RackBin`  [INFERRED]
  README.md → src/engine/types.ts

## Import Cycles
- None detected.

## Communities (35 total, 0 thin omitted)

### Community 0 - "engine/simulation.ts"
Cohesion: 0.13
Nodes (30): retryPendingDlqEntries(), advanceWorkerAlongPath(), completeOutboundLoad(), createOrder(), decayLaneOffset(), drainBackpressureBuffer(), enqueueOrder(), getFloorWipCount() (+22 more)

### Community 1 - "helpContent.ts"
Cohesion: 0.12
Nodes (17): computeCardPosition(), OnboardingTourProps, TargetRect, GuideTab, GLOSSARY_ITEMS, GlossaryCategory, GlossaryItem, SCENARIO_PLAYBOOKS (+9 more)

### Community 2 - "ControlSidebar.tsx"
Cohesion: 0.15
Nodes (22): ALLOCATION_DESCRIPTIONS, ALLOCATION_UNLOCK, ControlSidebar, ControlSidebarProps, PICKING_DESCRIPTIONS, PICKING_UNLOCK, ROUTING_DESCRIPTIONS, ROUTING_UNLOCK (+14 more)

### Community 3 - "PlayPage.tsx"
Cohesion: 0.11
Nodes (36): OnboardingTour(), ArchitectureModal, buildInitialState(), MissionDemoModal, OperationalGuideModal, PlayPage(), takeUiSnapshot(), PracticeCoachBar() (+28 more)

### Community 4 - "DualComparePage.tsx"
Cohesion: 0.08
Nodes (43): ComparisonAnalyticsPanel(), handleExportCsv(), handleExportJson(), ComparisonAnalyticsPanelProps, triggerDownload(), ALLOC_OPTIONS, COMPARE_INSETS, DualComparePage() (+35 more)

### Community 5 - "engine/missions.ts"
Cohesion: 0.16
Nodes (20): MissionDebriefModal(), MissionDebriefModalProps, PlayPageProps, createMissionSimulation(), getMissionById(), MissionDifficulty, MissionObjectiveType, MissionResult (+12 more)

### Community 6 - "lucide-react"
Cohesion: 0.07
Nodes (50): App(), DualComparePage, ManualPage, parseRouteFromLocation(), PlayPage, PortDualComparePage, PortPlayPage, RouteState (+42 more)

### Community 7 - "package.json"
Cohesion: 0.08
Nodes (29): dependencies, lucide-react@^0.511.0, react@^19.1.0, react-dom@^19.1.0, devDependencies, tailwindcss@^4.1.7, @tailwindcss/vite@^4.1.7, @types/react@^19.1.4 (+21 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 9 - "vitest"
Cohesion: 0.14
Nodes (24): vitest, buildWarehouseBlueprint(), createDeterministicLots(), createSeededSkus(), getDriftedSkuForBinIndex(), zoneForCoords(), DIRS, findPath() (+16 more)

### Community 10 - "port/simulation.ts"
Cohesion: 0.05
Nodes (117): Physics Realism, Deadlock Freedom & Visual Clarity, PortControlSidebar, PortMissionDebriefModal(), PortMissionDebriefModalProps, PortMissionHudBar(), PortMissionHudBarProps, buildInitial(), PortOperationalGuideModal (+109 more)

### Community 11 - "vercel.json"
Cohesion: 0.33
Nodes (5): buildCommand, framework, outputDirectory, rewrites, $schema

### Community 12 - "PortCanvas.tsx"
Cohesion: 0.11
Nodes (24): BERTH_POCKET_Y, BlockSpec, buildPortBlueprint(), computeVerticalAvenues(), CRANE_LOAD_Y, FAIRWAY_Y, GATE_LANE_Y, getBerthVesselLength() (+16 more)

### Community 13 - "PortControlSidebar.tsx"
Cohesion: 0.27
Nodes (18): PORT_LAYOUT_IDS, PortControlSidebarProps, PortSidebarTab, PortUiSnapshot, PortCompareConfig, CraneDispatchStrategy, PortChaosConfig, PortDlqEntry (+10 more)

### Community 14 - "react"
Cohesion: 0.27
Nodes (6): react, ArchitectureModalProps, PortKpiStrip, Sparkline(), SparklineProps, PORT_TOOLTIPS

### Community 15 - "PortOperationalGuideModal.tsx"
Cohesion: 0.15
Nodes (20): MachineMiniSvg(), PortGuideTab, PortOperationalGuideModal(), PortOperationalGuideModalProps, PORT_GLOSSARY_ITEMS, PORT_LIFECYCLE_OPERATIONS, PORT_MACHINES_GUIDE, PORT_SCENARIO_PLAYBOOKS (+12 more)

### Community 16 - "port/comparison.ts"
Cohesion: 0.16
Nodes (20): COMPARE_INSETS, COMPARE_OVERLAYS, downloadFile(), PortDualComparePage(), handleFastForward(), PortDualComparePageProps, createPortComparisonPair(), evaluatePortComparisonVerdict() (+12 more)

### Community 17 - "port/types.ts"
Cohesion: 0.09
Nodes (24): PortBlueprint, Berth, ContainerCargoType, ContainerFlow, ContainerSize, CustomsStatus, DrayageTruck, DrayageTruckPhase (+16 more)

### Community 18 - "engine/types.ts"
Cohesion: 0.10
Nodes (19): AbcClass, ActiveIncident, CellType, ConveyorParcel, DlqReason, DlqStatus, IncidentKind, IncidentStatus (+11 more)

### Community 19 - "TopBar.tsx"
Cohesion: 0.19
Nodes (10): InfoTooltip(), InfoTooltipProps, PopoverCoords, OperationalGuideModalProps, formatShiftTimer(), SimSpeed, TopBar, TopBarProps (+2 more)

### Community 20 - "engine/layout.ts"
Cohesion: 0.16
Nodes (19): 4. System Architecture & Production Enterprise Mapping, HoverInfo, GRID_HEIGHT, GRID_WIDTH, LAYOUT_SPECS, LayoutSpec, RackColumnPair, WarehouseBlueprint (+11 more)

### Community 21 - "WarehouseCanvas.tsx"
Cohesion: 0.18
Nodes (14): CanvasLocatePing, CanvasSafeInsets, DEFAULT_INSETS, drawTruck(), heatColor(), WarehouseCanvas, WarehouseCanvasProps, ZONE_BANDS (+6 more)

### Community 22 - "engine/chaos.ts"
Cohesion: 0.23
Nodes (16): canBlockCell(), clearAllBlockedAisles(), dropRandomAisleBlock(), finalizeOrderShipment(), getNearestWalkableStart(), handleBlockedPathWorkers(), rerouteAllBlockedWorkers(), rerouteWorker() (+8 more)

### Community 23 - "trucks.ts"
Cohesion: 0.23
Nodes (15): assignMachineChores(), computeMetrics(), executeManualAction(), setSandboxOperationMode(), computeAllowedHorizontalStep(), createInitialTrucks(), dispatchInboundSupplyTruck(), enqueueReceivingTasksForTruck() (+7 more)

### Community 24 - "PortCanvas.tsx"
Cohesion: 0.26
Nodes (18): ActionHitBox, containerColor(), DEFAULT_INSETS, drawContainerShip(), drawCorrugatedBox(), drawDrayageTruck(), drawLandsideCrane(), drawRailTrain() (+10 more)

### Community 25 - "MissionHudBar.tsx"
Cohesion: 0.43
Nodes (6): formatCountdown(), MissionHudBar(), MissionHudBarProps, promptStyle(), LAYOUT_META, ObjectiveStatus

### Community 26 - "PracticeSpotlightOverlay.tsx"
Cohesion: 0.38
Nodes (6): clampRect(), computePopoverStyle(), CutoutRect, PopoverPlacement, PracticeSpotlightOverlay(), PracticeSpotlightOverlayProps

### Community 27 - "KpiStrip.tsx"
Cohesion: 0.31
Nodes (12): TwinPaneConfigBarProps, KpiStrip, KpiStripProps, routingLabel(), CompareConfig, MissionObjectiveSpec, AllocationStrategy, MetricsSnapshot (+4 more)

### Community 28 - "lucide-react"
Cohesion: 0.25
Nodes (10): lucide-react, LogisticsTutorialsModal(), LogisticsTutorialsModalProps, LessonAnimation(), LogisticsTutorialsPanel(), LogisticsTutorialsPanelProps, OperationalGuideModal(), LOGISTICS_LESSONS (+2 more)

### Community 29 - "LeftHudDrawer.tsx"
Cohesion: 0.24
Nodes (13): eventBadgeClass(), EventFilter, EventStreamBar(), EventStreamBarProps, formatTime(), matchesFilter(), alertBadgeStyle(), alertPriority() (+5 more)

### Community 30 - "Oscorp Logistics — Multi-Domain Logistics Operations Simulator & Digital Twin"
Cohesion: 0.17
Nodes (12): 1. Executive Overview & Multi-Domain Pages, 2. Category 1: Warehouse Fulfillment (WMS · `/play`), 3. Category 2: Container Port Terminal (TOS · `/port`), 5. Tech Stack & Project Structure, 6. Local Development & Automated Verification, 6-Mission Progressive Port Campaign (`P01–P06`), At a Glance, Automated Test Coverage (`18` Suites · `78` Tests) (+4 more)

### Community 31 - "ManualPage.tsx"
Cohesion: 0.14
Nodes (14): ChapterNavItem, CHAPTERS, ManualPage(), ManualPageProps, ManualSectionFocus, PORT_LAYOUT_SPECS, PortMiniSvg(), ScopeBadge() (+6 more)

### Community 32 - "PortLeftHudDrawer.tsx"
Cohesion: 0.31
Nodes (9): PortKpiStripProps, fmtSec(), PortLeftHudDrawer, PortLeftHudDrawerProps, PortEvent, PortManualPrompt, PortMetricsSnapshot, PortTelemetryPoint (+1 more)

### Community 33 - "PortTutorialsModal.tsx"
Cohesion: 0.33
Nodes (7): PortTutorialsModal(), PortTutorialsModalProps, PortLessonAnimation(), PortTutorialsPanel(), PortTutorialsPanelProps, PortLifecycleOperation, PortLessonId

### Community 34 - "MissionDemoModal.tsx"
Cohesion: 0.40
Nodes (5): DEMO_SLIDES, DemoSlideMeta, MissionDemoModal(), MissionDemoModalProps, SlideAnimation()

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lucide-react` connect `lucide-react` to `helpContent.ts`, `ControlSidebar.tsx`, `PlayPage.tsx`, `DualComparePage.tsx`, `engine/missions.ts`, `lucide-react`, `package.json`, `port/simulation.ts`, `PortControlSidebar.tsx`, `react`, `PortOperationalGuideModal.tsx`, `port/comparison.ts`, `TopBar.tsx`, `WarehouseCanvas.tsx`, `PortCanvas.tsx`, `MissionHudBar.tsx`, `PracticeSpotlightOverlay.tsx`, `KpiStrip.tsx`, `LeftHudDrawer.tsx`, `ManualPage.tsx`, `PortLeftHudDrawer.tsx`, `PortTutorialsModal.tsx`, `MissionDemoModal.tsx`?**
  _High betweenness centrality (0.141) - this node is a cross-community bridge._
- **Should `engine/simulation.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `helpContent.ts`, `ControlSidebar.tsx`, `PlayPage.tsx`, `DualComparePage.tsx`, `lucide-react`, `package.json`, `port/simulation.ts`, `PortControlSidebar.tsx`, `PortOperationalGuideModal.tsx`, `port/comparison.ts`, `TopBar.tsx`, `WarehouseCanvas.tsx`, `PortCanvas.tsx`, `PracticeSpotlightOverlay.tsx`, `KpiStrip.tsx`, `lucide-react`, `LeftHudDrawer.tsx`, `ManualPage.tsx`, `PortLeftHudDrawer.tsx`, `PortTutorialsModal.tsx`, `MissionDemoModal.tsx`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Should `helpContent.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11904761904761904 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `vitest` to `PlayPage.tsx`, `DualComparePage.tsx`, `engine/missions.ts`, `lucide-react`, `package.json`, `port/simulation.ts`, `PortCanvas.tsx`, `PortOperationalGuideModal.tsx`, `port/comparison.ts`, `engine/chaos.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `PlayPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10609756097560975 - nodes in this community are weakly interconnected._
- **Should `DualComparePage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08244897959183674 - nodes in this community are weakly interconnected._