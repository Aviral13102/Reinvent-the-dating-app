import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySeedOrPbkdf2Password,
  verifySessionToken,
} from "@/lib/auth/password";
import { runStableMatching } from "@/lib/matching/galeShapley";
import { generateMatchReasons } from "@/lib/matching/reasons";
import { isEligiblePair } from "@/lib/matching/scoring";
import {
  addWingpersonVouch,
  bookGroupTableSeat,
  castTableReconnectVote,
  closeChatLoop,
  deleteUserAccountDPDP,
  respondToMatch,
  submitPostDateFeedback,
} from "@/lib/store/localStore";
import { createSeedSnapshot, DEMO_ACCOUNT_IDS } from "@/lib/store/seedData";

describe("Authentication & Session Security", () => {
  it("hashes passwords with PBKDF2-SHA256 and verifies HMAC-signed session tokens", () => {
    const hash = hashPassword("Secret#2026");
    expect(verifyPassword("Secret#2026", hash)).toBe(true);
    expect(verifyPassword("wrong", hash)).toBe(false);

    const store = createSeedSnapshot();
    const ananya = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.ananya)!;
    expect(verifySeedOrPbkdf2Password("Coffee@2026", ananya.password_hash)).toBe(true);
    expect(verifySeedOrPbkdf2Password("wrong", ananya.password_hash)).toBe(false);

    const token = signSessionToken(ananya.id);
    expect(verifySessionToken(token)).toBe(ananya.id);
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });
});

describe("Gale–Shapley Stable Matching & Compatibility Breakdown", () => {
  it("produces stable pairings with zero blocking pairs and 5-axis breakdown", () => {
    const store = createSeedSnapshot();
    const result = runStableMatching(store.profiles, store.quiz_responses, {
      city: "Bengaluru",
      capacityPerUser: 2,
    });
    expect(result.pairs.length).toBeGreaterThan(0);
    expect(result.blockingPairs).toBe(0);
    for (const pair of result.pairs) {
      expect(pair.compatibility_score).toBeGreaterThanOrEqual(40);
      expect(pair.compatibility_score).toBeLessThanOrEqual(99);
      expect(pair.breakdown.overall).toBe(pair.compatibility_score);
      expect(pair.match_reasons.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("enforces eligibility hard filters", () => {
    const store = createSeedSnapshot();
    const ananya = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.ananya)!;
    const rohan = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.rohan)!;

    expect(isEligiblePair(ananya, rohan)).toBe(true);
    expect(isEligiblePair(ananya, { ...rohan, verification_status: "unverified" })).toBe(false);
    expect(
      isEligiblePair(ananya, {
        ...rohan,
        cooldown_until: new Date(Date.now() + 86400000).toISOString(),
      })
    ).toBe(false);
    expect(isEligiblePair(ananya, { ...rohan, waitlist_status: "waitlisted" })).toBe(false);
    expect(isEligiblePair(ananya, { ...rohan, intent: "friends_first" })).toBe(false);
  });

  it("generates specific deterministic 'You both...' rationale chips", () => {
    const store = createSeedSnapshot();
    const ananya = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.ananya)!;
    const rohan = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.rohan)!;
    expect(ananya.avatar_url).not.toContain("undefined");
    expect(rohan.avatar_url).not.toContain("undefined");
    for (const p of store.profiles) {
      expect(p.avatar_url).not.toContain("undefined");
      expect(p.avatar_url.length).toBeGreaterThan(5);
    }
    const reasons = generateMatchReasons(
      ananya,
      rohan,
      store.quiz_responses.find((q) => q.user_id === ananya.id),
      store.quiz_responses.find((q) => q.user_id === rohan.id)
    );
    expect(reasons.length).toBeGreaterThanOrEqual(2);
    expect(reasons.some((r) => r.toLowerCase().includes("intentional"))).toBe(true);
  });
});

