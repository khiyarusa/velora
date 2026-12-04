/**
 * AZIN packaging studies.
 * Generates the catalogue's own product imagery as bright vector still lifes.
 * The house is fictional, so no third-party packaging is represented.
 */
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public/images/products");
const editDir = path.join(root, "public/images/editorial");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(editDir, { recursive: true });

const fonts = [
  path.join(root, "src/fonts/Vazirmatn-Regular.ttf"),
  path.join(root, "src/fonts/Vazirmatn-Light.ttf"),
  path.join(root, "src/fonts/Vazirmatn-Medium.ttf"),
  path.join(root, "src/fonts/Vazirmatn-SemiBold.ttf"),
  path.join(root, "src/fonts/CormorantGaramond.ttf"),
];

const palettes = {
  amber: { glassA: "#F7C6B4", glassB: "#E06B5E", liquidA: "#F6B39F", liquidB: "#C94A46", capA: "#F3DCE5", capB: "#C52E66", capC: "#6E1D3D", ink: "#3A2232" },
  clear: { glassA: "#EEF0FA", glassB: "#C9CBE6", liquidA: "#F4F1FC", liquidB: "#DCD5EE", capA: "#E8E1F2", capB: "#8F6BB5", capC: "#5B3E78", ink: "#3A2232" },
  ivory: { glassA: "#FFF7F8", glassB: "#F0D9DF", liquidA: "#FFF4F6", liquidB: "#F3DCE5", capA: "#F3DCE5", capB: "#C52E66", capC: "#7A1F40", ink: "#3A2232" },
  sage: { glassA: "#E8F1E3", glassB: "#B7CDB0", liquidA: "#EDF5E9", liquidB: "#CFE1C8", capA: "#DDE9D8", capB: "#6E9467", capC: "#3F5C3A", ink: "#2E3B2C" },
  umber: { glassA: "#D9C7D5", glassB: "#8E6A86", liquidA: "#E8D9E4", liquidB: "#A97B9F", capA: "#E8E1F2", capB: "#7A3E8F", capC: "#4A2458", ink: "#3A2232" },
  rose: { glassA: "#FBE0E8", glassB: "#E79AB1", liquidA: "#FCE8EE", liquidB: "#F0B6C8", capA: "#F3DCE5", capB: "#C52E66", capC: "#7A1F40", ink: "#3A2232" },
  smoke: { glassA: "#E4E2EC", glassB: "#AAA5BC", liquidA: "#F0EEF6", liquidB: "#CFCADD", capA: "#E8E1F2", capB: "#8F6BB5", capC: "#5B3E78", ink: "#3A2232" },
  bronze: { glassA: "#F6C7B8", glassB: "#D9786A", liquidA: "#F8D2C6", liquidB: "#E07F6F", capA: "#F3DCE5", capB: "#C52E66", capC: "#7A1F40", ink: "#3A2232" },
};

const commonDefs = (p) => `
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFCFA"/><stop offset="0.55" stop-color="#FFF2F5"/><stop offset="1" stop-color="#F3DCE5"/>
  </linearGradient>
  <radialGradient id="air" cx="0.22" cy="0.12" r="0.9">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/><stop offset="0.55" stop-color="#FFF2F5" stop-opacity="0.4"/><stop offset="1" stop-color="#E8E1F2" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="plinth" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#F3DCE5"/><stop offset="0.35" stop-color="#FFFFFF"/><stop offset="0.7" stop-color="#FFF7F9"/><stop offset="1" stop-color="#E8E1F2"/>
  </linearGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${p.glassB}" stop-opacity="0.92"/>
    <stop offset="0.18" stop-color="${p.glassA}" stop-opacity="0.96"/>
    <stop offset="0.52" stop-color="${p.glassA}" stop-opacity="0.8"/>
    <stop offset="0.82" stop-color="${p.glassB}" stop-opacity="0.95"/>
    <stop offset="1" stop-color="${p.glassB}"/>
  </linearGradient>
  <linearGradient id="liquid" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${p.liquidB}"/><stop offset="0.28" stop-color="${p.liquidA}"/><stop offset="0.7" stop-color="${p.liquidA}"/><stop offset="1" stop-color="${p.liquidB}"/>
  </linearGradient>
  <linearGradient id="cap" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${p.capC}"/><stop offset="0.28" stop-color="${p.capA}"/><stop offset="0.55" stop-color="${p.capB}"/><stop offset="0.82" stop-color="${p.capA}"/><stop offset="1" stop-color="${p.capC}"/>
  </linearGradient>
  <linearGradient id="highlight" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="0.45" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="label" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFF4F7"/>
  </linearGradient>
  <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26"/></filter>
  <filter id="soft2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="grain">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="linear" slope="0.045" intercept="0"/></feComponentTransfer>
  </filter>
`;

