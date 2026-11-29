// One-off generator for favicon.ico, apple-touch-icon.png and og-image.png.
// Run with: node scripts/make-icons.mjs
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";

const svg = await readFile("public/favicon.svg");

// favicon.ico: a single 32x32 PNG wrapped in an ICO container.
const png32 = await sharp(svg).resize(32, 32).png().toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6); header.writeUInt8(32, 7); header.writeUInt8(0, 8); header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
header.writeUInt32LE(png32.length, 14); header.writeUInt32LE(22, 18);
await writeFile("public/favicon.ico", Buffer.concat([header, png32]));

// Apple touch icon: full-bleed square (iOS rounds the corners itself).
const touch = svg.toString().replace('rx="14"', 'rx="0"');
await sharp(Buffer.from(touch)).resize(180, 180).png().toFile("public/apple-touch-icon.png");

// Social preview image.
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#000"/>
  <text x="72" y="300" fill="#fff" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="150" letter-spacing="-6">Mohamed</text>
  <text x="72" y="440" fill="#fff" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="150" letter-spacing="-6">Rifkhan</text>
  <text x="76" y="548" fill="#fff" fill-opacity="0.72" font-family="Arial, sans-serif" font-size="36">DevOps engineer working with AWS, Azure and Kubernetes</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9, palette: true }).toFile("public/og-image.png");
console.log("icons written");
