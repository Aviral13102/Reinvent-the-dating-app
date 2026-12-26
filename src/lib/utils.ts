import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeIST(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function hoursRemaining(iso: string): number {
  const diffMs = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60)));
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function intentLabel(intent: "serious" | "open" | "friends_first"): string {
  switch (intent) {
    case "serious":
      return "Intentional Dating";
    case "open":
      return "Open to See";
    case "friends_first":
      return "Friends First";
  }
}

export function verificationLabel(method: "elitmus_id" | "work_email" | "digilocker"): string {
  switch (method) {
    case "elitmus_id":
      return "eLitmus Verified";
    case "work_email":
      return "Work Email Verified";
    case "digilocker":
      return "DigiLocker 18+";
  }
}

export function avatarDataUrl(name: string, paletteIndex: number): string {
  const palettes = [
    ["#C85A32", "#FAEAE4"],
    ["#2D5A43", "#EAF3EE"],
    ["#8A5A44", "#F5EBE4"],
    ["#4A5D6E", "#EBF0F4"],
    ["#7A4E6D", "#F4ECF1"],
    ["#9C6B30", "#F8F0E3"],
  ];
  const [fg, bg] = palettes[Math.abs(paletteIndex) % palettes.length];
  const initials = getInitials(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="${bg}"/><circle cx="120" cy="120" r="88" fill="${fg}" fill-opacity="0.14"/><text x="120" y="138" text-anchor="middle" font-family="Georgia,serif" font-size="76" font-weight="600" fill="${fg}">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