const labelBlock = (p, opts = {}) => {
  const { x = -104, y = -500, w = 208, h = 250, name, en, volume, dark = false } = opts;
  const ink = dark ? "#FFF7F9" : p.ink;
  const rule = dark ? "rgba(255,247,249,0.3)" : "rgba(58,34,50,0.18)";
  return `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${dark ? "rgba(40,28,20,0.42)" : "url(#label)"}" stroke="${rule}" stroke-width="1.2"/>
      <text x="0" y="${y + 52}" text-anchor="middle" font-family="Cormorant Garamond" font-size="30" letter-spacing="8" fill="${ink}">AZIN</text>
      <line x1="${x + 26}" y1="${y + 74}" x2="${x + w - 26}" y2="${y + 74}" stroke="${rule}" stroke-width="1"/>
      <text x="0" y="${y + 124}" text-anchor="middle" font-family="Vazirmatn" font-size="26" font-weight="500" fill="${ink}">${name}</text>
      <text x="0" y="${y + 158}" text-anchor="middle" font-family="Vazirmatn" font-size="17" fill="${ink}" opacity="0.75">${en}</text>
      <text x="0" y="${y + 210}" text-anchor="middle" font-family="Vazirmatn" font-size="18" fill="${ink}" opacity="0.8">${volume}</text>
    </g>`;
};

function shadow(width = 300) {
  return `<ellipse cx="0" cy="18" rx="${width}" ry="${Math.round(width * 0.105)}" fill="#6B5138" opacity="0.24" filter="url(#soft2)"/>
  <ellipse cx="0" cy="8" rx="${Math.round(width * 0.62)}" ry="${Math.round(width * 0.04)}" fill="#4D3622" opacity="0.32" filter="url(#soft2)"/>`;
}

function botanical(flip = 1) {
  return `<g transform="translate(${flip * 205}, -630) rotate(${flip * 8})" opacity="0.5" stroke="#7E7F58" fill="none" stroke-width="2.4">
    <path d="M0 0 C 10 -120, -18 -250, 8 -380"/>
    ${[-70, -130, -190, -250, -305].map((y, i) => `<path d="M${i % 2 ? 4 : 2} ${y} q ${i % 2 ? -52 : 54} -20 ${i % 2 ? -80 : 82} -42" stroke-width="2"/>`).join("")}
  </g>`;
}

function dropper(p, o) {
  return `
  ${shadow(170)}
  <g filter="url(#soft)" opacity="0.5"><rect x="-62" y="-742" width="124" height="720" fill="${p.glassB}"/></g>
  <path d="M-142 0 L-142 -540 Q-142 -612 -76 -636 L-32 -652 L-32 -694 L32 -694 L32 -652 L76 -636 Q142 -612 142 -540 L142 0 Z" fill="url(#glass)" stroke="rgba(90,66,46,0.28)" stroke-width="2"/>
  <path d="M-130 -32 L-130 -530 Q-130 -596 -70 -620 L-24 -638 L-24 -660 L24 -660 L24 -638 L70 -620 Q130 -596 130 -530 L130 -32 Z" fill="url(#liquid)" opacity="0.93"/>
  <rect x="-96" y="-630" width="22" height="560" rx="11" fill="url(#highlight)" opacity="0.85"/>
  <rect x="-124" y="-500" width="80" height="390" rx="40" fill="#FFFFFF" opacity="0.1"/>
  <rect x="-31" y="-756" width="62" height="64" rx="5" fill="url(#cap)"/>
  <rect x="-40" y="-768" width="80" height="16" rx="8" fill="${p.capB}"/>
  <path d="M-17 -824 Q-17 -856 0 -856 Q17 -856 17 -824 L17 -760 L-17 -760 Z" fill="${p.capC}"/>
  <ellipse cx="0" cy="-856" rx="17" ry="7" fill="${p.capB}"/>
  ${labelBlock(p, { name: o.fa, en: o.en, volume: o.vol, y: -470, h: 250 })}
  ${o.stem ? botanical(1) : ""}`;
}

