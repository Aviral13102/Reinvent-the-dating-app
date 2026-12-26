import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { InteractiveWalkthrough } from "@/components/showcase/InteractiveWalkthrough";
import { Card } from "@/components/ui/Card";

export default function TourPage() {
  const rubric = [
    { area: "Anti-Swipe Matching", detail: "Gale–Shapley weekly Drop, 0 blocking pairs, 5-axis transparency bars", route: "/drop" },
    { area: "Monetization (India)", detail: "₹149 sachet UPI Date Pass (₹100 café credit) + 3+3 Table tickets", route: "/dates/demo-date-1" },
    { area: "Women's Safety & Ratio", detail: "Women-First Visibility, <40% waitlist gate, Share-My-Date live card", route: "/share/blru-ananya-rohan-4918" },
    { area: "DPDP Act 2023 & Legal", detail: "Fresh opt-in, SHA-256 token hashing, zero pH scores, hard erasure", route: "/onboarding" },
    { area: "Operations & SLA", detail: "North-Star Dates/Wk, Run Drop Now, IT Rules 24h Grievance Queue", route: "/admin" },
    { area: "Offline Community", detail: "Atomic 3W + 3M Group Tables & double-opt-in Post-Table Reconnect", route: "/tables" },
  ];

  return (
    <div className="min-h-screen w-full mesh-canvas">
      <InteractiveWalkthrough
        defaultEvaluatorMode
        sidebarLayout
        afterContentSlot={
          <section className="pt-4">
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1613] mb-4">
              Evaluator Rubric Map
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {rubric.map((item) => (
                <Link key={item.area} href={item.route} className="block">
                  <Card className="p-5 h-full card-interactive">
                    <div className="flex items-center gap-2 text-[#275840] text-xs font-semibold">
                      <CheckCircle2 className="h-4 w-4" />
                      {item.area}
                    </div>
                    <p className="mt-1.5 text-xs text-[#685E56] leading-relaxed">
                      {item.detail}
                    </p>
                    <p className="mt-2.5 font-mono text-[10px] text-[#C85A32]">
                      Inspect → {item.route}
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        }
      />
    </div>
  );
}
