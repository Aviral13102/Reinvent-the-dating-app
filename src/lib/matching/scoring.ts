import type {
  CompatibilityBreakdown,
  Intent,
  Profile,
  QuizResponse,
} from "@/types/domain";

/** Adjacency graph for Bengaluru launch neighbourhoods (0..1 proximity score) */
const NEIGHBOURHOOD_PROXIMITY: Record<string, Record<string, number>> = {
  Indiranagar: {
    Indiranagar: 1.0,
    Ulsoor: 0.92,
    Koramangala: 0.85,
    "Church Street": 0.82,
    "HSR Layout": 0.72,
    Whitefield: 0.62,
    Jayanagar: 0.6,
  },
  Koramangala: {
    Koramangala: 1.0,
    "HSR Layout": 0.92,
    Indiranagar: 0.85,
    Jayanagar: 0.82,
    "Church Street": 0.72,
    Ulsoor: 0.7,
    Whitefield: 0.55,
  },
  "HSR Layout": {
    "HSR Layout": 1.0,
    Koramangala: 0.92,
    Jayanagar: 0.78,
    Indiranagar: 0.72,
    "Church Street": 0.62,
    Ulsoor: 0.6,
    Whitefield: 0.52,
  },
  Whitefield: {
    Whitefield: 1.0,
    Indiranagar: 0.62,
    Ulsoor: 0.58,
    Koramangala: 0.55,
    "Church Street": 0.52,
    "HSR Layout": 0.52,
    Jayanagar: 0.45,
  },
  "Church Street": {
    "Church Street": 1.0,
    Ulsoor: 0.9,
    Indiranagar: 0.82,
    Koramangala: 0.72,
    Jayanagar: 0.72,
    "HSR Layout": 0.62,
    Whitefield: 0.52,
  },
  Jayanagar: {
    Jayanagar: 1.0,
    Koramangala: 0.82,
    "HSR Layout": 0.78,
    "Church Street": 0.72,
    Indiranagar: 0.6,
    Ulsoor: 0.58,
    Whitefield: 0.45,
  },
  Ulsoor: {
    Ulsoor: 1.0,
    Indiranagar: 0.92,
    "Church Street": 0.9,
    Koramangala: 0.7,
    "HSR Layout": 0.6,
    Whitefield: 0.58,
    Jayanagar: 0.58,
  },
};

export function pairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
}

export function getProximityScore(hoodA: string, hoodB: string): number {
  if (hoodA === hoodB) return 1.0;
  return NEIGHBOURHOOD_PROXIMITY[hoodA]?.[hoodB] ?? 0.5;
}

function intentCompatibility(a: Intent, b: Intent): number {
  if (a === b) return 1.0;
  if (
    (a === "serious" && b === "open") ||
    (a === "open" && b === "serious")
  ) {
    return 0.72;
  }
  if (
    (a === "open" && b === "friends_first") ||
    (a === "friends_first" && b === "open")
  ) {
    return 0.68;
  }
  // serious vs friends_first -> mismatch
  return 0.25;
}

function vectorSimilarity(vecA: number[], vecB: number[], indices: number[]): number {
  if (indices.length === 0) return 0.5;
  let totalDiff = 0;
  for (const idx of indices) {
    const a = vecA[idx] ?? 0.5;
    const b = vecB[idx] ?? 0.5;
    totalDiff += Math.abs(a - b);
  }
  return Math.max(0, 1 - totalDiff / indices.length);
}

export interface EligibilityOptions {
  city?: string;
  nowMs?: number;
  existingPairKeys?: Set<string>;
  blockedPairKeys?: Set<string>;
}

export function isEligibleUser(profile: Profile, nowMs = Date.now(), city?: string): boolean {
  if (profile.role === "admin") return false;
  if (profile.verification_status !== "verified") return false;
  if (profile.waitlist_status !== "active") return false;
  if (profile.is_graduated) return false;
  if (city && profile.city.toLowerCase() !== city.toLowerCase()) return false;
  if (profile.cooldown_until && new Date(profile.cooldown_until).getTime() > nowMs) {
    return false;
  }
  return true;
}

export function isEligiblePair(
  a: Profile,
  b: Profile,
  options: EligibilityOptions = {}
): boolean {
  if (a.id === b.id) return false;
  const nowMs = options.nowMs ?? Date.now();
  if (!isEligibleUser(a, nowMs, options.city) || !isEligibleUser(b, nowMs, options.city)) {
    return false;
  }
  if (a.city.toLowerCase() !== b.city.toLowerCase()) return false;

  // Mutual gender / orientation fit
  if (!a.interested_in.includes(b.gender) || !b.interested_in.includes(a.gender)) {
    return false;
  }

  // Hard intent mismatch: don't pair strictly serious with strictly friends_first
  if (
    (a.intent === "serious" && b.intent === "friends_first") ||
    (a.intent === "friends_first" && b.intent === "serious")
  ) {
    return false;
  }

  const key = pairKey(a.id, b.id);
  if (options.existingPairKeys?.has(key)) return false;
  if (options.blockedPairKeys?.has(key)) return false;

  return true;
}

/**
 * Weighted 0–100 pairwise compatibility score:
 *  - Core Values & Intent Alignment: 35%
 *  - Social & Weekend Rhythm:        25%
 *  - Neighbourhood Proximity:        15%
 *  - Communication Style:            15%
 *  - Responsiveness/Show-up Bonus:   10%
 */
export function computeCompatibilityBreakdown(
  a: Profile,
  b: Profile,
  quizA?: QuizResponse,
  quizB?: QuizResponse
): CompatibilityBreakdown {
  const vecA = quizA?.vector ?? Array(10).fill(0.6);
  const vecB = quizB?.vector ?? Array(10).fill(0.6);

  const valuesVecSim = vectorSimilarity(vecA, vecB, [0, 4, 5, 7, 9]);
  const intentSim = intentCompatibility(a.intent, b.intent);
  const valuesAndIntent = valuesVecSim * 0.6 + intentSim * 0.4;

  const rhythmSim = vectorSimilarity(vecA, vecB, [1, 2, 8]);
  const commSim = vectorSimilarity(vecA, vecB, [3, 6]);
  const proximity = getProximityScore(a.neighbourhood, b.neighbourhood);

  const responsivenessBonus =
    ((Math.min(100, Math.max(0, a.responsiveness_score)) +
      Math.min(100, Math.max(0, b.responsiveness_score))) /
      2) /
    100;

  const raw =
    valuesAndIntent * 35 +
    rhythmSim * 25 +
    proximity * 15 +
    commSim * 15 +
    responsivenessBonus * 10;

  return {
    overall: Math.round(Math.max(40, Math.min(99, raw))),
    values: Math.round(valuesAndIntent * 100),
    rhythm: Math.round(rhythmSim * 100),
    proximity: Math.round(proximity * 100),
    communication: Math.round(commSim * 100),
    reliability: Math.round(responsivenessBonus * 100),
  };
}

export function computePairScore(
  a: Profile,
  b: Profile,
  quizA?: QuizResponse,
  quizB?: QuizResponse
): number {
  return computeCompatibilityBreakdown(a, b, quizA, quizB).overall;
}