function pump(p, o) {
  return `
  ${shadow(200)}
  <g filter="url(#soft)" opacity="0.45"><rect x="-70" y="-700" width="140" height="690" fill="${p.glassB}"/></g>
  <path d="M-165 0 L-165 -520 Q-165 -600 -90 -620 L-40 -632 L-40 -660 L40 -660 L40 -632 L90 -620 Q165 -600 165 -520 L165 0 Z" fill="url(#glass)" stroke="rgba(90,66,46,0.28)" stroke-width="2"/>
  <path d="M-152 -30 L-152 -510 Q-152 -582 -84 -602 L-32 -616 L-32 -646 L32 -646 L32 -616 L84 -602 Q152 -582 152 -510 L152 -30 Z" fill="url(#liquid)" opacity="0.95"/>
  <rect x="-112" y="-600" width="26" height="530" rx="13" fill="url(#highlight)"/>
  <rect x="-45" y="-724" width="90" height="68" rx="6" fill="url(#cap)"/>
  <rect x="-28" y="-790" width="56" height="72" rx="10" fill="${p.capB}"/>
  <path d="M28 -774 L92 -774 Q102 -774 102 -764 L102 -752 Q102 -742 92 -742 L28 -742 Z" fill="${p.capB}"/>
  ${labelBlock(p, { name: o.fa, en: o.en, volume: o.vol, y: -470, h: 260 })}
  ${o.stem ? botanical(-1) : ""}`;
}

function jar(p, o) {
  return `
  ${shadow(245)}
  <g filter="url(#soft)" opacity="0.45"><rect x="-190" y="-320" width="380" height="320" fill="${p.glassB}"/></g>
  <path d="M-196 0 L-196 -232 Q-196 -270 -158 -270 L158 -270 Q196 -270 196 -232 L196 0 Z" fill="url(#glass)" stroke="rgba(90,66,46,0.28)" stroke-width="2"/>
  <path d="M-184 -34 L-184 -226 Q-184 -258 -152 -258 L152 -258 Q184 -258 184 -226 L184 -34 Z" fill="url(#liquid)"/>
  <rect x="-140" y="-250" width="26" height="220" rx="13" fill="url(#highlight)"/>
  <rect x="-205" y="-356" width="410" height="96" rx="14" fill="url(#cap)" stroke="rgba(90,66,46,0.25)" stroke-width="2"/>
  <ellipse cx="0" cy="-356" rx="205" ry="22" fill="${p.capA}" opacity="0.55"/>
  <ellipse cx="0" cy="-356" rx="205" ry="22" fill="none" stroke="${p.capC}" stroke-opacity="0.3" stroke-width="2"/>
  <text x="0" y="-298" text-anchor="middle" font-family="Cormorant Garamond" font-size="30" letter-spacing="8" fill="${p.capC}" opacity="0.8">AZIN</text>
  ${labelBlock(p, { name: o.fa, en: o.en, volume: o.vol, y: -210, h: 170, x: -120, w: 240 })}
  ${o.stem ? botanical(1) : ""}`;
}

function tube(p, o) {
  return `
  ${shadow(150)}
  <g filter="url(#soft)" opacity="0.4"><rect x="-60" y="-650" width="120" height="640" fill="${p.glassB}"/></g>
  <path d="M-118 0 L-128 -600 Q-130 -636 -96 -644 L96 -644 Q130 -636 128 -600 L118 0 Z" fill="url(#glass)" stroke="rgba(90,66,46,0.24)" stroke-width="2"/>
  <path d="M-110 -16 L-116 -600 Q-117 -626 -94 -632 L-94 -608 Q-70 -620 -40 -620 L-40 -16 Z" fill="#FFFFFF" opacity="0.2"/>
  <rect x="-76" y="-716" width="152" height="80" rx="8" fill="url(#cap)"/>
  <rect x="-76" y="-704" width="152" height="6" fill="${p.capC}" opacity="0.4"/>
  <rect x="57" y="-600" width="18" height="560" rx="9" fill="url(#highlight)" opacity="0.65"/>
  ${labelBlock(p, { name: o.fa, en: o.en, volume: o.vol, y: -560, h: 300, x: -92, w: 184 })}
  ${o.stem ? botanical(-1) : ""}`;
}

