"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  HeartHandshake,
  HeartOff,
  Lock,
  Quote,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Wallet,
} from "lucide-react";
import { PhotoGallery } from "@/components/shared/PhotoGallery";
import { StickyRail } from "@/components/shared/StickyRail";
import { VoiceIntroPlayer } from "@/components/shared/VoiceIntroPlayer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { emitMeChanged, getCached, setCached } from "@/lib/clientCache";
import { formatINR, intentLabel, verificationLabel } from "@/lib/utils";
import type { ConsentPurpose, SelfProfile, UserConsent } from "@/types/domain";

const CONSENT_LABELS: Record<ConsentPurpose, { title: string; desc: string }> = {
  elitmus_fresh_optin: {
    title: "Standalone Dating Account Consent",
    desc: "Separate from any career or testing activity.",
  },
  matching: {
    title: "Compatibility Matching",
    desc: "Use quiz vector inside weekly Gale–Shapley Drops.",
  },
  location: {
    title: "Locality Proximity",
    desc: "Selected neighbourhood only — never continuous GPS.",
  },
  ai_assist: {
    title: "Optional Icebreaker Suggestions",
    desc: "Generate openers from shared overlaps on tap.",
  },
};

export default function ProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const cachedMe = React.useMemo(
    () => getCached<{ user: SelfProfile; consents: UserConsent[] }>("me"),
    []
  );
  const [user, setUser] = React.useState<SelfProfile | null>(cachedMe?.user ?? null);
  const [consents, setConsents] = React.useState<UserConsent[]>(cachedMe?.consents ?? []);
  const [bio, setBio] = React.useState(cachedMe?.user?.bio ?? "");
  const [voiceScript, setVoiceScript] = React.useState(
    cachedMe?.user?.voice_intro?.transcript ?? ""
  );
  const [saving, setSaving] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/me");
    if (res.status === 401) {
      router.replace("/login");
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setCached("me", data);
      setUser(data.user);
      setConsents(data.consents);
      setBio(data.user.bio ?? "");
      setVoiceScript(data.user.voice_intro?.transcript ?? "");
    }
  }, [router]);

  React.useEffect(() => {
    load();
  }, [load]);

  async function patchProfile(payload: Record<string, unknown>, message: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.profile);
        setConsents(data.consents);
        emitMeChanged();
        showToast(message, "success");
      }
    } finally {
      setSaving(false);
    }
  }

  function copyVouchLink() {
    if (!user) return;
    const url = `${window.location.origin}/vouch/${user.vouch_token}`;
    void navigator.clipboard.writeText(url);
    showToast("Wingperson Vouch link copied! Send it to a trusted friend.", "success");
  }

  async function handlePhotoAdd(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const img = new Image();
      img.onload = async () => {
        const maxW = 640;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const resized = canvas.toDataURL("image/jpeg", 0.78);
        const nextPhotos = [resized, ...user.photos].slice(0, 4);
        await patchProfile({ photos: nextPhotos }, "Profile photo updated!");
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      if (res.ok) {
        showToast("Account permanently erased under DPDP Act 2023.", "info");
        router.push("/");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  if (!user) return <div className="h-96 animate-pulse rounded-3xl bg-[#E6DBCC]/60" />;

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start animate-fade-up">
      {/* Left: Sticky Live Member Card Preview */}
      <StickyRail className="lg:col-span-5 space-y-4">
        <div className="max-w-xs mx-auto lg:max-w-none">
          <PhotoGallery
            photos={user.photos}
            alt={user.full_name}
            badgeSlot={
              <div className="text-white">
                <p className="font-editorial text-2xl font-semibold">
                  {user.full_name}, {user.age}
                </p>
                <p className="text-xs text-white/85">
                  {user.role_title} · {user.neighbourhood}
                </p>
              </div>
            }
          />
        </div>

        <label className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C85A32]/60 bg-white text-xs font-semibold text-[#C85A32] hover:bg-[#FCEBE4]">
          <Upload className="h-4 w-4" />
          Upload New Profile Photo
          <input type="file" accept="image/*" className="hidden" onChange={handlePhotoAdd} />
        </label>

        {user.voice_intro && (
          <VoiceIntroPlayer voice={user.voice_intro} label="Your voice intro" />
        )}

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4 bg-[#E6F2EC]/60 border-[#CFE3D7]">
            <p className="text-[10px] font-bold uppercase text-[#275840]">Credit Wallet</p>
            <p className="mt-1 flex items-center gap-1 font-editorial text-2xl font-semibold text-[#275840]">
              <Wallet className="h-4 w-4" />
              {formatINR(user.commitment_credit_inr)}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase text-[#685E56]">Reliability</p>
            <p className="mt-1 font-editorial text-2xl font-semibold text-[#1C1613]">
              {user.responsiveness_score}%
            </p>
          </Card>
        </div>
      </StickyRail>

      {/* Right: Editor, Vouches, Safety & DPDP */}
      <div className="lg:col-span-7 space-y-5">
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-editorial text-2xl font-semibold text-[#1C1613]">
              Edit Profile &amp; Voice
            </h1>
            <div className="flex gap-1.5">
              <Badge tone="sage">
                <ShieldCheck className="h-3 w-3" />
                {verificationLabel(user.verification_method)}
              </Badge>
              <Badge tone="neutral">{intentLabel(user.intent)}</Badge>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1613]">Bio</label>
            <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1C1613]">Voice Intro Transcript</label>
            <Input
              value={voiceScript}
              onChange={(e) => setVoiceScript(e.target.value)}
              placeholder="A quick warm sentence visitors can play on your card…"
            />
          </div>
          <div className="flex justify-end">
            <Button
              disabled={saving}
              onClick={() =>
                patchProfile(
                  {
                    bio,
                    voice_intro: voiceScript.trim()
                      ? { transcript: voiceScript.trim(), duration_sec: 16 }
                      : null,
                  },
                  "Profile saved!"
                )
              }
              className="btn-gradient-primary text-white"
            >
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </Card>

        {/* Wingperson Vouch Section */}
        <Card className="p-6 space-y-3 border-[#CFE3D7] bg-gradient-to-br from-[#E6F2EC]/60 to-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#1C1613] flex items-center gap-2">
                <HeartHandshake className="h-4 w-4 text-[#275840]" />
                Wingperson Vouches ({user.vouches.length})
              </h2>
              <p className="text-xs text-[#685E56]">
                Invite a close friend to endorse you on your Thursday Drop card.
              </p>
            </div>
            <Button size="sm" variant="sage" onClick={copyVouchLink}>
              <Copy className="h-3.5 w-3.5" />
              Copy Vouch Link
            </Button>
          </div>
          {user.vouches.map((v) => (
            <div key={v.id} className="rounded-xl border border-[#CFE3D7] bg-white p-3.5 text-xs">
              <p className="font-semibold text-[#275840] flex items-center gap-1.5">
                <Quote className="h-3 w-3" />
                {v.author_name} · {v.relation}
              </p>
              <p className="mt-1 italic text-[#1C1613]">&ldquo;{v.quote}&rdquo;</p>
            </div>
          ))}
        </Card>

        {/* Lifecycle & Safety */}
        <Card className="p-6 space-y-3">
          <h2 className="font-editorial text-lg font-semibold text-[#1C1613]">
            Safety &amp; App Lifecycle
          </h2>
          {user.gender === "woman" && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E6DBCC] bg-[#FAF6F0] p-3.5 text-xs">
              <div>
                <p className="font-semibold text-[#1C1613]">Women-First Visibility</p>
                <p className="text-[#685E56]">Review your Drop cards first; reveal only after accepting.</p>
              </div>
              <input
                type="checkbox"
                checked={user.women_first_visibility}
                onChange={(e) =>
                  patchProfile({ women_first_visibility: e.target.checked }, "Visibility updated")
                }
                className="h-4 w-4 accent-[#275840]"
              />
            </label>
          )}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#CFE3D7] bg-[#E6F2EC]/50 p-3.5 text-xs">
            <div>
              <p className="font-semibold text-[#275840] flex items-center gap-1.5">
                <HeartOff className="h-3.5 w-3.5" />
                &ldquo;Designed to be Deleted&rdquo; — Pause Account
              </p>
              <p className="text-[#275840]/80">Hide from future Drops when you&apos;ve met someone special.</p>
            </div>
            <input
              type="checkbox"
              checked={user.is_graduated}
              onChange={(e) =>
                patchProfile({ is_graduated: e.target.checked }, e.target.checked ? "Paused from Drops!" : "Welcome back!")
              }
              className="h-4 w-4 accent-[#275840]"
            />
          </label>
        </Card>

        {/* DPDP Consent Manager */}
        <Card className="p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold text-[#1C1613] flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#275840]" />
              DPDP Consent Manager
            </h2>
            <span className="font-mono text-[10px] text-[#685E56]">
              sha256:{user.verification_token_hash.slice(0, 12)}…
            </span>
          </div>
          {(Object.keys(CONSENT_LABELS) as ConsentPurpose[]).map((purpose) => {
            const granted = consents.find((c) => c.purpose === purpose)?.granted ?? false;
            return (
              <label key={purpose} className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E6DBCC] bg-white p-3 text-xs">
                <div>
                  <p className="font-semibold text-[#1C1613]">{CONSENT_LABELS[purpose].title}</p>
                  <p className="text-[#685E56]">{CONSENT_LABELS[purpose].desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={granted}
                  onChange={(e) =>
                    patchProfile({ consent_update: { purpose, granted: e.target.checked } }, "Consent updated")
                  }
                  className="mt-0.5 h-4 w-4 accent-[#C85A32]"
                />
              </label>
            );
          })}
        </Card>

        {/* Right to Erasure */}
        <Card className="border-[#F1C9C5] bg-[#FCECEB]/45 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-base font-semibold text-[#A22D21]">
              Right to Erasure (DPDP Section 12)
            </h2>
            <p className="text-xs text-[#6B261E]">
              Permanently deletes your profile, quiz, consents, chats &amp; bookings.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete Account
          </Button>
        </Card>
      </div>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Permanently Delete Account?" subtitle="This action cannot be undone.">
        <p className="text-xs text-[#685E56]">
          All personal data for <strong className="text-[#1C1613]">{user.full_name}</strong> will be hard-erased immediately.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? "Erasing…" : "Confirm Erasure"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
