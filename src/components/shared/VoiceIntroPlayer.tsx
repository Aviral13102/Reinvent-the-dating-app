"use client";

import * as React from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import type { VoiceIntro } from "@/types/domain";

const BARS = [0.35, 0.72, 0.54, 0.95, 0.62, 0.44, 0.88, 0.76, 0.48, 0.92, 0.58, 0.38, 0.79, 0.65, 0.42, 0.85, 0.52, 0.7];

export function VoiceIntroPlayer({
  voice,
  label = "Voice intro",
  compact = false,
}: {
  voice: VoiceIntro;
  label?: string;
  compact?: boolean;
}) {
  const [playing, setPlaying] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stopPlayback() {
    setPlaying(false);
    setProgress(0);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function togglePlay() {
    if (playing) {
      stopPlayback();
      return;
    }
    setPlaying(true);
    setProgress(0);

    if (voice.audio_data_url) {
      const audio = new Audio(voice.audio_data_url);
      audioRef.current = audio;
      audio.onended = () => stopPlayback();
      audio.ontimeupdate = () => {
        if (audio.duration) setProgress((audio.currentTime / audio.duration) * 100);
      };
      void audio.play().catch(() => stopPlayback());
      return;
    }

    // Natural spoken preview for seeded voice transcripts
    const durationMs = Math.max(4000, voice.duration_sec * 350);
    const start = Date.now();
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) stopPlayback();
    }, 100);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(voice.transcript);
      u.rate = 0.98;
      u.onend = () => stopPlayback();
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E6DBCC] bg-gradient-to-r from-[#FAF6F0] to-[#F4ECE1] p-3.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full btn-gradient-primary text-white cursor-pointer transition-transform active:scale-95"
          aria-label={playing ? "Pause voice intro" : "Play voice intro"}
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#685E56]">
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3 w-3 text-[#C85A32]" />
              {label}
            </span>
            <span>0:{String(voice.duration_sec).padStart(2, "0")}</span>
          </div>
          <div className="mt-1.5 flex h-6 items-end gap-1">
            {BARS.map((h, i) => {
              const barPct = (i / BARS.length) * 100;
              const lit = barPct <= progress;
              return (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    playing ? "wave-bar" : ""
                  } ${lit ? "bg-[#C85A32]" : "bg-[#D9CCB9]"}`}
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    animationDelay: `${(i % 6) * 0.12}s`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
      {!compact && (
        <p className="mt-2.5 text-xs italic leading-relaxed text-[#685E56]">
          &ldquo;{voice.transcript}&rdquo;
        </p>
      )}
    </div>
  );
}
