import { describe, expect, it } from 'vitest';
import {
  createPracticeSimulation,
  isPracticeStepComplete,
  PRACTICE_STEPS,
  preparePracticeStep,
} from '../engine/practice';
import {
  executeManualAction,
  runAutoReslot,
  setPickingStrategy,
} from '../engine/simulation';

describe('Guided Practice interactive walkthrough (M0)', () => {
  it('defines 10 ordered practice steps across HUD Tour and Hands-On phases with clear descriptions', () => {
    expect(PRACTICE_STEPS.length).toBe(10);
    expect(PRACTICE_STEPS.map((s) => s.id)).toEqual([
      'HUD_TOP_KPI',
      'HUD_LEFT_MONITOR',
      'HUD_RIGHT_OPS',
      'INSPECT_FLOOR',
      'RESLOT',
      'CHANGE_STRATEGY',
      'UNLOAD',
      'RESTOCK',
      'FIX_PRINTER',
      'DISPATCH',
    ]);
    const hudSteps = PRACTICE_STEPS.filter((s) => s.phase === 'HUD_TOUR');
    const handsOnSteps = PRACTICE_STEPS.filter((s) => s.phase === 'HANDS_ON');
    expect(hudSteps.length).toBe(4);
    expect(handsOnSteps.length).toBe(6);

    for (const step of PRACTICE_STEPS) {
      expect(step.title.trim().length).toBeGreaterThan(0);
      expect(step.hudComponentLabel.trim().length).toBeGreaterThan(0);
      expect(step.whatItDoes.trim().length).toBeGreaterThan(25);
      expect(step.instruction.trim().length).toBeGreaterThan(15);
      expect(step.whereHint.trim().length).toBeGreaterThan(0);
    }
  });

  it('requires manual confirmation on HUD Tour steps and completes all 6 hands-on steps sequentially', () => {
    const state = createPracticeSimulation();
    expect(state.missionRules).toBeNull();
    expect(state.manualOperations).toBe(true);

    // Steps 0..3: HUD Tour steps stay open until user clicks Got it / Continue
    for (let i = 0; i < 4; i++) {
      preparePracticeStep(state, i);
      expect(PRACTICE_STEPS[i].requiresConfirm).toBe(true);
      expect(isPracticeStepComplete(state, i)).toBe(false);
    }

    // Step 4: Auto-Reslot (ABC)
    preparePracticeStep(state, 4);
    expect(isPracticeStepComplete(state, 4)).toBe(false);
    expect(runAutoReslot(state)).not.toBeNull();
    expect(isPracticeStepComplete(state, 4)).toBe(true);

    // Step 5: Switch Picking Strategy to Batch
    preparePracticeStep(state, 5);
    expect(isPracticeStepComplete(state, 5)).toBe(false);
    setPickingStrategy(state, 'BATCH');
    expect(isPracticeStepComplete(state, 5)).toBe(true);

    // Step 6: Unload inbound truck
    preparePracticeStep(state, 6);
    expect(isPracticeStepComplete(state, 6)).toBe(false);
    const unloadPrompt = state.manualPrompts.find(
      (p) => p.kind === 'UNLOAD_TRUCK'
    )!;
    expect(unloadPrompt).toBeDefined();
    expect(
      executeManualAction(state, 'UNLOAD_TRUCK', unloadPrompt.targetId)
    ).toBe(true);
    expect(isPracticeStepComplete(state, 6)).toBe(true);

    // Step 7: Restock a low shelf
    preparePracticeStep(state, 7);
    expect(isPracticeStepComplete(state, 7)).toBe(false);
    const restockPrompt = state.manualPrompts.find(
      (p) => p.kind === 'RESTOCK_BIN'
    )!;
    expect(restockPrompt).toBeDefined();
    expect(
      executeManualAction(state, 'RESTOCK_BIN', restockPrompt.targetId)
    ).toBe(true);
    expect(isPracticeStepComplete(state, 7)).toBe(true);

    // Step 8: Fix Pack 1 Printer error
    preparePracticeStep(state, 8);
    expect(isPracticeStepComplete(state, 8)).toBe(false);
    const fixPrompt = state.manualPrompts.find(
      (p) => p.kind === 'RESOLVE_INCIDENT'
    )!;
    expect(fixPrompt).toBeDefined();
    expect(
      executeManualAction(state, 'RESOLVE_INCIDENT', fixPrompt.targetId)
    ).toBe(true);
    expect(isPracticeStepComplete(state, 8)).toBe(true);

    // Step 9: Dispatch full outbound delivery truck
    preparePracticeStep(state, 9);
    expect(isPracticeStepComplete(state, 9)).toBe(false);
    const dispatchPrompt = state.manualPrompts.find(
      (p) => p.kind === 'DISPATCH_TRUCK'
    )!;
    expect(dispatchPrompt).toBeDefined();
    expect(
      executeManualAction(state, 'DISPATCH_TRUCK', dispatchPrompt.targetId)
    ).toBe(true);
    expect(isPracticeStepComplete(state, 9)).toBe(true);
  });
});
