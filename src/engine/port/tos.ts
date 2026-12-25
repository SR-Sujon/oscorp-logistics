import type {
  Container,
  PortEventType,
  PortSimulationState,
  YardBlockKind,
  YardGroomReport,
  YardStack,
} from './types';

function targetBlockKindFor(container: Container): YardBlockKind {
  if (container.cargoType === 'REEFER') return 'REEFER';
  if (container.cargoType === 'HAZMAT') return 'HAZMAT';
  if (container.flow === 'IMPORT') return 'IMPORT';
  return 'EXPORT';
}

export function isContainerBuried(stack: YardStack, tierIndex: number): boolean {
  const c = stack.tiers[tierIndex];
  if (!c) return false;
  for (let j = tierIndex + 1; j < stack.tiers.length; j++) {
    if (stack.tiers[j].departureDueSec > c.departureDueSec + 4) {
      return true;
    }
  }
  return false;
}

export function countBuriedUrgentContainers(
  state: PortSimulationState
): number {
  let count = 0;
  for (const stack of state.yardStackList) {
    for (let i = 0; i < stack.tiers.length - 1; i++) {
      if (isContainerBuried(stack, i)) {
        count += 1;
      }
    }
  }
  return count;
}

export function stackHasRehandleRisk(stack: YardStack): boolean {
  for (let i = 0; i < stack.tiers.length - 1; i++) {
    if (isContainerBuried(stack, i)) return true;
  }
  return false;
}

export function refreshStackRiskFlags(state: PortSimulationState): void {
  for (const stack of state.yardStackList) {
    stack.hasRehandleRisk = stackHasRehandleRisk(stack);
  }
}

