export interface QuizOption {
  id: string;
  label: string;
  value: number; // 0..1 normalized position on dimension
}

export interface QuizQuestion {
  id: string;
  index: number; // 0..9 in vector
  dimension: "values" | "rhythm" | "communication" | "lifestyle";
  prompt: string;
  sharedReason: string;
  options: QuizOption[];
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1_timeline",
    index: 0,
    dimension: "values",
    prompt: "What are you genuinely hoping for right now?",
    sharedReason: "aligned on what you're looking for",
    options: [
      { id: "a", label: "Something intentional that can grow long-term", value: 1.0 },
      { id: "b", label: "Open to seeing where a real connection goes", value: 0.6 },
      { id: "c", label: "Meeting great people first, zero pressure", value: 0.2 },
    ],
  },
  {
    id: "q2_weekend_pace",
    index: 1,
    dimension: "rhythm",
    prompt: "Your ideal Saturday morning in Bengaluru looks like…",
    sharedReason: "share the same weekend pace",
    options: [
      { id: "a", label: "Cubbon Park walk or 5K run + filter coffee", value: 0.9 },
      { id: "b", label: "Slow brunch & reading at a quiet café", value: 0.6 },
      { id: "c", label: "Sleeping in until noon, spontaneous plans later", value: 0.2 },
    ],
  },
  {
    id: "q3_cafe_vs_nightlife",
    index: 2,
    dimension: "rhythm",
    prompt: "For a first date, which setting feels most natural?",
    sharedReason: "prefer the same first-date vibe",
    options: [
      { id: "a", label: "Quiet specialty café where we can actually talk", value: 0.95 },
      { id: "b", label: "Walk + gelato or bookstore browse", value: 0.7 },
      { id: "c", label: "Lively microbrewery or evening gig", value: 0.2 },
    ],
  },
  {
    id: "q4_text_vs_irl",
    index: 3,
    dimension: "communication",
    prompt: "How do you feel about texting before meeting?",
    sharedReason: "agree on skipping endless texting",
    options: [
      { id: "a", label: "Skip the pen-pal phase — meet within a week", value: 1.0 },
      { id: "b", label: "A few good messages or a quick voice note, then meet", value: 0.65 },
      { id: "c", label: "I like chatting for a week or two to build comfort", value: 0.25 },
    ],
  },
  {
    id: "q5_city_roots",
    index: 4,
    dimension: "values",
    prompt: "How settled do you feel in your city right now?",
    sharedReason: "in a similar life stage in the city",
    options: [
      { id: "a", label: "Moved here for work & building a real circle", value: 0.9 },
      { id: "b", label: "Here a few years and definitely putting down roots", value: 0.65 },
      { id: "c", label: "Likely moving or switching cities in the next year", value: 0.15 },
    ],
  },
  {
    id: "q6_work_life",
    index: 5,
    dimension: "values",
    prompt: "Where does career ambition sit alongside personal life?",
    sharedReason: "balance career and personal life similarly",
    options: [
      { id: "a", label: "Driven on weekdays, fiercely protective of weekends", value: 0.85 },
      { id: "b", label: "Startup hustle season — building hard right now", value: 0.45 },
      { id: "c", label: "Life & relationships always come before work titles", value: 0.95 },
    ],
  },
  {
    id: "q7_conflict_style",
    index: 6,
    dimension: "communication",
    prompt: "When something feels slightly off, you usually…",
    sharedReason: "have compatible communication styles",
    options: [
      { id: "a", label: "Say it kindly and directly right away", value: 0.95 },
      { id: "b", label: "Think it through for a day, then talk calmly", value: 0.65 },
      { id: "c", label: "Wait and see if it resolves itself naturally", value: 0.2 },
    ],
  },
  {
    id: "q8_sunday_ritual",
    index: 7,
    dimension: "lifestyle",
    prompt: "Pick a Sunday ritual you never get tired of:",
    sharedReason: "love similar Sunday rituals",
    options: [
      { id: "a", label: "Cooking, meal prep & a good podcast", value: 0.85 },
      { id: "b", label: "Long drive, trek or exploring a new café", value: 0.6 },
      { id: "c", label: "Board games, cinema or catching up with friends", value: 0.3 },
    ],
  },
  {
    id: "q9_social_energy",
    index: 8,
    dimension: "rhythm",
    prompt: "After a long week at work, how do you recharge?",
    sharedReason: "recharge your social battery the same way",
    options: [
      { id: "a", label: "Quiet 1:1 dinner or time at home", value: 0.9 },
      { id: "b", label: "Small group of 4–6 close friends", value: 0.6 },
      { id: "c", label: "Big lively crowd, concerts or house parties", value: 0.15 },
    ],
  },
  {
    id: "q10_relationship_values",
    index: 9,
    dimension: "values",
    prompt: "What matters most to you in a partner early on?",
    sharedReason: "value the same green flags early on",
    options: [
      { id: "a", label: "Consistency, follow-through & emotional safety", value: 1.0 },
      { id: "b", label: "Curiosity, humour & shared hobbies", value: 0.65 },
      { id: "c", label: "Spontaneity and instant spark", value: 0.25 },
    ],
  },
];

export function answersToVector(answers: Record<string, string>): number[] {
  return QUIZ_QUESTIONS.map((q) => {
    const selected = answers[q.id];
    const opt = q.options.find((o) => o.id === selected);
    return opt ? opt.value : 0.6;
  });
}

export function defaultAnswers(variant = 0): Record<string, string> {
  const keys = ["a", "b", "c"];
  const answers: Record<string, string> = {};
  QUIZ_QUESTIONS.forEach((q, idx) => {
    answers[q.id] = keys[(idx + variant) % keys.length];
  });
  return answers;
}
