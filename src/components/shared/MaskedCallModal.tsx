"use client";

import * as React from "react";
import { Mic, MicOff, PhoneOff, ShieldCheck, Volume2 } from "lucide-react";

export function MaskedCallModal({
  open,
  onClose,
  name,
  avatarUrl,
  neighbourhood,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  avatarUrl?: string;
  neighbourhood?: string;
}) {
  const [status, setStatus] = React.useState<"ringing" | "connected">("ringing");
  const [seconds, setSeconds] = React.useState(0);
  const [muted, setMuted] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setStatus("ringing");
      setSeconds(0);
      setMuted(false);
      return;
    }

    const connectTimer = window.setTimeout(() => {
      setStatus("connected");
    }, 2200);

    return () => window.clearTimeout(connectTimer);
  }, [open]);

  React.useEffect(() => {
    if (!open || status !== "connected") return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [open, status]);

  if (!open) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1C1613]/80 backdrop-blur-md p-4 animate-pop-in">
      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl mesh-hero-dark p-7 text-center text-white shadow-2xl border border-white/15">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-[#CFE3D7]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Masked Audio · Numbers Stay Private
        </div>

        <div className="relative mx-auto mt-8 flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-[#E27547]/60 animate-pulse-ring" />
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt={name}
              className="relative h-24 w-24 rounded-full object-cover border-2 border-white/80 shadow-xl"
            />
          )}
        </div>

        <h2 className="mt-5 font-editorial text-2xl font-semibold">{name}</h2>
        <p className="mt-1 text-xs text-white/70">
          {neighbourhood ? `${neighbourhood} · ` : ""}
          {status === "ringing" ? "Connecting secure relay…" : `Connected · ${mins}:${secs}`}
        </p>

        {/* Live Audio Waveform */}
        <div className="mx-auto mt-5 flex h-8 max-w-[180px] items-end justify-center gap-1.5">
          {[0.4, 0.85, 0.6, 1, 0.72, 0.45, 0.9, 0.65, 0.5, 0.8].map((h, idx) => (
            <span
              key={idx}
              className={`w-1.5 rounded-full bg-[#E9B85B] ${
                status === "connected" && !muted ? "wave-bar" : "opacity-35"
              }`}
              style={{
                height: `${Math.round(h * 100)}%`,
                animationDelay: `${idx * 0.08}s`,
              }}
            />
          ))}
        </div>

        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              muted
                ? "border-white bg-white text-[#1C1613]"
                : "border-white/25 bg-white/10 text-white hover:bg-white/20"
            }`}
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C93B2B] text-white shadow-lg hover:bg-[#AD2E20] cursor-pointer"
            aria-label="End call"
          >
            <PhoneOff className="h-5 w-5" />
          </button>

          <button
            type="button"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white cursor-pointer"
            aria-label="Speaker"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
