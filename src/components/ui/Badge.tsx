import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "terracotta" | "sage" | "amber" | "danger" | "espresso";
}

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  const tones: Record<NonNullable<BadgeProps["tone"]>, string> = {
    neutral: "bg-[#F3EDE4] text-[#6B625B] border-[#E8E0D5]",
    terracotta: "bg-[#FAEAE4] text-[#AE4924] border-[#F0D1C5]",
    sage: "bg-[#EAF3EE] text-[#2D5A43] border-[#CFE3D7]",
    amber: "bg-[#FBF1E2] text-[#9B5B14] border-[#EED9B8]",
    danger: "bg-[#FCECEB] text-[#A22D21] border-[#F1C9C5]",
    espresso: "bg-[#1F1B18] text-[#FAF7F2] border-[#1F1B18]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}