describe("Real-Product Invariants (Tables, Reconnect, Vouches, Chat Cap, Refunds, DPDP)", () => {
  it("enforces strict 3M + 3F balance on Group Tables", () => {
    const store = createSeedSnapshot();
    expect(() =>
      bookGroupTableSeat(store, "table-kora-sundowner", DEMO_ACCOUNT_IDS.rohan, "pay-test-1")
    ).toThrow(/men's seats/i);

    const res = bookGroupTableSeat(
      store,
      "table-kora-sundowner",
      DEMO_ACCOUNT_IDS.ananya,
      "pay-test-2"
    );
    expect(res.voucherCode).toMatch(/^CT-TBL-/);
    expect(store.group_tables.find((t) => t.id === "table-kora-sundowner")!.status).toBe("full");
  });

  it("opens a 1:1 chat only on mutual Post-Table double-opt-in reconnect", () => {
    const store = createSeedSnapshot();
    // Seed already has Vikram -> Ananya reconnect vote at table-ind-espresso
    const oneWay = castTableReconnectVote(store, "table-ind-espresso", DEMO_ACCOUNT_IDS.ananya, "u-m-05");
    expect(oneWay.mutual).toBe(false);

    const mutual = castTableReconnectVote(store, "table-ind-espresso", DEMO_ACCOUNT_IDS.ananya, "u-m-02");
    expect(mutual.mutual).toBe(true);
    expect(mutual.chatId).toBeTruthy();
  });

  it("adds Wingperson Vouches and notifies the member", () => {
    const store = createSeedSnapshot();
    const res = addWingpersonVouch(store, "vouch-demo-rohan", {
      author_name: "Karan P.",
      relation: "College friend",
      quote: "Shows up early, brings great energy, genuinely thoughtful.",
    });
    expect(res.profileName).toBe("Rohan");
    expect(store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.rohan)!.vouches.length).toBe(2);
    expect(store.notifications.some((n) => n.user_id === DEMO_ACCOUNT_IDS.rohan && n.kind === "vouch")).toBe(true);
  });

  it("enforces max 3 active 1:1 chats until a loop is politely closed", () => {
    const store = createSeedSnapshot();
    const ananyaId = DEMO_ACCOUNT_IDS.ananya;
    store.chats.push(
      { id: "chat-cap-2", type: "match", match_id: null, table_id: null, participant_ids: [ananyaId, "u-m-03"], is_active: true, closed_by: null, closed_reason: null, created_at: new Date().toISOString() },
      { id: "chat-cap-3", type: "match", match_id: null, table_id: null, participant_ids: [ananyaId, "u-m-04"], is_active: true, closed_by: null, closed_reason: null, created_at: new Date().toISOString() }
    );
    const vikramMatch = store.matches.find((m) => m.id === "match-ananya-vikram")!;
    vikramMatch.user_b_decision = "accepted";

    expect(() => respondToMatch(store, "match-ananya-vikram", ananyaId, "accepted")).toThrow(/Ghost-proof limit reached/i);
    closeChatLoop(store, "chat-cap-2", ananyaId, "Closing politely.");
    const okRes = respondToMatch(store, "match-ananya-vikram", ananyaId, "accepted");
    expect(okRes.match.status).toBe("mutual");
  });

  it("auto-refunds ₹149 Commitment Credit & applies cooldown after 2 no-shows", () => {
    const store = createSeedSnapshot();
    const ananya = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.ananya)!;
    const before = ananya.commitment_credit_inr;
    const rohan = store.profiles.find((p) => p.id === DEMO_ACCOUNT_IDS.rohan)!;
    rohan.no_show_count = 1;

    const res = submitPostDateFeedback(store, {
      booking_type: "date",
      booking_id: "demo-date-1",
      reviewer_id: DEMO_ACCOUNT_IDS.ananya,
      showed_up: false,
      felt_safe: true,
      would_meet_again: false,
      private_note: "Did not show up.",
    });

    expect(res.creditRefunded).toBe(149);
    expect(res.cooldownApplied).toBe(true);
    expect(ananya.commitment_credit_inr).toBe(before + 149);
  });

  it("hard-deletes user data on DPDP Right to Erasure", () => {
    const store = createSeedSnapshot();
    deleteUserAccountDPDP(store, "u-m-16");
    expect(store.profiles.some((p) => p.id === "u-m-16")).toBe(false);
    expect(store.user_consents.some((c) => c.user_id === "u-m-16")).toBe(false);
  });
});
