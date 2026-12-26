import type { CompatibilityBreakdown, Profile, QuizResponse } from "@/types/domain";
import {
  computeCompatibilityBreakdown,
  computePairScore,
  isEligiblePair,
  pairKey,
} from "./scoring";
import { generateMatchReasons } from "./reasons";

export interface StableMatchPair {
  user_a_id: string; // Prefer woman as user_a for women-first visibility semantics
  user_b_id: string;
  compatibility_score: number;
  breakdown: CompatibilityBreakdown;
  match_reasons: string[];
  women_first_gated: boolean;
}

export interface StableMatchingOptions {
  city?: string;
  capacityPerUser?: number; // max matches per user per Drop (default: 2)
  nowMs?: number;
  existingPairKeys?: Set<string>;
  blockedPairKeys?: Set<string>;
}

export interface StableMatchingResult {
  pairs: StableMatchPair[];
  blockingPairs: number;
}

/**
 * Many-to-many Deferred Acceptance (Gale–Shapley) for the weekly Thursday Drop.
 *
 * 1. Primary bipartite pass: Women (side A, proposing for women-optimal stability)
 *    paired with Men (side B), respecting `capacityPerUser`.
 * 2. Fallback greedy-stable pass for remaining eligible pairs (e.g. non-binary or
 *    same-gender pools) so every verified user has fair coverage.
 */
export function runStableMatching(
  profiles: Profile[],
  quizzes: QuizResponse[],
  options: StableMatchingOptions = {}
): StableMatchingResult {
  const capacity = options.capacityPerUser ?? 2;
  const quizMap = new Map<string, QuizResponse>();
  for (const q of quizzes) quizMap.set(q.user_id, q);

  const profileMap = new Map<string, Profile>();
  for (const p of profiles) profileMap.set(p.id, p);

  // Build symmetric compatibility score lookup for eligible pairs
  const scores = new Map<string, number>();
  const getScore = (aId: string, bId: string): number => {
    const key = pairKey(aId, bId);
    return scores.get(key) ?? -1;
  };

  const eligOptions = {
    city: options.city,
    nowMs: options.nowMs,
    existingPairKeys: options.existingPairKeys,
    blockedPairKeys: options.blockedPairKeys,
  };

  for (let i = 0; i < profiles.length; i++) {
    for (let j = i + 1; j < profiles.length; j++) {
      const a = profiles[i];
      const b = profiles[j];
      if (!isEligiblePair(a, b, eligOptions)) continue;
      const score = computePairScore(a, b, quizMap.get(a.id), quizMap.get(b.id));
      scores.set(pairKey(a.id, b.id), score);
    }
  }

  // Partition women and men for classic bipartite Gale–Shapley (women propose -> women-optimal)
  const women = profiles.filter((p) => p.gender === "woman");
  const men = profiles.filter((p) => p.gender === "man");

  const womenPrefs = new Map<string, string[]>();
  for (const w of women) {
    const ranked = men
      .filter((m) => getScore(w.id, m.id) >= 0)
      .sort((m1, m2) => {
        const diff = getScore(w.id, m2.id) - getScore(w.id, m1.id);
        return diff !== 0 ? diff : m1.id.localeCompare(m2.id);
      })
      .map((m) => m.id);
    womenPrefs.set(w.id, ranked);
  }

  // Capacity-aware Deferred Acceptance
  const nextProposalIdx = new Map<string, number>();
  const womanMatched = new Map<string, Set<string>>();
  const manHeld = new Map<string, string[]>();

  for (const w of women) {
    nextProposalIdx.set(w.id, 0);
    womanMatched.set(w.id, new Set());
  }
  for (const m of men) {
    manHeld.set(m.id, []);
  }

  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const w of women) {
      const current = womanMatched.get(w.id)!;
      const prefs = womenPrefs.get(w.id)!;
      let idx = nextProposalIdx.get(w.id)!;

      while (current.size < capacity && idx < prefs.length) {
        const mId = prefs[idx];
        idx += 1;
        nextProposalIdx.set(w.id, idx);
        progressed = true;

        const held = manHeld.get(mId)!;
        if (held.includes(w.id)) continue;

        held.push(w.id);
        held.sort((w1, w2) => {
          const diff = getScore(w2, mId) - getScore(w1, mId);
          return diff !== 0 ? diff : w1.localeCompare(w2);
        });
        current.add(mId);

        if (held.length > capacity) {
          const rejectedWomanId = held.pop()!;
          womanMatched.get(rejectedWomanId)!.delete(mId);
        }
      }
    }
  }

  const pairSet = new Set<string>();
  const resultPairs: StableMatchPair[] = [];
  const totalCount = new Map<string, number>();

  const addPair = (id1: string, id2: string) => {
    const key = pairKey(id1, id2);
    if (pairSet.has(key)) return;
    const p1 = profileMap.get(id1);
    const p2 = profileMap.get(id2);
    if (!p1 || !p2) return;

    // Ensure woman is user_a for women-first visibility gating
    const userA = p1.gender === "woman" ? p1 : p2.gender === "woman" ? p2 : p1;
    const userB = userA.id === p1.id ? p2 : p1;

    pairSet.add(key);
    totalCount.set(userA.id, (totalCount.get(userA.id) ?? 0) + 1);
    totalCount.set(userB.id, (totalCount.get(userB.id) ?? 0) + 1);

    const breakdown = computeCompatibilityBreakdown(
      userA,
      userB,
      quizMap.get(userA.id),
      quizMap.get(userB.id)
    );

    resultPairs.push({
      user_a_id: userA.id,
      user_b_id: userB.id,
      compatibility_score: getScore(userA.id, userB.id),
      breakdown,
      match_reasons: generateMatchReasons(
        userA,
        userB,
        quizMap.get(userA.id),
        quizMap.get(userB.id)
      ),
      women_first_gated: userA.gender === "woman" && userA.women_first_visibility,
    });
  };

  for (const [mId, heldWomen] of manHeld.entries()) {
    for (const wId of heldWomen) {
      addPair(wId, mId);
    }
  }

  // Fallback pass for same-gender or non-binary eligible pairs still below capacity
  const fallbackCandidates: Array<{ a: string; b: string; score: number }> = [];
  for (const [key, score] of scores.entries()) {
    if (pairSet.has(key)) continue;
    const [idA, idB] = key.split("::");
    const pA = profileMap.get(idA);
    const pB = profileMap.get(idB);
    if (!pA || !pB) continue;
    const isBipartite =
      (pA.gender === "woman" && pB.gender === "man") ||
      (pA.gender === "man" && pB.gender === "woman");
    if (isBipartite) continue; // Already stably resolved by Deferred Acceptance
    fallbackCandidates.push({ a: idA, b: idB, score });
  }
  fallbackCandidates.sort((x, y) => y.score - x.score);
  for (const cand of fallbackCandidates) {
    if ((totalCount.get(cand.a) ?? 0) >= capacity) continue;
    if ((totalCount.get(cand.b) ?? 0) >= capacity) continue;
    addPair(cand.a, cand.b);
  }

  // Sort output highest compatibility first
  resultPairs.sort((a, b) => b.compatibility_score - a.compatibility_score);

  const blockingPairs = verifyNoBlockingPairs(
    resultPairs,
    women,
    men,
    getScore,
    capacity
  );

  return { pairs: resultPairs, blockingPairs };
}