function tall(p, o) {
  return `
  ${shadow(190)}
  <g filter="url(#soft)" opacity="0.4"><rect x="-65" y="-860" width="130" height="850" fill="${p.glassB}"/></g>
  <path d="M-158 0 L-158 -720 Q-158 -790 -84 -808 L-45 -818 L-45 -862 L45 -862 L45 -818 L84 -808 Q158 -790 158 -720 L158 0 Z" fill="url(#glass)" stroke="rgba(90,66,46,0.26)" stroke-width="2"/>
  <path d="M-146 -26 L-146 -712 Q-146 -772 -80 -790 L-36 -804 L-36 -842 L36 -842 L36 -804 L80 -790 Q146 -772 146 -712 L146 -26 Z" fill="url(#liquid)" opacity="0.94"/>
  <rect x="-112" y="-760" width="24" height="700" rx="12" fill="url(#highlight)"/>
  <rect x="-52" y="-922" width="104" height="68" rx="8" fill="url(#cap)"/>
  <path d="M-30 -928 Q-30 -958 0 -958 Q30 -958 30 -928 L30 -900 L-30 -900 Z" fill="${p.capB}"/>
  ${labelBlock(p, { name: o.fa, en: o.en, volume: o.vol, y: -650, h: 330, x: -122, w: 244 })}
  ${o.stem ? botanical(1) : ""}`;
}

function compact(p, o) {
  return `
  ${shadow(210)}
  <g filter="url(#soft)" opacity="0.5"><ellipse cx="0" cy="-120" rx="210" ry="120" fill="${p.glassB}"/></g>
  <ellipse cx="0" cy="-12" rx="208" ry="46" fill="${p.capC}" opacity="0.45" filter="url(#soft2)"/>
  <path d="M-212 -40 L-212 -150 Q0 -210 212 -150 L212 -40 Q0 20 -212 -40 Z" fill="url(#cap)"/>
  <ellipse cx="0" cy="-150" rx="212" ry="58" fill="${p.capA}" stroke="${p.capC}" stroke-opacity="0.35" stroke-width="2"/>
  <ellipse cx="0" cy="-150" rx="176" ry="42" fill="none" stroke="${p.capC}" stroke-opacity="0.25"/>
  <text x="0" y="-142" text-anchor="middle" font-family="Cormorant Garamond" font-size="34" letter-spacing="10" fill="${p.capC}">AZIN</text>
  <text x="0" y="-88" text-anchor="middle" font-family="Vazirmatn" font-size="21" fill="${p.capC}" opacity="0.8">${o.fa}</text>
  ${o.stem ? botanical(-1) : ""}`;
}

function lipstick(p, o) {
  return `
  ${shadow(95)}
  <g filter="url(#soft)" opacity="0.45"><rect x="-46" y="-380" width="92" height="370" fill="${p.glassB}"/></g>
  <rect x="-70" y="-350" width="140" height="350" rx="14" fill="url(#cap)"/>
  <rect x="-70" y="-350" width="34" height="350" rx="14" fill="${p.capA}" opacity="0.35"/>
  <rect x="-62" y="-390" width="124" height="46" rx="8" fill="${p.capC}"/>
  <rect x="-55" y="-580" width="110" height="200" rx="10" fill="${p.liquidB}"/>
  <path d="M-55 -580 L55 -580 L55 -500 Q55 -440 0 -410 Q-55 -440 -55 -500 Z" fill="${p.liquidA}"/>
  <rect x="-42" y="-560" width="16" height="120" rx="8" fill="#FFFFFF" opacity="0.22"/>
  <text x="0" y="-250" text-anchor="middle" font-family="Cormorant Garamond" font-size="22" letter-spacing="7" fill="${p.capC}">AZIN</text>
  ${o.stem ? botanical(1) : ""}`;
}

function perfume(p, o) {
  return `
  ${shadow(160)}
  <g filter="url(#soft)" opacity="0.45"><polygon points="-120,-520 120,-520 150,0 -150,0" fill="${p.glassB}"/></g>
  <polygon points="-128,-560 128,-560 172,-40 150,0 -150,0 -172,-40" fill="url(#glass)" stroke="rgba(90,66,46,0.32)" stroke-width="2"/>
  <polygon points="-118,-548 118,-548 154,-52 136,-16 -136,-16 -154,-52" fill="url(#liquid)" opacity="0.72"/>
  <path d="M-118 -540 L-76 -540 L-96 -20 L-136 -20 Z" fill="#FFFFFF" opacity="0.18"/>
  <rect x="-52" y="-646" width="104" height="96" rx="7" fill="url(#cap)"/>
  <rect x="-36" y="-706" width="72" height="70" rx="5" fill="${p.capB}"/>
  <rect x="-96" y="-430" width="192" height="190" rx="2" fill="url(#label)" stroke="rgba(74,53,36,0.24)"/>
  <text x="0" y="-380" text-anchor="middle" font-family="Cormorant Garamond" font-size="26" letter-spacing="8" fill="${p.ink}">AZIN</text>
  <text x="0" y="-330" text-anchor="middle" font-family="Vazirmatn" font-size="23" fill="${p.ink}">${o.fa}</text>
  <text x="0" y="-286" text-anchor="middle" font-family="Vazirmatn" font-size="15" fill="${p.ink}" opacity="0.7">${o.vol}</text>
  ${o.stem ? botanical(1) : ""}`;
}

