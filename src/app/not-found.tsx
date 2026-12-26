import Link from "next/link";
import { Compass } from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full mesh-canvas flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-8 text-center space-y-5 shadow-lg animate-fade-up">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCEBE4] text-[#C85A32]">
          <Compass className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C85A32]">
            Page Not Found · 404
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-[#1C1613]">
            This seat isn&apos;t at the table
          </h1>
          <p className="text-xs leading-relaxed text-[#685E56]">
            The link may have expired, moved, or been removed by its owner.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <BackButton fallbackHref="/" label="Go Back" />
          <Link href="/">
            <Button size="sm" className="btn-gradient-primary text-white">
              Return Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
