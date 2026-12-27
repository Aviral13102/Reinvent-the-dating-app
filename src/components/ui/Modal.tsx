"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  className,
}: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1B18]/45 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          "w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-[#E8E0D5] bg-[#FAF7F2] shadow-xl max-h-[90dvh] overflow-y-auto",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 border-b border-[#E8E0D5] bg-[#FAF7F2]/95 px-5 pb-3.5 pt-2.5 sm:py-4 backdrop-blur">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#D9CCB9] sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#1F1B18]">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-[#6B625B]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 -mr-1 text-[#6B625B] hover:bg-[#F3EDE4] hover:text-[#1F1B18] cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="p-5 pb-safe sm:pb-5">{children}</div>
      </div>
    </div>
  );
}