/**
 * Verifies classic Gale–Shapley stability on the bipartite (women <-> men) market:
 * Returns count of blocking pairs (w, m) where w & m are unmatched, eligible,
 * and both strictly prefer each other over their weakest current match (or having a free slot).
 */
export function verifyNoBlockingPairs(
  pairs: StableMatchPair[],
  women: Profile[],
  men: Profile[],
  getScore: (aId: string, bId: string) => number,
  capacity: number
): number {
  const matchedSet = new Set(pairs.map((p) => pairKey(p.user_a_id, p.user_b_id)));
  const partners = new Map<string, string[]>();
  for (const p of pairs) {
    partners.set(p.user_a_id, [...(partners.get(p.user_a_id) ?? []), p.user_b_id]);
    partners.set(p.user_b_id, [...(partners.get(p.user_b_id) ?? []), p.user_a_id]);
  }

  const weakestScore = (userId: string): number | null => {
    const list = partners.get(userId) ?? [];
    if (list.length < capacity) return null; // has open slot
    return Math.min(...list.map((pid) => getScore(userId, pid)));
  };

  let blocking = 0;
  for (const w of women) {
    const wMin = weakestScore(w.id);
    for (const m of men) {
      const key = pairKey(w.id, m.id);
      if (matchedSet.has(key)) continue;
      const s = getScore(w.id, m.id);
      if (s < 0) continue; // ineligible pair

      const mMin = weakestScore(m.id);
      const wPrefers = wMin === null || s > wMin;
      const mPrefers = mMin === null || s > mMin;
      if (wPrefers && mPrefers) {
        blocking += 1;
      }
    }
  }
  return blocking;
}
