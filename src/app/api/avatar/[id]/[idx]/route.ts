import { NextResponse } from "next/server";
import {
  generateLifestyleSceneSvg,
  generatePortraitSvg,
} from "@/lib/portraits";
import type { Gender } from "@/types/domain";

export const dynamic = "force-dynamic";

function decodeSvgFromDataUrl(dataUrl: string): string {
  const prefix = "data:image/svg+xml;utf8,";
  return dataUrl.startsWith(prefix) ? decodeURIComponent(dataUrl.slice(prefix.length)) : dataUrl;
}

/**
 * Serves lightweight, browser-cached editorial portrait & lifestyle SVGs
 * so store.json and API responses stay ~20x smaller (KB instead of MB).
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string; idx: string }> }
) {
  const { id, idx } = await context.params;
  const { searchParams } = new URL(req.url);
  const slot = Math.max(0, Math.min(2, Number(idx) || 0));
  const genderParam = searchParams.get("g");
  const gender: Gender =
    genderParam === "woman" || genderParam === "man" || genderParam === "non_binary"
      ? genderParam
      : id.startsWith("u-w-") || id === "demo-ananya" || id === "demo-admin"
        ? "woman"
        : "man";
  const hood = searchParams.get("h") || "Bengaluru";
  const variant = Number(searchParams.get("v")) || 0;

  let dataUrl: string;
  if (slot === 0) {
    dataUrl = generatePortraitSvg(id, gender, variant);
  } else if (slot === 1) {
    const scenes: Array<"coffee" | "park_run" | "bookstore"> = ["coffee", "park_run", "bookstore"];
    const scene = scenes[variant % 3];
    const caption =
      scene === "coffee"
        ? `Sunday pour-over around ${hood}`
        : scene === "park_run"
          ? "Easy Saturday morning loop · Cubbon Park"
          : "Quiet afternoon browse · Church Street";
    dataUrl = generateLifestyleSceneSvg(scene, caption);
  } else {
    const scenes: Array<"coffee" | "park_run" | "bookstore"> = ["coffee", "park_run", "bookstore"];
    const scene = scenes[(variant + 1) % 3];
    const caption =
      scene === "coffee"
        ? `Sunday pour-over around ${hood}`
        : scene === "park_run"
          ? "Easy Saturday morning loop · Cubbon Park"
          : "Quiet afternoon browse · Church Street";
    dataUrl = generateLifestyleSceneSvg(scene, caption);
  }

  const svg = decodeSvgFromDataUrl(dataUrl);
  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
