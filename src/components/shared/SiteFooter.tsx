"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

type PolicyKey = "privacy" | "terms" | "safety" | null;

const POLICIES: Record<
  Exclude<PolicyKey, null>,
  { title: string; subtitle: string; points: Array<{ heading: string; body: string }> }
> = {
  privacy: {
    title: "Privacy Notice (DPDP Act 2023)",
    subtitle: "Plain-language summary of what we collect and what we never store.",
    points: [
      {
        heading: "Purpose-Limited Consent",
        body: "Compatibility matching, neighbourhood proximity, and optional AI icebreakers are controlled by separate opt-in toggles in your Profile settings.",
      },
      {
        heading: "Data Minimization & Verification",
        body: "Verification proofs (work email, DigiLocker/ID token, or invite ID) and liveness checks are SHA-256 hashed immediately. No raw IDs or external exam scores are stored.",
      },
      {
        heading: "Coarse Location Only",
        body: "We match using your selected Bengaluru neighbourhood (e.g. Indiranagar, Koramangala) — never continuous background GPS tracking.",
      },
      {
        heading: "Right to Erasure",
        body: "You can permanently delete your account, messages, consents, and bookings at any time directly from your Profile settings.",
      },
    ],
  },
  terms: {
    title: "Terms of Use",
    subtitle: "Community expectations for Common Table · Bengaluru.",
    points: [
      {
        heading: "18+ Verified Members Only",
        body: "Accounts are strictly restricted to adults aged 18 and above who complete identity and liveness verification.",
      },
      {
        heading: "No Auto-Debit Subscriptions",
        body: "Date Passes (₹149) and 3+3 Group Table seats are transparent, one-time UPI payments with no recurring mandates or hidden boost fees.",
      },
      {
        heading: "No-Show Commitment Credit",
        body: "If a confirmed date partner fails to show up and is reported in post-date feedback, your ₹149 Date Pass is refunded as Commitment Credit and a 14-day cooldown applies to the no-show account.",
      },
      {
        heading: "Respectful Communication",
        body: "Members keep up to 3 active 1:1 chats at a time and are encouraged to use polite Close-the-Loop exits rather than ghosting.",
      },
    ],
  },
  safety: {
    title: "Safety Guidelines",
    subtitle: "Built for confident, first-time offline meetings.",
    points: [
      {
        heading: "Vetted Public Partner Cafés",
        body: "All first dates and 3+3 Group Tables take place during active hours at curated public cafés in Bengaluru.",
      },
      {
        heading: "Share-My-Date Live Card",
        body: "Send a read-only link with café details, slot time, and check-in status to a trusted friend before leaving for your date.",
      },
      {
        heading: "Masked Calling & Instant Blocking",
        body: "Keep your phone number private with in-app masked audio calls. Blocking or reporting immediately closes the chat and removes the profile from your Drops.",
      },
      {
        heading: "Grievance Redressal (IT Rules 2021)",
        body: "Reach our Grievance Officer at grievance@commontable.in. Complaints are acknowledged within 24 hours and resolved within 15 days.",
      },
    ],
  },
};

export function SiteFooter() {
  const [openPolicy, setOpenPolicy] = React.useState<PolicyKey>(null);
  const active = openPolicy ? POLICIES[openPolicy] : null;

  return (
    <>
      <footer className="w-full border-t border-[#E6DBCC] bg-white py-8">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-4 px-5 text-xs text-[#685E56] sm:flex-row sm:items-center sm:px-8 lg:px-12">
          <div>
            <p className="font-editorial text-sm font-semibold text-[#1C1613]">
              Common Table · Bengaluru
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1 font-medium text-[#275840]">
                <ShieldCheck className="h-3.5 w-3.5" />
                18+ Verified Only
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setOpenPolicy("privacy")}
                className="hover:text-[#1C1613] underline-offset-2 hover:underline cursor-pointer"
              >
                Privacy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setOpenPolicy("terms")}
                className="hover:text-[#1C1613] underline-offset-2 hover:underline cursor-pointer"
              >
                Terms
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setOpenPolicy("safety")}
                className="hover:text-[#1C1613] underline-offset-2 hover:underline cursor-pointer"
              >
                Safety Guidelines
              </button>
            </div>
          </div>

          <div className="sm:text-right">
            <p>
              Grievance Officer:{" "}
              <a
                href="mailto:grievance@commontable.in"
                className="font-semibold text-[#1C1613] hover:text-[#C85A32] transition-colors"
              >
                grievance@commontable.in
              </a>
            </p>
            <p className="mt-0.5">
              Ack: within 24 hours · Resolution: within 15 days · Indiranagar, Bengaluru
            </p>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(active)}
        onClose={() => setOpenPolicy(null)}
        title={active?.title ?? ""}
        subtitle={active?.subtitle}
      >
        {active && (
          <div className="space-y-3.5 text-xs leading-relaxed text-[#685E56]">
            {active.points.map((point) => (
              <div
                key={point.heading}
                className="rounded-xl border border-[#E6DBCC] bg-white p-3.5"
              >
                <p className="font-semibold text-[#1C1613]">{point.heading}</p>
                <p className="mt-1">{point.body}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
