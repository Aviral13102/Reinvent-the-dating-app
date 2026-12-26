import type { Gender } from "@/types/domain";

/**
 * Generates warm, magazine-grade mid-century editorial portrait & lifestyle
 * gallery illustrations (SVG data URLs) so profiles look rich, human, and
 * tactile offline & on Vercel — never sterile 2-letter initial circles.
 * Users can also upload real camera/gallery photos on top of these.
 */
export function generatePortraitSvg(
  seedKey: string,
  gender: Gender,
  variantIndex: number
): string {
  let hash = 0;
  for (let i = 0; i < seedKey.length; i++) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) >>> 0;
  }
  const idx = (hash + variantIndex * 7) >>> 0;

  const backdrops = [
    ["#F4E6D8", "#E4C6AE", "#C85A32"], // Terracotta courtyard
    ["#E4EFE9", "#C5DDD0", "#2D5A43"], // Cubbon Park sage
    ["#EFE7DC", "#D7C6B0", "#8A5A44"], // Specialty café oak
    ["#E8EDF2", "#CBD6E2", "#455A6E"], // Monsoon balcony
    ["#F2E8EE", "#DBC7D4", "#744965"], // Evening bookstore
    ["#F5EDE0", "#E2CFAF", "#9A6728"], // Golden hour ulsoor
  ];
  const skinTones = ["#D59B72", "#C6865C", "#B5734C", "#E0AC86", "#9E5F3B"];
  const hairTones = ["#1F1A17", "#2A211B", "#362820", "#171412"];
  const shirtTones = [
    "#C85A32",
    "#2D5A43",
    "#1F1B18",
    "#7A4E3A",
    "#3B5266",
    "#8E4B3E",
    "#4B6352",
  ];

  const [bg1, bg2, accent] = backdrops[idx % backdrops.length];
  const skin = skinTones[(idx >>> 2) % skinTones.length];
  const hair = hairTones[(idx >>> 4) % hairTones.length];
  const shirt = shirtTones[(idx >>> 3) % shirtTones.length];
  const hasGlasses = (idx % 4) === 1;

  // Hair silhouette tailored by gender & variant
  const hairBack =
    gender === "woman"
      ? (idx % 2 === 0
          ? `<path d="M112 118 C108 195 104 265 122 308 L278 308 C296 265 292 195 288 118 C280 62 120 62 112 118 Z" fill="${hair}"/>`
          : `<path d="M116 124 C100 180 112 252 135 280 L265 280 C288 252 300 180 284 124 C272 64 128 64 116 124 Z" fill="${hair}"/><circle cx="200" cy="74" r="28" fill="${hair}"/>`)
      : `<path d="M132 128 C130 82 270 82 268 128 Z" fill="${hair}"/>`;

  const hairFront =
    gender === "woman"
      ? `<path d="M132 134 C144 90 256 90 268 134 C248 108 220 104 200 110 C176 104 148 110 132 134 Z" fill="${hair}"/>`
      : (idx % 2 === 0
          ? `<path d="M130 142 C130 84 270 84 270 142 C256 112 226 104 198 106 C168 104 142 116 130 142 Z" fill="${hair}"/>`
          : `<path d="M132 140 C136 78 264 78 268 140 C250 106 165 102 132 140 Z" fill="${hair}"/>`);

  const glasses = hasGlasses
    ? `<g stroke="#1F1B18" stroke-width="3.2" fill="none" opacity="0.85">
        <rect x="154" y="156" width="36" height="24" rx="9"/>
        <rect x="210" y="156" width="36" height="24" rx="9"/>
        <line x1="190" y1="167" x2="210" y2="167"/>
      </g>`
    : "";

  const earring =
    gender === "woman"
      ? `<circle cx="136" cy="188" r="4" fill="#E6B980"/><circle cx="264" cy="188" r="4" fill="#E6B980"/>`
      : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="400" height="480">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="480" fill="url(#bg)"/>
    <circle cx="320" cy="86" r="68" fill="${accent}" opacity="0.14"/>
    <path d="M0 390 Q120 350 240 385 T400 375 L400 480 L0 480 Z" fill="${accent}" opacity="0.10"/>
    ${hairBack}
    <!-- Neck & Shoulders -->
    <path d="M92 480 C98 358 140 318 200 318 C260 318 302 358 308 480 Z" fill="${shirt}"/>
    <path d="M168 318 L200 356 L232 318 Z" fill="#FAF7F2" opacity="0.88"/>
    <rect x="178" y="252" width="44" height="74" rx="20" fill="${skin}"/>
    <ellipse cx="200" cy="272" rx="22" ry="12" fill="#000000" opacity="0.10"/>
    <!-- Ears & Head -->
    <circle cx="136" cy="174" r="13" fill="${skin}"/>
    <circle cx="264" cy="174" r="13" fill="${skin}"/>
    <rect x="136" y="102" width="128" height="166" rx="62" fill="${skin}"/>
    ${hairFront}
    <!-- Facial features -->
    <path d="M158 150 Q172 144 184 150" stroke="${hair}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <path d="M216 150 Q228 144 242 150" stroke="${hair}" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <circle cx="171" cy="167" r="4.6" fill="#1F1B18"/>
    <circle cx="229" cy="167" r="4.6" fill="#1F1B18"/>
    <circle cx="172.5" cy="165.5" r="1.4" fill="#FFFFFF"/>
    <circle cx="230.5" cy="165.5" r="1.4" fill="#FFFFFF"/>
    <path d="M200 168 L196 196 Q200 200 205 196" stroke="#8C5336" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <path d="M181 218 Q200 232 219 218" stroke="#8A3B2B" stroke-width="3.8" stroke-linecap="round" fill="none"/>
    ${glasses}
    ${earring}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateLifestyleSceneSvg(
  scene: "coffee" | "park_run" | "bookstore",
  caption: string
): string {
  const configs = {
    coffee: {
      bg1: "#F3E7DA",
      bg2: "#DFC8B2",
      accent: "#C85A32",
      art: `<ellipse cx="200" cy="300" rx="112" ry="26" fill="#FFFFFF" opacity="0.85"/>
            <path d="M142 214 L258 214 L246 292 C244 306 156 306 154 292 Z" fill="#FAF7F2"/>
            <ellipse cx="200" cy="214" rx="58" ry="15" fill="#6F3F26"/>
            <path d="M258 230 C286 230 286 272 252 272" stroke="#FAF7F2" stroke-width="11" fill="none"/>
            <path d="M182 178 Q190 156 182 138 M204 174 Q214 150 204 130 M224 180 Q232 160 224 142" stroke="#C85A32" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.65"/>`,
    },
    park_run: {
      bg1: "#E3EFE7",
      bg2: "#C2DACB",
      accent: "#2D5A43",
      art: `<circle cx="306" cy="108" r="38" fill="#E9B85B" opacity="0.85"/>
            <path d="M0 330 Q110 278 220 315 T400 295 L400 480 L0 480 Z" fill="#2D5A43" opacity="0.22"/>
            <path d="M90 360 Q180 285 310 340" stroke="#FAF7F2" stroke-width="12" stroke-linecap="round" fill="none"/>
            <circle cx="136" cy="236" r="44" fill="#2D5A43" opacity="0.72"/>
            <rect x="131" y="268" width="10" height="48" fill="#6A4832"/>
            <circle cx="246" cy="250" r="34" fill="#2D5A43" opacity="0.58"/>
            <rect x="242" y="276" width="8" height="38" fill="#6A4832"/>`,
    },
    bookstore: {
      bg1: "#EFE8DF",
      bg2: "#D8C9B7",
      accent: "#7A4E3A",
      art: `<rect x="78" y="160" width="244" height="16" rx="4" fill="#8A5A44"/>
            <rect x="96" y="96" width="28" height="64" rx="3" fill="#C85A32"/>
            <rect x="128" y="106" width="24" height="54" rx="3" fill="#2D5A43"/>
            <rect x="156" y="88" width="32" height="72" rx="3" fill="#455A6E"/>
            <rect x="194" y="102" width="26" height="58" rx="3" fill="#9A6728"/>
            <rect x="232" y="94" width="30" height="66" rx="3" fill="#744965"/>
            <rect x="78" y="280" width="244" height="16" rx="4" fill="#8A5A44"/>
            <rect x="104" y="212" width="34" height="68" rx="3" fill="#2D5A43"/>
            <rect x="142" y="222" width="28" height="58" rx="3" fill="#C85A32"/>
            <rect x="176" y="204" width="32" height="76" rx="3" fill="#1F1B18" opacity="0.8"/>`,
    },
  };

  const c = configs[scene];
  const safeCaption = caption.replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 480" width="400" height="480">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c.bg1}"/>
        <stop offset="100%" stop-color="${c.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="480" fill="url(#g)"/>
    ${c.art}
    <rect x="28" y="396" width="344" height="54" rx="16" fill="#FAF7F2" opacity="0.92"/>
    <text x="50" y="428" font-family="Georgia,serif" font-size="16" fill="#1F1B18">${safeCaption}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateProfileGallery(
  seedKey: string,
  gender: Gender,
  neighbourhood: string,
  variantIndex: number
): string[] {
  const scenes: Array<"coffee" | "park_run" | "bookstore"> = [
    "coffee",
    "park_run",
    "bookstore",
  ];
  const s1 = scenes[variantIndex % 3];
  const s2 = scenes[(variantIndex + 1) % 3];
  const captions: Record<"coffee" | "park_run" | "bookstore", string> = {
    coffee: `Sunday pour-over around ${neighbourhood}`,
    park_run: "Easy Saturday morning loop · Cubbon Park",
    bookstore: "Quiet afternoon browse · Church Street",
  };
  return [
    generatePortraitSvg(seedKey, gender, variantIndex),
    generateLifestyleSceneSvg(s1, captions[s1]),
    generateLifestyleSceneSvg(s2, captions[s2]),
  ];
}
