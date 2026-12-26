import { QUIZ_QUESTIONS } from "@/lib/quiz/questions";
import type { Profile, QuizResponse } from "@/types/domain";
import { getProximityScore } from "./scoring";

/**
 * Generates 2–3 concrete, deterministic "You both..." reasons explaining why
 * Gale–Shapley paired these two users (anti-black-box transparency).
 */
export function generateMatchReasons(
  a: Profile,
  b: Profile,
  quizA?: QuizResponse,
  quizB?: QuizResponse
): string[] {
  const reasons: string[] = [];

  // 1. Intent alignment
  if (a.intent === b.intent) {
    if (a.intent === "serious") {
      reasons.push("Both looking for something intentional & long-term");
    } else if (a.intent === "open") {
      reasons.push("Both open to meeting thoughtfully with no rush");
    } else {
      reasons.push("Both want to start friends-first in a new city");
    }
  }

  // 2. Neighbourhood proximity
  if (a.neighbourhood === b.neighbourhood) {
    reasons.push(`Both based in ${a.neighbourhood} — easy café meetup`);
  } else if (getProximityScore(a.neighbourhood, b.neighbourhood) >= 0.8) {
    reasons.push(
      `Both around ${a.neighbourhood} & ${b.neighbourhood} (short hop)`
    );
  }

  // 3. Quiz overlap highlights (exact matches first, then close values)
  if (quizA && quizB) {
    const exactMatches: string[] = [];
    const closeMatches: string[] = [];

    for (const q of QUIZ_QUESTIONS) {
      if (q.id === "q1_timeline") continue; // already covered by intent
      const ansA = quizA.answers[q.id];
      const ansB = quizB.answers[q.id];
      if (!ansA || !ansB) continue;

      const optA = q.options.find((o) => o.id === ansA);
      const optB = q.options.find((o) => o.id === ansB);
      if (!optA || !optB) continue;

      if (ansA === ansB) {
        if (q.id === "q3_cafe_vs_nightlife" && ansA === "a") {
          exactMatches.push("Both prefer quiet specialty cafés over loud clubs");
        } else if (q.id === "q4_text_vs_irl" && ansA === "a") {
          exactMatches.push("Both prefer meeting IRL over endless texting");
        } else if (q.id === "q2_weekend_pace" && ansA === "a") {
          exactMatches.push("Both love morning runs, walks & filter coffee");
        } else if (q.id === "q10_relationship_values" && ansA === "a") {
          exactMatches.push("Both value consistency & emotional safety first");
        } else if (q.id === "q7_conflict_style" && ansA === "a") {
          exactMatches.push("Both communicate kindly and directly");
        } else {
          exactMatches.push(`You both ${q.sharedReason}`);
        }
      } else if (Math.abs(optA.value - optB.value) <= 0.35) {
        closeMatches.push(`You both ${q.sharedReason}`);
      }
    }

    for (const m of [...exactMatches, ...closeMatches]) {
      if (reasons.length >= 3) break;
      if (!reasons.includes(m)) reasons.push(m);
    }
  }

  // 4. Verified & reliability fallback
  if (reasons.length < 3 && a.responsiveness_score >= 90 && b.responsiveness_score >= 90) {
    reasons.push("Both have 90%+ show-up & responsiveness scores");
  }

  return reasons.slice(0, 3);
}