function tin(p, o) {
  return `
  ${shadow(150)}
  <g filter="url(#soft)" opacity="0.45"><ellipse cx="0" cy="-40" rx="160" ry="105" fill="${p.glassB}"/></g>
  <path d="M-165 -80 L-165 -150 Q0 -190 165 -150 L165 -80 Q0 -40 -165 -80 Z" fill="url(#cap)"/>
  <ellipse cx="0" cy="-150" rx="165" ry="52" fill="${p.capA}" stroke="${p.capC}" stroke-opacity="0.3" stroke-width="2"/>
  <ellipse cx="0" cy="-150" rx="132" ry="38" fill="none" stroke="${p.capC}" stroke-opacity="0.25"/>
  <text x="0" y="-144" text-anchor="middle" font-family="Cormorant Garamond" font-size="28" letter-spacing="9" fill="${p.capC}">AZIN</text>
  <text x="0" y="-104" text-anchor="middle" font-family="Vazirmatn" font-size="18" fill="${p.capC}" opacity="0.8">${o.fa}</text>
  ${o.stem ? botanical(-1) : ""}`;
}

const kinds = { dropper, pump, jar, tube, tall, compact, lipstick, perfume, tin };

const products = [
  { slug: "serum-vitamin-c", kind: "dropper", palette: "amber", fa: "سرم روشن‌کننده", en: "Radiance Serum", vol: "۳۰ میلی‌لیتر", stem: true },
  { slug: "serum-niacinamide", kind: "dropper", palette: "clear", fa: "سرم تعادل‌بخش", en: "Balance Serum", vol: "۳۰ میلی‌لیتر" },
  { slug: "cream-ceramide", kind: "jar", palette: "ivory", fa: "کرم آبرسان", en: "Ceramide Cream", vol: "۵۰ میلی‌لیتر", stem: true },
  { slug: "gel-moisturizer", kind: "pump", palette: "sage", fa: "ژل مرطوب‌کننده", en: "Hydra Gel", vol: "۵۰ میلی‌لیتر" },
  { slug: "cleanser", kind: "pump", palette: "ivory", fa: "فوم شوینده", en: "Gentle Cleanser", vol: "۱۵۰ میلی‌لیتر" },
  { slug: "cleansing-oil", kind: "pump", palette: "amber", fa: "روغن پاک‌کننده", en: "Cleansing Oil", vol: "۱۰۰ میلی‌لیتر" },
  { slug: "toner", kind: "tall", palette: "clear", fa: "تونر آبرسان", en: "Hydrating Toner", vol: "۲۰۰ میلی‌لیتر" },
  { slug: "sunscreen", kind: "tube", palette: "ivory", fa: "ضدآفتاب مینرال", en: "Mineral SPF 50", vol: "۵۰ میلی‌لیتر", stem: true },
  { slug: "clay-mask", kind: "jar", palette: "umber", fa: "ماسک خاک رس", en: "Purifying Clay Mask", vol: "۷۵ میلی‌لیتر" },
  { slug: "eye-cream", kind: "jar", palette: "rose", fa: "کرم دور چشم", en: "Eye Contour Cream", vol: "۱۵ میلی‌لیتر" },
  { slug: "facial-oil", kind: "dropper", palette: "amber", fa: "روغن گل رز", en: "Rose Facial Oil", vol: "۳۰ میلی‌لیتر", stem: true },
  { slug: "micellar", kind: "tall", palette: "clear", fa: "آب میسلار", en: "Micellar Water", vol: "۲۰۰ میلی‌لیتر" },
  { slug: "shampoo", kind: "tall", palette: "ivory", fa: "شامپو تقویت‌کننده", en: "Fortifying Shampoo", vol: "۲۵۰ میلی‌لیتر" },
  { slug: "conditioner", kind: "tall", palette: "smoke", fa: "نرم‌کننده ابریشمی", en: "Silk Conditioner", vol: "۲۵۰ میلی‌لیتر" },
  { slug: "hair-mask", kind: "jar", palette: "bronze", fa: "ماسک مو", en: "Keratin Hair Mask", vol: "۲۰۰ میلی‌لیتر" },
  { slug: "hair-oil", kind: "dropper", palette: "amber", fa: "روغن آرگان مو", en: "Argan Hair Oil", vol: "۵۰ میلی‌لیتر" },
  { slug: "body-lotion", kind: "pump", palette: "ivory", fa: "لوسیون بدن", en: "Body Lotion", vol: "۲۵۰ میلی‌لیتر" },
  { slug: "body-scrub", kind: "jar", palette: "rose", fa: "اسکراب بدن", en: "Rose Body Polish", vol: "۲۰۰ میلی‌لیتر" },
  { slug: "hand-cream", kind: "tube", palette: "bronze", fa: "کرم دست", en: "Hand Cream", vol: "۵۰ میلی‌لیتر" },
  { slug: "lip-balm", kind: "tin", palette: "rose", fa: "بالم لب", en: "Lip Balm", vol: "۱۵ گرم" },
  { slug: "foundation", kind: "pump", palette: "amber", fa: "کرم پودر", en: "Skin Tint", vol: "۳۰ میلی‌لیتر" },
  { slug: "lipstick", kind: "lipstick", palette: "bronze", fa: "رژ لب مخملی", en: "Velvet Lip", vol: "۳٫۵ گرم" },
  { slug: "blush", kind: "compact", palette: "rose", fa: "رژگونه کرمی", en: "Cream Blush", vol: "۵ گرم" },
  { slug: "perfume", kind: "perfume", palette: "smoke", fa: "عطر امضا", en: "Signature Eau de Parfum", vol: "۵۰ میلی‌لیتر", stem: true },
];

