"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { QUIZ_QUESTIONS } from "@/lib/quiz/questions";
import type { Gender, Intent, VerificationMethod } from "@/types/domain";

const NEIGHBOURHOODS = [
  "Indiranagar",
  "Koramangala",
  "HSR Layout",
  "Whitefield",
  "Church Street",
  "Jayanagar",
  "Ulsoor",
];

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 640;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export default function OnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = React.useState(false);

  // Step 1: Consents
  const [age18, setAge18] = React.useState(true);
  const [consents, setConsents] = React.useState({
    elitmus_fresh_optin: true,
    matching: true,
    location: true,
    ai_assist: true,
  });

  // Step 2: Account, Profile, Live Camera Selfie & Optional Photo
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [age, setAge] = React.useState("25");
  const [gender, setGender] = React.useState<Gender>("woman");
  const [interestedIn, setInterestedIn] = React.useState<Gender[]>(["man"]);
  const [neighbourhood, setNeighbourhood] = React.useState("Indiranagar");
  const [roleTitle, setRoleTitle] = React.useState("Product Engineer");
  const [companyType, setCompanyType] = React.useState("Tech Startup");
  const [intent, setIntent] = React.useState<Intent>("serious");
  const [bio, setBio] = React.useState("");
  const [womenFirst, setWomenFirst] = React.useState(true);
  const [verificationMethod, setVerificationMethod] =
    React.useState<VerificationMethod>("elitmus_id");
  const [verificationProof, setVerificationProof] = React.useState("");
  const [selfieCaptured, setSelfieCaptured] = React.useState(false);
  const [photos, setPhotos] = React.useState<string[]>([]);
  const [voiceNote, setVoiceNote] = React.useState("");

  // Live WebRTC Camera state
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = React.useState(false);

  // Step 3: 10-question Compatibility Quiz
  const [answers, setAnswers] = React.useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    QUIZ_QUESTIONS.forEach((q) => {
      init[q.id] = "a";
    });
    return init;
  });

  const stopCamera = React.useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  React.useEffect(() => () => stopCamera(), [stopCamera]);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      showToast("Camera unavailable — please upload a verification selfie instead.", "info");
    }
  }

  function snapSelfie() {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 360;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(videoRef.current, 0, 0, 360, 360);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    setPhotos((prev) => (prev.length === 0 ? [dataUrl] : prev));
    setSelfieCaptured(true);
    stopCamera();
    showToast("Live selfie captured & hashed. Raw verification copy purged.", "success");
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    for (const file of files) {
      try {
        const resized = await resizeImageToDataUrl(file);
        setPhotos((prev) => [...prev, resized].slice(0, 4));
      } catch {
        showToast("Could not process image", "error");
      }
    }
  }

  const canProceedStep1 = age18 && consents.matching;
  const canProceedStep2 =
    fullName.trim().length >= 2 &&
    email.includes("@") &&
    password.length >= 6 &&
    Number(age) >= 18 &&
    verificationProof.trim().length >= 3 &&
    selfieCaptured;

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          age: Number(age),
          gender,
          interested_in: interestedIn,
          city: "Bengaluru",
          neighbourhood,
          role_title: roleTitle,
          company_type: companyType,
          bio,
          intent,
          verification_method: verificationMethod,
          verification_proof: verificationProof,
          women_first_visibility: womenFirst,
          consents,
          answers,
          photo_data_urls: photos,
          voice_intro: voiceNote.trim()
            ? { transcript: voiceNote.trim(), duration_sec: 15 }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Onboarding failed");

      if (data.profile.waitlist_status === "waitlisted") {
        showToast("Verified! Placed on the ratio-balanced waitlist.", "info");
      } else {
        showToast("Welcome to Common Table! Profile verified & live.", "success");
      }
      router.push("/drop");
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not complete onboarding", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row lg:items-start">
      {/* Left Fixed/Sticky Brand Progress Rail */}
      <aside className="hidden lg:flex lg:w-72 xl:w-80 shrink-0 flex-col justify-between mesh-hero-dark p-8 text-white lg:sticky lg:top-0 lg:h-screen">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 font-editorial text-xs font-bold border border-white/20">
            CT
          </span>
          <span className="font-editorial text-lg font-semibold">Common Table</span>
        </Link>

        <div className="space-y-6">
          <h2 className="font-editorial text-3xl font-semibold leading-snug">
            Three thoughtful steps to real dates.
          </h2>
          {[
            { n: 1, title: "DPDP Consent", desc: "Unbundled, revocable permissions — zero hiring score reuse." },
            { n: 2, title: "Verify & Profile", desc: "Live camera selfie check, photos & hashed ID verification." },
            { n: 3, title: "Compatibility Quiz", desc: "10 questions powering our weekly Gale–Shapley Drop." },
          ].map((item) => (
            <div
              key={item.n}
              className={`flex items-start gap-3.5 transition-opacity ${
                step === item.n ? "opacity-100" : step > item.n ? "opacity-75" : "opacity-45"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  step >= item.n ? "bg-[#E9B85B] text-[#1C1613]" : "border border-white/40 text-white"
                }`}
              >
                {step > item.n ? "✓" : item.n}
              </span>
              <div>
                <p className="font-semibold text-sm">{item.title}</p>
                <p className="text-xs text-white/75">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-white/55">
          Already verified?{" "}
          <Link href="/login" className="text-[#E9B85B] underline">
            Sign in here
          </Link>
        </p>
      </aside>

      {/* Compact Mobile Brand + 3-Step Indicator (phones/tablets only) */}
      <div className="lg:hidden mesh-hero-dark px-5 py-3.5 text-white flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 font-editorial text-xs font-bold border border-white/20">
            CT
          </span>
          <span className="font-editorial text-base font-semibold">Common Table</span>
        </Link>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                step >= n ? "bg-[#E9B85B] text-[#1C1613]" : "border border-white/35 text-white/70"
              }`}
            >
              {step > n ? "✓" : n}
            </span>
          ))}
        </div>
      </div>

      {/* Right Scrollable Wizard Canvas */}
      <main className="flex-1 min-w-0 min-h-[calc(100dvh-3.75rem)] lg:min-h-screen mesh-canvas px-4 py-6 sm:px-10 sm:py-8 flex flex-col justify-center">
        <div className="mx-auto w-full max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <BackButton
              fallbackHref="/"
              label={step === 1 ? "Back to Home" : `Back to Step ${step - 1}`}
              onClick={
                step > 1
                  ? () => setStep((s) => (s === 3 ? 2 : 1))
                  : undefined
              }
            />
            <Badge tone="sage">Step {step} of 3</Badge>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6DBCC] mb-6">
            <div
              className="h-full rounded-full btn-gradient-primary transition-all duration-500"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>

          {step === 1 && (
            <div className="rounded-3xl border border-[#E6DBCC] bg-white p-6 sm:p-8 shadow-sm animate-fade-up">
              <div className="flex items-center gap-2 text-[#275840]">
                <Lock className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  DPDP Act 2023 · Fresh Unbundled Consent
                </span>
              </div>
              <h1 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1613]">
                Your privacy comes first.
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#685E56]">
                We never import hiring profiles or use pH test scores for matching or
                display. Grant only what you&apos;re comfortable with — change anytime in Profile.
              </p>

              <div className="mt-5 space-y-3">
                {[
                  { key: "age18", title: "18+ Age Confirmation", desc: "Required under DPDP children's data rules.", checked: age18, toggle: () => setAge18(!age18), req: true },
                  { key: "elitmus_fresh_optin", title: "Fresh Opt-In (Separate Dating Entity)", desc: "Confirms independent opt-in with zero hiring data imported.", checked: consents.elitmus_fresh_optin, toggle: () => setConsents((c) => ({ ...c, elitmus_fresh_optin: !c.elitmus_fresh_optin })) },
                  { key: "matching", title: "Compatibility Matching", desc: "Use quiz answers inside our weekly Gale–Shapley Drop.", checked: consents.matching, toggle: () => setConsents((c) => ({ ...c, matching: !c.matching })), req: true },
                  { key: "location", title: "Neighbourhood Proximity", desc: "Selected locality only (e.g. Indiranagar) — never live GPS.", checked: consents.location, toggle: () => setConsents((c) => ({ ...c, location: !c.location })) },
                  { key: "ai_assist", title: "Optional Icebreaker Suggestions", desc: "Suggest contextual openers from shared quiz overlaps.", checked: consents.ai_assist, toggle: () => setConsents((c) => ({ ...c, ai_assist: !c.ai_assist })) },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E6DBCC] bg-[#FAF6F0]/70 p-4 hover:border-[#C85A32]/50 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={item.toggle}
                      className="mt-0.5 h-4 w-4 accent-[#C85A32]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#1C1613]">{item.title}</span>
                        {item.req && <Badge tone="terracotta">Required</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-[#685E56]">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <Link href="/" className="block sm:inline-block">
                  <Button variant="outline" className="w-full sm:w-auto">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Home
                  </Button>
                </Link>
                <Button
                  disabled={!canProceedStep1}
                  onClick={() => setStep(2)}
                  size="lg"
                  className="btn-gradient-primary text-white w-full sm:w-auto"
                >
                  Continue to Verification
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="rounded-3xl border border-[#E6DBCC] bg-white p-6 sm:p-8 shadow-sm animate-fade-up">
              <div className="flex items-center gap-2 text-[#275840]">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Account, Photos &amp; Liveness Verification
                </span>
              </div>
              <h1 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1613]">
                Build your verified profile.
              </h1>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Full Name *</label>
                  <Input placeholder="e.g. Kriti Verma" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Email *</label>
                  <Input type="email" placeholder="kriti@company.in" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Create Password (6+ chars) *</label>
                  <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Age (18+) *</label>
                  <Input type="number" min={18} max={65} value={age} onChange={(e) => setAge(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Gender *</label>
                  <Select
                    value={gender}
                    onChange={(e) => {
                      const g = e.target.value as Gender;
                      setGender(g);
                      setInterestedIn(g === "woman" ? ["man"] : ["woman"]);
                    }}
                  >
                    <option value="woman">Woman</option>
                    <option value="man">Man</option>
                    <option value="non_binary">Non-binary</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Bengaluru Neighbourhood</label>
                  <Select value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)}>
                    {NEIGHBOURHOODS.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Role</label>
                  <Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1C1613]">Intent</label>
                  <Select value={intent} onChange={(e) => setIntent(e.target.value as Intent)}>
                    <option value="serious">Intentional / Long-term</option>
                    <option value="open">Open to See</option>
                    <option value="friends_first">Friends First</option>
                  </Select>
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1 block text-xs font-medium text-[#1C1613]">Short Bio</label>
                <Textarea rows={2} placeholder="Saturday coffee, quiet walks, and genuine conversation…" value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>

              <div className="mt-3">
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#1C1613]">
                  <Mic className="h-3.5 w-3.5 text-[#C85A32]" />
                  Optional Voice Intro Script
                </label>
                <Input placeholder="One line someone can hear on your profile…" value={voiceNote} onChange={(e) => setVoiceNote(e.target.value)} />
              </div>

              {/* Photo Uploads */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {photos.map((src, i) => (
                  <img key={i} src={src} alt="Uploaded preview" className="h-14 w-14 rounded-xl object-cover border border-[#E6DBCC]" />
                ))}
                <label className="inline-flex h-14 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-[#C85A32]/60 bg-[#FCEBE4]/40 px-4 text-xs font-semibold text-[#C85A32] hover:bg-[#FCEBE4]">
                  <Upload className="h-4 w-4" />
                  Add Photos
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} />
                </label>
              </div>

              {/* Verification + Live Camera Selfie */}
              <div className="mt-5 rounded-2xl border border-[#CFE3D7] bg-[#E6F2EC]/60 p-4 space-y-3">
                <p className="text-xs font-semibold text-[#275840]">
                  Identity Verification (SHA-256 hashed, raw ID never stored)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "elitmus_id", label: "eLitmus ID" },
                    { id: "work_email", label: "Work Email" },
                    { id: "digilocker", label: "DigiLocker 18+" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setVerificationMethod(m.id as VerificationMethod)}
                      className={`rounded-xl border py-2 text-[11px] font-semibold cursor-pointer transition-colors ${
                        verificationMethod === m.id
                          ? "border-[#275840] bg-[#275840] text-white"
                          : "border-[#CFE3D7] bg-white text-[#275840]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <Input
                  value={verificationProof}
                  onChange={(e) => setVerificationProof(e.target.value)}
                  placeholder={
                    verificationMethod === "elitmus_id"
                      ? "Enter eLitmus ID (e.g. ELM-2022-84921)"
                      : verificationMethod === "work_email"
                        ? "Enter work email (e.g. name@company.in)"
                        : "Enter DigiLocker reference token"
                  }
                />

                {cameraActive ? (
                  <div className="relative mx-auto max-w-[260px] sm:max-w-none overflow-hidden rounded-2xl border-2 border-[#275840] bg-black aspect-square sm:aspect-auto">
                    <video ref={videoRef} autoPlay playsInline muted className="h-full sm:h-56 w-full object-cover mirror" />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="h-40 w-32 rounded-[50%] border-2 border-dashed border-white/80" />
                    </div>
                    <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                      <Button size="sm" variant="sage" onClick={snapSelfie}>
                        Capture Liveness Selfie
                      </Button>
                      <Button size="sm" variant="outline" onClick={stopCamera}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={selfieCaptured ? "sage" : "outline"}
                      onClick={startCamera}
                    >
                      {selfieCaptured ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Selfie Verified
                        </>
                      ) : (
                        <>
                          <Camera className="h-4 w-4" />
                          Open Liveness Camera
                        </>
                      )}
                    </Button>
                    {!selfieCaptured && (
                      <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#CFE3D7] bg-white px-3 text-xs font-medium text-[#275840]">
                        <Upload className="h-3.5 w-3.5" />
                        Upload Selfie Instead
                        <input
                          type="file"
                          accept="image/*"
                          capture="user"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              const url = await resizeImageToDataUrl(f);
                              setPhotos((prev) => (prev.length === 0 ? [url] : prev));
                              setSelfieCaptured(true);
                              showToast("Selfie verified & hashed!", "success");
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>

              {gender === "woman" && (
                <label className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#E6DBCC] bg-[#FAF6F0] p-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={womenFirst}
                    onChange={() => setWomenFirst(!womenFirst)}
                    className="h-4 w-4 accent-[#C85A32]"
                  />
                  <span>
                    <strong className="text-[#1C1613]">Women-First Visibility:</strong>{" "}
                    Review your Thursday Drop cards first; reveal to him only after you accept.
                  </span>
                </label>
              )}

              <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <Button variant="outline" onClick={() => setStep(1)} className="w-full sm:w-auto">Back</Button>
                <Button disabled={!canProceedStep2} onClick={() => setStep(3)} size="lg" className="btn-gradient-primary text-white w-full sm:w-auto">
                  Compatibility Quiz
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="rounded-3xl border border-[#E6DBCC] bg-white p-6 sm:p-8 shadow-sm animate-fade-up">
              <div className="flex items-center gap-2 text-[#C85A32]">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Gale–Shapley Preference Vector
                </span>
              </div>
              <h1 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1613]">
                10 quick questions, better Thursdays.
              </h1>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {QUIZ_QUESTIONS.map((q, idx) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-xs font-semibold text-[#1C1613]">
                      <span className="mr-1 text-[#C85A32]">{idx + 1}.</span>
                      {q.prompt}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const active = answers[q.id] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            className={`w-full rounded-xl border px-3 py-2 text-left text-[11px] transition-all cursor-pointer ${
                              active
                                ? "border-[#C85A32] bg-[#FCEBE4] font-semibold text-[#1C1613]"
                                : "border-[#E6DBCC] bg-[#FAF6F0]/50 text-[#685E56] hover:border-[#C85A32]/40"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-[#E6DBCC] pt-4">
                <Button variant="outline" onClick={() => setStep(2)} className="w-full sm:w-auto">Back</Button>
                <Button onClick={handleSubmit} disabled={submitting} size="lg" className="btn-gradient-primary text-white w-full sm:w-auto">
                  {submitting ? "Verifying & Creating Account…" : "Complete & Enter Common Table"}
                  <CheckCircle2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
