// Generates the favicons (from the portrait) and the social preview image.
// Run with: node scripts/make-icons.mjs
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

// ---- Favicons: a tight crop of the face from the hero portrait ----
const FACE = { left: 118, top: 185, width: 390, height: 390 };
const face = await sharp("src/assets/portrait.jpg")
  .extract(FACE)
  .resize(512, 512)
  .grayscale()
  .linear(1.15, -14)
  .toBuffer();

const circleMask = Buffer.from(
  '<svg width="512" height="512"><circle cx="256" cy="256" r="256" fill="#fff"/></svg>',
);
const round = await sharp(face).composite([{ input: circleMask, blend: "dest-in" }]).png().toBuffer();
const roundAt = (size) => sharp(round).resize(size, size).png({ compressionLevel: 9, palette: true }).toBuffer();

// favicon.ico holds 16, 32 and 48 px PNGs.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(roundAt));
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((img, i) => {
  const at = 6 + i * 16;
  header.writeUInt8(sizes[i], at);
  header.writeUInt8(sizes[i], at + 1);
  header.writeUInt8(0, at + 2);
  header.writeUInt8(0, at + 3);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(img.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += img.length;
});
await writeFile("public/favicon.ico", Buffer.concat([header, ...images]));

// Larger round icon for browsers and Android.
await writeFile("public/icon-192.png", await roundAt(192));

// Apple touch icon: full-bleed square; iOS rounds the corners itself.
await sharp(face).resize(180, 180).png({ compressionLevel: 9, palette: true }).toFile("public/apple-touch-icon.png");

// ---- Social preview image ----
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#000"/>
  <text x="72" y="300" fill="#fff" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="150" letter-spacing="-6">Mohamed</text>
  <text x="72" y="440" fill="#fff" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="150" letter-spacing="-6">Rifkhan</text>
  <text x="76" y="548" fill="#fff" fill-opacity="0.72" font-family="Arial, sans-serif" font-size="36">DevOps engineer working with AWS, Azure and Kubernetes</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9, palette: true }).toFile("public/og-image.png");
console.log("icons written");