function scene(inner, palette = palettes.ivory, withGrain = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
    <defs>${commonDefs(palette)}</defs>
    <rect width="1200" height="1500" fill="url(#bg)"/>
    <rect width="1200" height="1500" fill="url(#air)"/>
    <path d="M120 0 L560 0 L330 1500 L0 1500 Z" fill="#FFF8EC" opacity="0.25" filter="url(#soft)"/>
    <ellipse cx="930" cy="250" rx="420" ry="300" fill="#FFF8ED" opacity="0.35" filter="url(#soft)"/>
    <g>
      <ellipse cx="600" cy="1180" rx="460" ry="120" fill="#C52E66" opacity="0.14" filter="url(#soft)"/>
      <path d="M185 1120 L1015 1120 L1052 1260 L148 1260 Z" fill="url(#plinth)"/>
      <path d="M185 1120 L1015 1120 L1022 1144 L178 1144 Z" fill="#FFFFFF" opacity="0.9"/>
      <path d="M148 1260 L1052 1260 L1052 1276 L148 1276 Z" fill="#E8E1F2" opacity="0.7"/>
      <path d="M220 1180 L1010 1180" stroke="#C52E66" stroke-opacity="0.16" stroke-width="1.5"/>
    </g>
    <g transform="translate(600,1120)">
      ${inner}
    </g>
    ${withGrain ? `<rect width="1200" height="1500" fill="#C52E66" filter="url(#grain)" opacity="0.04" style="mix-blend-mode:multiply"/>` : ""}
  </svg>`;
}

function heroScene() {
  const p1 = palettes.amber;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="2000" viewBox="0 0 1600 2000">
    <defs>${commonDefs(p1)}
      <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF2F5"/><stop offset="0.5" stop-color="#FFFCFA"/><stop offset="1" stop-color="#E8E1F2"/></linearGradient>
    </defs>
    <rect width="1600" height="2000" fill="url(#wall)"/>
    <rect width="1600" height="2000" fill="url(#air)"/>
    <path d="M0 0 L700 0 L300 2000 L0 2000 Z" fill="#FFFFFF" opacity="0.32" filter="url(#soft)"/>
    <ellipse cx="1180" cy="300" rx="520" ry="420" fill="#F3DCE5" opacity="0.55" filter="url(#soft)"/>
    <path d="M120 1500 L1480 1500 L1560 2000 L40 2000 Z" fill="url(#plinth)"/>
    <path d="M120 1500 L1480 1500 L1488 1532 L112 1532 Z" fill="#FFFFFF"/>
    <ellipse cx="820" cy="1560" rx="620" ry="150" fill="#C52E66" opacity="0.16" filter="url(#soft)"/>
    <g transform="translate(560,1500) scale(0.95)">${dropper(p1, { fa: "سرم روشن‌کننده", en: "Radiance Serum", vol: "۳۰ میلی‌لیتر" })}</g>
    <g transform="translate(1080,1530) scale(0.72)">${jar(palettes.ivory, { fa: "کرم آبرسان", en: "Ceramide Cream", vol: "۵۰ میلی‌لیتر" })}</g>
    <g transform="translate(380,1600) scale(0.5)">${tin(palettes.rose, { fa: "بالم لب", en: "Lip Balm", vol: "۱۵ گرم" })}</g>
    <g transform="translate(1320,1180) scale(2.3)" opacity="0.75">${botanical(-1)}</g>
    <rect width="1600" height="2000" fill="#C52E66" filter="url(#grain)" opacity="0.04" style="mix-blend-mode:multiply"/>
  </svg>`;
}

