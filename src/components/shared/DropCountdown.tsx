"use client";

import * as React from "react";
import { Clock } from "lucide-react";

export function DropCountdown({ compact = false }: { compact?: boolean }) {
  const [text, setText] = React.useState("Thu · 6:00 PM IST");

  React.useEffect(() => {
    const compute = () => {
      const now = new Date();
      // Next Thursday 12:30 UTC (= 6:00 PM IST)
      const target = new Date(now);
      const day = target.getUTCDay();
      let daysUntil = (4 - day + 7) % 7;
      target.setUTCHours(12, 30, 0, 0);
      if (daysUntil === 0 && target.getTime() <= now.getTime()) {
        daysUntil = 7;
      }
      target.setUTCDate(target.getUTCDate() + daysUntil);
      const diff = Math.max(0, target.getTime() - now.getTime());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      setText(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`);
    };
    compute();
    const t = window.setInterval(compute, 60000);
    return () => window.clearInterval(t);
  }, []);

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C85A32]">
        <Clock className="h-3 w-3" />
        Next Drop: {text}
      </span>
    );
  }

  return (
    <div className="rounded-2xl mesh-hero-dark p-4 text-white">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E9B85B]">
        Next Thursday Drop
      </p>
      <p className="mt-1 font-editorial text-xl font-semibold tabular-nums">{text}</p>
      <p className="mt-0.5 text-[11px] text-white/70">
        Gale–Shapley pairs release at 6:00 PM IST
      </p>
    </div>
  );
}