export function selectYardStackForContainer(
  state: PortSimulationState,
  container: Container,
  originX: number
): YardStack | null {
  const available = state.yardStackList.filter(
    (s) => s.tiers.length < s.maxTiers
  );
  if (available.length === 0) return null;

  const strategy = state.tos.stackingStrategy;
  const preferredKind = targetBlockKindFor(container);

  if (strategy === 'NEAREST') {
    let best = available[0];
    let bestScore = Infinity;
    for (const s of available) {
      const dist = Math.abs(s.x - originX);
      // Slight penalty only if stack is nearly full so containers spread realistically
      const score = dist + s.tiers.length * 0.4;
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    return best;
  }

  if (strategy === 'SEGREGATED') {
    const matching = available.filter((s) => s.blockKind === preferredKind);
    const pool = matching.length > 0 ? matching : available;
    let best = pool[0];
    let bestScore = Infinity;
    for (const s of pool) {
      const score = s.tiers.length * 2.5 + Math.abs(s.x - originX) * 0.6;
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    return best;
  }

  // DEPARTURE_AWARE: match block kind AND avoid burying earlier-departure boxes
  const matching = available.filter((s) => s.blockKind === preferredKind);
  const pool = matching.length > 0 ? matching : available;

  let best = pool[0];
  let bestScore = Infinity;
  for (const s of pool) {
    let penalty = Math.abs(s.x - originX) * 0.25;
    if (s.tiers.length === 0) {
      penalty -= 8;
    } else {
      const minBelowDue = Math.min(...s.tiers.map((t) => t.departureDueSec));
      if (container.departureDueSec <= minBelowDue) {
        // Placing a more-urgent box on top is ideal (zero rehandles!)
        penalty -= 20;
      } else {
        // Placing a later-departure box on top of an urgent box is bad!
        penalty += 45 + s.tiers.length * 8;
      }
    }
    if (s.tiers.length >= s.maxTiers - 1) penalty += 5;

    if (penalty < bestScore) {
      bestScore = penalty;
      best = s;
    }
  }
  return best;
}

export function placeContainerInStack(
  state: PortSimulationState,
  stackId: string,
  container: Container
): boolean {
  const stack = state.yardStacks[stackId];
  if (!stack || stack.tiers.length >= stack.maxTiers) return false;
  stack.tiers.push(container);
  return true;
}

export function extractContainerFromStack(
  state: PortSimulationState,
  stackId: string,
  containerId: string,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): { container: Container | null; rehandles: number } {
  const stack = state.yardStacks[stackId];
  if (!stack) return { container: null, rehandles: 0 };

  const idx = stack.tiers.findIndex((c) => c.id === containerId);
  if (idx === -1) return { container: null, rehandles: 0 };

  const blockingAbove = stack.tiers.slice(idx + 1);
  const target = stack.tiers[idx];
  stack.tiers.splice(idx);

  let rehandles = 0;
  for (let b = blockingAbove.length - 1; b >= 0; b--) {
    const blocker = blockingAbove[b];
    blocker.rehandleCount += 1;
    rehandles += 1;
    state.totalRehandles += 1;

    // Move blocker to an alternate non-full stack (preferring same block)
    const sameBlockAlt = state.yardStackList.find(
      (s) =>
        s.id !== stack.id &&
        s.blockId === stack.blockId &&
        s.tiers.length < s.maxTiers
    );
    const anyAlt =
      sameBlockAlt ??
      state.yardStackList.find(
        (s) => s.id !== stack.id && s.tiers.length < s.maxTiers
      );

    if (anyAlt) {
      anyAlt.tiers.push(blocker);
    } else {
      // Conserve container safely back on the same stack if yard is 100% full
      stack.tiers.push(blocker);
    }

    const yardCrane = state.yardCranes.find((c) => c.blockId === stack.blockId);
    if (yardCrane) {
      yardCrane.rehandlesCount += 1;
      yardCrane.state = 'REHANDLING';
      yardCrane.timerSec = Math.max(yardCrane.timerSec, 1.4);
      yardCrane.x = stack.x;
    }
  }

  if (rehandles > 0 && emitEvent) {
    emitEvent(
      'CONTAINER_REHANDLED',
      `Rehandled ${rehandles} box${rehandles > 1 ? 'es' : ''} in ${stack.code} to access ${target.id}`,
      stack.id
    );
  }

  return { container: target, rehandles };
}

export function findReadyContainerForFlow(
  state: PortSimulationState,
  flow: 'IMPORT' | 'EXPORT',
  requireClearedCustoms = false
): { stack: YardStack; container: Container; rehandlesNeeded: number } | null {
  let best: {
    stack: YardStack;
    container: Container;
    rehandlesNeeded: number;
    score: number;
  } | null = null;

  for (const stack of state.yardStackList) {
    for (let i = 0; i < stack.tiers.length; i++) {
      const c = stack.tiers[i];
      if (flow === 'IMPORT' && c.flow !== 'IMPORT') continue;
      if (
        flow === 'EXPORT' &&
        c.flow !== 'EXPORT' &&
        c.flow !== 'TRANSSHIP'
      ) {
        continue;
      }
      if (requireClearedCustoms && c.customsStatus !== 'CLEARED') continue;

      const rehandlesNeeded = stack.tiers.length - 1 - i;
      const score =
        state.tos.stackingStrategy === 'DEPARTURE_AWARE'
          ? rehandlesNeeded * 25 + c.departureDueSec * 0.2
          : c.departureDueSec * 0.4 + rehandlesNeeded * 3;

      if (!best || score < best.score) {
        best = { stack, container: c, rehandlesNeeded, score };
      }
    }
  }

  if (!best) return null;
  return {
    stack: best.stack,
    container: best.container,
    rehandlesNeeded: best.rehandlesNeeded,
  };
}

export function runYardHousekeeping(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): YardGroomReport {
  const buriedBefore = countBuriedUrgentContainers(state);
  let reorderedStacks = 0;

  for (const stack of state.yardStackList) {
    if (stack.tiers.length <= 1) continue;
    const hadRisk = stackHasRehandleRisk(stack);
    // Sort so earliest departureDueSec is on TOP (end of array)
    const sorted = [...stack.tiers].sort(
      (a, b) => b.departureDueSec - a.departureDueSec
    );
    let changed = false;
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].id !== stack.tiers[i].id) {
        changed = true;
        break;
      }
    }
    if (changed || hadRisk) {
      stack.tiers = sorted;
      reorderedStacks += 1;
    }
  }

  // Also move misplaced reefer/hazmat containers if target blocks have room
  for (const stack of state.yardStackList) {
    for (let i = stack.tiers.length - 1; i >= 0; i--) {
      const c = stack.tiers[i];
      const desired = targetBlockKindFor(c);
      if (stack.blockKind === desired) continue;
      if (c.cargoType !== 'REEFER' && c.cargoType !== 'HAZMAT') continue;

      const targetStack = state.yardStackList.find(
        (s) => s.blockKind === desired && s.tiers.length < s.maxTiers
      );
      if (targetStack) {
        stack.tiers.splice(i, 1);
        targetStack.tiers.push(c);
        targetStack.tiers.sort((a, b) => b.departureDueSec - a.departureDueSec);
        reorderedStacks += 1;
      }
    }
  }

  const buriedAfter = countBuriedUrgentContainers(state);
  const estimatedRehandleSavingsPct =
    buriedBefore > 0
      ? Math.round(((buriedBefore - buriedAfter) / buriedBefore) * 100)
      : 0;

  const report: YardGroomReport = {
    reorderedStacks,
    buriedBefore,
    buriedAfter,
    estimatedRehandleSavingsPct,
    executedAtSec: state.simSeconds,
  };

  state.lastGroomReport = report;
  state.isYardGroomed = true;
  state.groomingsUsed += 1;

  if (emitEvent) {
    emitEvent(
      'YARD_GROOMED',
      `Yard grooming reordered ${reorderedStacks} stacks · buried urgent ${buriedBefore} → ${buriedAfter} (${estimatedRehandleSavingsPct}% fewer rehandles)`
    );
  }

  return report;
}

export function simulateYardScramble(
  state: PortSimulationState,
  emitEvent?: (type: PortEventType, message: string, entityId?: string) => void
): void {
  for (const stack of state.yardStackList) {
    if (stack.tiers.length >= 2) {
      // Put earliest departure at the BOTTOM (index 0) to guarantee realistic rehandle pressure
      stack.tiers.sort((a, b) => a.departureDueSec - b.departureDueSec);
    }
  }
  state.isYardGroomed = false;
  if (emitEvent) {
    emitEvent(
      'CHAOS_INJECTED',
      `Yard stacks scrambled — ${countBuriedUrgentContainers(state)} urgent boxes now buried`
    );
  }
}