async function render(svg, out, width) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Vazirmatn" },
  });
  const png = resvg.render().asPng();
  await sharp(png).jpeg({ quality: 90, mozjpeg: true }).toFile(out);
  console.log("rendered", path.relative(root, out));
}


function campaignScene() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1050" viewBox="0 0 1400 1050">
    <defs>${commonDefs(palettes.rose)}
      <radialGradient id="campAir" cx="0.7" cy="0.2" r="0.9"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="0.6" stop-color="#F3DCE5" stop-opacity="0.35"/><stop offset="1" stop-color="#E8E1F2" stop-opacity="0"/></radialGradient>
      <linearGradient id="campBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF2F5"/><stop offset="0.5" stop-color="#FFFCFA"/><stop offset="1" stop-color="#DDE9D8"/></linearGradient>
    </defs>
    <rect width="1400" height="1050" fill="url(#campBg)"/>
    <rect width="1400" height="1050" fill="url(#campAir)"/>
    <circle cx="1120" cy="180" r="300" fill="#F3DCE5" opacity="0.5" filter="url(#soft)"/>
    <circle cx="220" cy="820" r="260" fill="#E8E1F2" opacity="0.6" filter="url(#soft)"/>
    <ellipse cx="700" cy="880" rx="520" ry="100" fill="#C52E66" opacity="0.13" filter="url(#soft)"/>
    <path d="M200 830 L1200 830 L1260 1050 L140 1050 Z" fill="url(#plinth)"/>
    <path d="M200 830 L1200 830 L1206 852 L194 852 Z" fill="#FFFFFF" opacity="0.9"/>
    <g transform="translate(520,830) scale(0.92)">${dropper(palettes.rose, { fa: "سرم روشن‌کننده", en: "Radiance Serum", vol: "۳۰ میلی‌لیتر" })}</g>
    <g transform="translate(960,845) scale(0.78)">${jar(palettes.clear, { fa: "کرم آبرسان", en: "Ceramide Cream", vol: "۵۰ میلی‌لیتر" })}</g>
    <g transform="translate(1180,900) scale(0.44)">${tin(palettes.sage, { fa: "بالم لب", en: "Lip Balm", vol: "۱۵ گرم" })}</g>
    <g transform="translate(180,300) scale(1.6)" opacity="0.55">${botanical(1)}</g>
    <rect width="1400" height="1050" fill="#C52E66" filter="url(#grain)" opacity="0.035" style="mix-blend-mode:multiply"/>
  </svg>`;
}

function aboutScene() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200">
    <defs>${commonDefs(palettes.sage)}
      <linearGradient id="aboutBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DDE9D8"/><stop offset="0.45" stop-color="#FFFCFA"/><stop offset="1" stop-color="#F3DCE5"/></linearGradient>
    </defs>
    <rect width="1600" height="1200" fill="url(#aboutBg)"/>
    <circle cx="1280" cy="260" r="330" fill="#FFFFFF" opacity="0.55" filter="url(#soft)"/>
    <circle cx="260" cy="900" r="300" fill="#E8E1F2" opacity="0.6" filter="url(#soft)"/>
    <path d="M180 940 L1420 940 L1480 1200 L120 1200 Z" fill="url(#plinth)"/>
    <path d="M180 940 L1420 940 L1426 966 L174 966 Z" fill="#FFFFFF" opacity="0.9"/>
    <g transform="translate(560,940) scale(0.72)">${jar(palettes.rose, { fa: "کرم آبرسان", en: "Ceramide Cream", vol: "۵۰ میلی‌لیتر" })}</g>
    <g transform="translate(940,940) scale(0.72)">${dropper(palettes.amber, { fa: "روغن گل رز", en: "Rose Facial Oil", vol: "۳۰ میلی‌لیتر" })}</g>
    <g transform="translate(1260,980) scale(0.42)">${tin(palettes.sage, { fa: "بالم لب", en: "Lip Balm", vol: "۱۵ گرم" })}</g>
    <g transform="translate(1330,330) scale(1.9)" opacity="0.6">${botanical(-1)}</g>
    <g transform="translate(220,340) scale(1.3)" opacity="0.4">${botanical(1)}</g>
    <rect width="1600" height="1200" fill="#2F7D5B" filter="url(#grain)" opacity="0.025" style="mix-blend-mode:multiply"/>
  </svg>`;
}

