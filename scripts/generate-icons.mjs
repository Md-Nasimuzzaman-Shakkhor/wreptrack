// Generates favicon + app icons from the WR monogram.
// Keep MONOGRAM in sync with src/components/brand/monogram.tsx (MonogramPaths).
// Run: node scripts/generate-icons.mjs
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const MONOGRAM = `
  <defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F4F4F4"/><stop offset=".5" stop-color="#C8CDD3"/><stop offset="1" stop-color="#929BA5"/>
  </linearGradient></defs>
  <rect x="2" y="21" width="5" height="22" rx=".75" fill="#929BA5"/>
  <rect x="7.5" y="26" width="2.5" height="12" fill="#5C636B"/>
  <rect x="57" y="21" width="5" height="22" rx=".75" fill="#929BA5"/>
  <rect x="54" y="26" width="2.5" height="12" fill="#5C636B"/>
  <rect x="10" y="30.75" width="44" height="2.5" fill="#C8CDD3"/>
  <g fill="url(#m)" fill-rule="evenodd" transform="translate(32 32) scale(.92) translate(-32.25 -32)">
    <path d="M8 15H14L17.2 35L20.5 25H25.5L28.8 35L32 15H38L32.5 49H26.8L23 37L19.2 49H13.5Z"/>
    <path d="M38 15H50L55 20V27.5L51 31.5L56.5 49H50L45.2 33H44V49H38ZM44 20.5V27.5H48L49.5 26V22L48 20.5Z"/>
  </g>`;

/** Square app tile: obsidian plate, gunmetal frame, monogram scaled by `inset` (0–1 of the tile). */
function tile(inset, { frame = true } = {}) {
  const pad = (64 * (1 - inset)) / 2 / inset;
  const vb = 64 + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${vb} ${vb}">
  <rect x="${-pad}" y="${-pad}" width="${vb}" height="${vb}" fill="#08090B"/>
  ${frame ? `<rect x="${-pad + vb * 0.04}" y="${-pad + vb * 0.04}" width="${vb * 0.92}" height="${vb * 0.92}" fill="none" stroke="#343A40" stroke-width="${vb * 0.012}"/>` : ""}
  ${MONOGRAM}
</svg>`;
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 68 68">
  <rect x="-2" y="-2" width="68" height="68" rx="6" fill="#08090B"/>${MONOGRAM}
</svg>`;

await mkdir("public/icons", { recursive: true });
await writeFile("src/app/icon.svg", favicon);

const png = (svg, size, out) =>
  sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
await png(tile(0.72), 180, "src/app/apple-icon.png");
await png(tile(0.72), 192, "public/icons/icon-192.png");
await png(tile(0.72), 512, "public/icons/icon-512.png");
// maskable: keep the mark inside the 80% safe zone, no frame (launchers crop to circles/squircles)
await png(tile(0.56, { frame: false }), 512, "public/icons/maskable-512.png");
console.log("icons written");
