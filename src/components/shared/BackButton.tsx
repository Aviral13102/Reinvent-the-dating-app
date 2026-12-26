"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function BackButton({
  fallbackHref = "/",
  label = "Back",
  className,
  onClick,
}: {
  fallbackHref?: string;
  label?: string;
  className?: string;
  onClick?: () => void;
}) {
  const router = useRouter();

  function handleBack() {
    if (onClick) {
      onClick();
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border border-[#E6DBCC] bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#1C1613] hover:bg-[#F4ECE1] hover:border-[#C85A32]/40 transition-colors cursor-pointer shrink-0",
        className
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5 text-[#685E56]" />
      <span>{label}</span>
    </button>
  );
}