function ogScene() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="ogBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF2F5"/><stop offset="0.5" stop-color="#FFFCFA"/><stop offset="1" stop-color="#E8E1F2"/></linearGradient>
      <radialGradient id="ogGlow" cx="0.8" cy="0.2" r="0.8"><stop offset="0" stop-color="#F3DCE5" stop-opacity="0.9"/><stop offset="1" stop-color="#F3DCE5" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#ogBg)"/>
    <rect width="1200" height="630" fill="url(#ogGlow)"/>
    <circle cx="1010" cy="520" r="230" fill="#DDE9D8" opacity="0.65"/>
    <circle cx="1080" cy="100" r="150" fill="#F3DCE5" opacity="0.8"/>
    <g transform="translate(78,150)">
      <text x="0" y="0" font-family="Cormorant Garamond" font-size="96" letter-spacing="18" fill="#29232B">AZIN</text>
      <text x="4" y="62" font-family="Vazirmatn" font-size="34" letter-spacing="10" fill="#C52E66">آذین</text>
      <text x="0" y="132" font-family="Vazirmatn" font-size="27" fill="#514750">مراقبت پوست، هر روز تازه.</text>
      <text x="0" y="184" font-family="Vazirmatn" font-size="18" fill="#77707A">سرم · مرطوب‌کننده · ضدآفتاب · مراقبت مو · آرایش</text>
    </g>
    <g transform="translate(900,330) scale(2.4)" opacity="0.9">
      <path d="M32 7c5.8 7.4 8.7 15.3 8.7 23.4 0 9.1-3 16.7-8.7 23.6-5.7-6.9-8.7-14.5-8.7-23.6C23.3 22.3 26.2 14.4 32 7Z" fill="#C52E66" fill-opacity="0.14" stroke="#C52E66" stroke-width="1.4"/>
      <path d="M31 30c-7.7-1.4-14.6 1.1-20.5 7.4 6.2 6 13.4 7.7 21.5 5.2" stroke="#C52E66" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <path d="M33 30c7.7-1.4 14.6 1.1 20.5 7.4-6.2 6-13.4 7.7-21.5 5.2" stroke="#C52E66" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <circle cx="32" cy="39" r="2.4" fill="#C52E66"/>
    </g>
  </svg>`;
}

const kindScale = {
  compact: { scale: 2.1, offsetY: 20 },
  tin: { scale: 2.2, offsetY: 150 },
  lipstick: { scale: 1.7, offsetY: 0 },
  perfume: { scale: 1.15, offsetY: 0 },
};

for (const product of products) {
  const renderer = kinds[product.kind];
  const adjustment = kindScale[product.kind];
  const inner = renderer(palettes[product.palette], product);
  const framed = adjustment
    ? `<g transform="translate(0 ${adjustment.offsetY}) scale(${adjustment.scale})">${inner}</g>`
    : inner;
  const svg = scene(framed, palettes[product.palette]);
  await render(svg, path.join(outDir, `${product.slug}.jpg`), 1200);
}

await render(heroScene(), path.join(editDir, "hero-still.jpg"), 1600);
await render(campaignScene(), path.join(editDir, "campaign-glow.jpg"), 1400);
await render(aboutScene(), path.join(editDir, "about-still.jpg"), 1600);
await render(ogScene(), path.join(root, "public/og-azin.jpg"), 1200);
