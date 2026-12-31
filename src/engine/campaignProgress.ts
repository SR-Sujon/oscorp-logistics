import type { MissionRank } from './missions';

export const CAMPAIGN_STORAGE_KEY = 'oscorp_campaign_progress_v1';
export const MISSION_DEMO_STORAGE_KEY = 'oscorp_mission_demo_seen_v1';
const MASTER_UNLOCK_CODE = 'SRS49';

export function verifyUnlockCode(input: string): boolean {
  return input.trim() === MASTER_UNLOCK_CODE;
}

export interface MissionCompletionRecord {
  bestRank: Exclude<MissionRank, 'F'>;
  bestScore: number;
  stars: 1 | 2 | 3;
}

export interface CampaignProgress {
  completed: Record<number, MissionCompletionRecord>;
  unlockAll: boolean;
}

const RANK_PRIORITY: Record<Exclude<MissionRank, 'F'>, number> = {
  C: 1,
  B: 2,
  A: 3,
  S: 4,
};

export function loadCampaignProgress(): CampaignProgress {
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) {
      return { completed: {}, unlockAll: false };
    }
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    return {
      completed: parsed.completed ?? {},
      unlockAll: Boolean(parsed.unlockAll),
    };
  } catch {
    return { completed: {}, unlockAll: false };
  }
}

export function saveCampaignProgress(progress: CampaignProgress): void {
  try {
    window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage restrictions
  }
}

export function recordMissionCompletion(
  progress: CampaignProgress,
  missionId: number,
  rank: MissionRank,
  score: number,
  stars: 0 | 1 | 2 | 3
): CampaignProgress {
  if (rank === 'F' || stars === 0) return progress;

  const existing = progress.completed[missionId];
  const nextRank =
    existing && RANK_PRIORITY[existing.bestRank] > RANK_PRIORITY[rank]
      ? existing.bestRank
      : rank;
  const nextStars = (existing ? Math.max(existing.stars, stars) : stars) as
    | 1
    | 2
    | 3;
  const nextScore = existing ? Math.max(existing.bestScore, score) : score;

  const updated: CampaignProgress = {
    ...progress,
    completed: {
      ...progress.completed,
      [missionId]: {
        bestRank: nextRank,
        bestScore: nextScore,
        stars: nextStars,
      },
    },
  };
  saveCampaignProgress(updated);
  return updated;
}

export function setUnlockAllMissions(
  progress: CampaignProgress,
  unlockAll: boolean
): CampaignProgress {
  const updated: CampaignProgress = { ...progress, unlockAll };
  saveCampaignProgress(updated);
  return updated;
}

