import type { Profile } from "@/types/domain";

/**
 * Generates contextual conversation openers grounded in shared match reasons
 * and prompts. Uses Gemini API free tier if GEMINI_API_KEY is configured,
 * otherwise falls back cleanly to smart deterministic openers.
 */
export async function generateIcebreakers(
  me: Profile,
  other: Profile,
  reasons: string[]
): Promise<{ openers: string[]; source: "gemini" | "deterministic" }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const prompt = `Write 3 warm, short, non-cheesy first messages (under 22 words each) for a coffee-first Indian dating app called Common Table. Sender: ${me.full_name.split(" ")[0]} (${me.neighbourhood}). Match: ${other.full_name.split(" ")[0]} (${other.neighbourhood}, ${other.role_title}). Shared compatibility reasons: ${reasons.join("; ")}. Prompt answer: "${other.prompts[0]?.answer ?? other.bio}". Return only 3 lines separated by newlines, no numbering.`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text: string =
          data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const lines = text
          .split("\n")
          .map((l) => l.replace(/^[-*\d.)\s]+/, "").trim())
          .filter(Boolean)
          .slice(0, 3);
        if (lines.length >= 2) {
          return { openers: lines, source: "gemini" };
        }
      }
    } catch {
      // Fall through cleanly to deterministic suggestions
    }
  }

  const first = other.full_name.split(" ")[0];
  const promptSnippet = other.prompts[0]?.answer;
  const openers: string[] = [];

  if (promptSnippet) {
    openers.push(
      `Hey ${first}! Loved your answer about "${promptSnippet.slice(0, 52)}${promptSnippet.length > 52 ? "…" : ""}" — free for a quick coffee this weekend?`
    );
  }
  if (me.neighbourhood === other.neighbourhood) {
    openers.push(
      `Hi ${first}, rare win matching with someone else in ${other.neighbourhood}! Any favourite quiet café here?`
    );
  } else {
    openers.push(
      `Hey ${first}! Looks like we're between ${me.neighbourhood} and ${other.neighbourhood} — want to meet halfway for a Sat 4 PM coffee?`
    );
  }
  openers.push(
    `Hi ${first}! Since we both prefer skipping endless texting — what's one thing you're looking forward to this week?`
  );

  return { openers: openers.slice(0, 3), source: "deterministic" };
}
