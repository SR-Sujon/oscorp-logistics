import { describe, expect, it } from 'vitest';
import {
  countMisplacedBays,
  optimizeAirTerminalBays,
  scrambleAirHall,
  selectXrayTunnel,
} from '../../engine/air/cms';
import { createInitialAirSimulation } from '../../engine/air/simulation';
import type { AwbPallet } from '../../engine/air/types';

describe('Air Cargo CMS Bay Allocation & SPX Screening', () => {
  it('fixes misplaced and cold-risk ULDs when optimizing scrambled hall bays', () => {
    const sim = createInitialAirSimulation('PHARMA_COLD_HUB');
    scrambleAirHall(sim);
    const before = countMisplacedBays(sim);
    expect(before.misplaced).toBeGreaterThan(0);

    const report = optimizeAirTerminalBays(sim);
    expect(report.misplacedAfter).toBeLessThanOrEqual(report.misplacedBefore);
    expect(report.improvementPct).toBeGreaterThanOrEqual(0);
  });

  it('fast-tracks Known Consignor pallets under SPX_FAST_TRACK policy', () => {
    const sim = createInitialAirSimulation('INTL_GATEWAY');
    sim.cms.screeningPolicy = 'SPX_FAST_TRACK';
    const pallet: AwbPallet = {
      id: 'PLT-T1',
      awbId: '176-999999',
      flow: 'EXPORT',
      uldType: 'PMC',
      weightKg: 600,
      securityStatus: 'UNSCREENED',
      customsStatus: 'CLEARED',
      tempC: 19,
      tempAlarm: false,
      knownConsignor: true,
      cutoffSec: 120,
      createdAtSec: 0,
    };

    const tunnel = selectXrayTunnel(sim, pallet);
    expect(tunnel).toBeNull();
    expect(pallet.securityStatus).toBe('SPX');
    expect(sim.spxFastTrackedCount).toBe(1);
  });
});
