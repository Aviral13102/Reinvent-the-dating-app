"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen w-full mesh-canvas flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8 text-center space-y-5 shadow-lg animate-fade-up">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCECEB] text-[#B4382A]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B4382A]">
            Something Went Wrong
          </p>
          <h1 className="font-editorial text-2xl font-semibold text-[#1C1613]">
            We hit a brief hiccup
          </h1>
          <p className="text-xs leading-relaxed text-[#685E56]">
            {error.message || "An unexpected error occurred while loading this page."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <BackButton fallbackHref="/" label="Go Back" />
          <Button size="sm" variant="outline" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </Button>
          <Link href="/">
            <Button size="sm" className="btn-gradient-primary text-white">
              Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
