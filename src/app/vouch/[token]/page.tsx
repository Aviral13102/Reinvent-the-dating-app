"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, HeartHandshake, ShieldCheck } from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export default function WingpersonVouchPage() {
  const params = useParams<{ token: string }>();
  const { showToast } = useToast();
  const [authorName, setAuthorName] = React.useState("");
  const [relation, setRelation] = React.useState("Friend from college");
  const [quote, setQuote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [doneName, setDoneName] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/vouch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: params.token,
          author_name: authorName,
          relation,
          quote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not post vouch");
      setDoneName(json.profileName);
      showToast("Wingperson Vouch added!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Invalid link", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full mesh-canvas flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg p-7 sm:p-9 shadow-lg animate-fade-up">
        <div className="flex items-center justify-between mb-6">
          <BackButton fallbackHref="/" label="Back" />
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl btn-gradient-primary font-editorial text-xs font-bold text-white">
              CT
            </span>
            <span className="hidden sm:inline font-editorial text-sm font-semibold text-[#1C1613]">
              Wingperson Vouch
            </span>
          </Link>
        </div>

        {doneName ? (
          <div className="text-center space-y-3 py-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#275840]" />
            <h1 className="font-editorial text-2xl font-semibold text-[#1C1613]">
              You vouched for {doneName}!
            </h1>
            <p className="text-sm text-[#685E56]">
              Your note now appears as a trusted endorsement badge on their Thursday Drop card.
            </p>
            <Link href="/" className="inline-block pt-2">
              <Button variant="outline">Explore Common Table</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F2EC] px-3 py-1 text-[11px] font-semibold text-[#275840]">
              <HeartHandshake className="h-3.5 w-3.5" />
              Trusted Social Proof
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#1C1613]">
              Write a one-line vouch for your friend
            </h1>
            <p className="text-xs leading-relaxed text-[#685E56]">
              Real endorsements help verified singles stand out far more than curated bios.
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1613]">Your First Name &amp; Initial</label>
              <Input required placeholder="e.g. Megha R." value={authorName} onChange={(e) => setAuthorName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1613]">How do you know them?</label>
              <Input required placeholder="e.g. College roommate · 5 yrs" value={relation} onChange={(e) => setRelation(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1C1613]">Why would someone love grabbing coffee with them?</label>
              <Textarea
                required
                minLength={10}
                rows={3}
                placeholder="Great listener, shows up on time, knows every hidden filter kaapi spot…"
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={submitting} size="lg" className="w-full btn-gradient-primary text-white">
              {submitting ? "Posting Vouch…" : "Post Wingperson Vouch"}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-[10px] text-[#685E56]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#275840]" />
              Never shares your contact info publicly.
            </p>
          </form>
        )}
      </Card>
    </div>
  );
}