export function resetCampaignProgress(): CampaignProgress {
  const fresh: CampaignProgress = { completed: {}, unlockAll: false };
  saveCampaignProgress(fresh);
  try {
    window.localStorage.removeItem(MISSION_DEMO_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
  return fresh;
}

export function isMissionUnlocked(
  progress: CampaignProgress,
  missionId: number
): boolean {
  if (missionId <= 1 || progress.unlockAll) return true;
  return Boolean(progress.completed[missionId - 1]);
}

export function getNextRecommendedMissionId(
  progress: CampaignProgress,
  totalMissions: number
): number {
  for (let i = 1; i <= totalMissions; i++) {
    if (!progress.completed[i]) return i;
  }
  return totalMissions;
}

export const PORT_CAMPAIGN_STORAGE_KEY = 'oscorp_port_campaign_progress_v1';

export function loadPortCampaignProgress(): CampaignProgress {
  try {
    const raw = window.localStorage.getItem(PORT_CAMPAIGN_STORAGE_KEY);
    if (!raw) {
      return { completed: {}, unlockAll: false };
    }
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    return {
      completed: parsed.completed ?? {},
      unlockAll: Boolean(parsed.unlockAll),
    };
  } catch {
    return { completed: {}, unlockAll: false };
  }
}

export function savePortCampaignProgress(progress: CampaignProgress): void {
  try {
    window.localStorage.setItem(
      PORT_CAMPAIGN_STORAGE_KEY,
      JSON.stringify(progress)
    );
  } catch {
    // Ignore storage restrictions
  }
}

export function recordPortMissionCompletion(
  progress: CampaignProgress,
  missionId: number,
  rank: MissionRank,
  score: number,
  stars: 0 | 1 | 2 | 3
): CampaignProgress {
  if (rank === 'F' || stars === 0) return progress;

  const existing = progress.completed[missionId];
  const nextRank =
    existing && RANK_PRIORITY[existing.bestRank] > RANK_PRIORITY[rank]
      ? existing.bestRank
      : rank;
  const nextStars = (existing ? Math.max(existing.stars, stars) : stars) as
    | 1
    | 2
    | 3;
  const nextScore = existing ? Math.max(existing.bestScore, score) : score;

  const updated: CampaignProgress = {
    ...progress,
    completed: {
      ...progress.completed,
      [missionId]: {
        bestRank: nextRank,
        bestScore: nextScore,
        stars: nextStars,
      },
    },
  };
  savePortCampaignProgress(updated);
  return updated;
}

export function setUnlockAllPortMissions(
  progress: CampaignProgress,
  unlockAll: boolean
): CampaignProgress {
  const updated: CampaignProgress = { ...progress, unlockAll };
  savePortCampaignProgress(updated);
  return updated;
}

export function resetPortCampaignProgress(): CampaignProgress {
  const fresh: CampaignProgress = { completed: {}, unlockAll: false };
  savePortCampaignProgress(fresh);
  return fresh;
}

export const AIR_CAMPAIGN_STORAGE_KEY = 'oscorp_air_campaign_progress_v1';

export function loadAirCampaignProgress(): CampaignProgress {
  try {
    const raw = window.localStorage.getItem(AIR_CAMPAIGN_STORAGE_KEY);
    if (!raw) {
      return { completed: {}, unlockAll: false };
    }
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    return {
      completed: parsed.completed ?? {},
      unlockAll: Boolean(parsed.unlockAll),
    };
  } catch {
    return { completed: {}, unlockAll: false };
  }
}

export function saveAirCampaignProgress(progress: CampaignProgress): void {
  try {
    window.localStorage.setItem(
      AIR_CAMPAIGN_STORAGE_KEY,
      JSON.stringify(progress)
    );
  } catch {
    // Ignore storage restrictions
  }
}

export function recordAirMissionCompletion(
  progress: CampaignProgress,
  missionId: number,
  rank: MissionRank,
  score: number,
  stars: 0 | 1 | 2 | 3
): CampaignProgress {
  if (rank === 'F' || stars === 0) return progress;

  const existing = progress.completed[missionId];
  const nextRank =
    existing && RANK_PRIORITY[existing.bestRank] > RANK_PRIORITY[rank]
      ? existing.bestRank
      : rank;
  const nextStars = (existing ? Math.max(existing.stars, stars) : stars) as
    | 1
    | 2
    | 3;
  const nextScore = existing ? Math.max(existing.bestScore, score) : score;

  const updated: CampaignProgress = {
    ...progress,
    completed: {
      ...progress.completed,
      [missionId]: {
        bestRank: nextRank,
        bestScore: nextScore,
        stars: nextStars,
      },
    },
  };
  saveAirCampaignProgress(updated);
  return updated;
}

export function setUnlockAllAirMissions(
  progress: CampaignProgress,
  unlockAll: boolean
): CampaignProgress {
  const updated: CampaignProgress = { ...progress, unlockAll };
  saveAirCampaignProgress(updated);
  return updated;
}

export function resetAirCampaignProgress(): CampaignProgress {
  const fresh: CampaignProgress = { completed: {}, unlockAll: false };
  saveAirCampaignProgress(fresh);
  return fresh;
}
