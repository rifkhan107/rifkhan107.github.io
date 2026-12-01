// Turns the portrait and certification badges into 1-bit "ink" images with
// Atkinson dithering, so every image on the site is pure black and white.
//
//   node scripts/make-art.mjs <badge-source-dir>
//
// Badge sources are the Credly PNGs, named <id>.img (see BADGES below).
// Output goes to src/assets/art/ and is committed, so builds don't need this.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const OUT = "src/assets/art";
const badgeDir = process.argv[2];
const BADGES = ["cka", "aws-saa", "gitops-scale", "terraform", "gitops-fund", "aws-ccp", "azure-fund", "google-it"];

await mkdir(OUT, { recursive: true });

function atkinson(gray, w, h) {
  const px = Float32Array.from(gray);
  const out = Buffer.alloc(w * h);
  const spread = [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = px[i] < 128 ? 0 : 255;
      out[i] = v;
      const err = (px[i] - v) / 8;
      for (const [dx, dy] of spread) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < w && ny < h) px[ny * w + nx] += err;
      }
    }
  }
  return out;
}

async function dither(input, file, size, tune = (s) => s, height = size) {
  const { data, info } = await tune(
    sharp(input).flatten({ background: "#ffffff" }).resize(size, height, { fit: "cover" }).grayscale(),
  )
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bits = atkinson(data, info.width, info.height);
  await sharp(bits, { raw: { width: info.width, height: info.height, channels: 1 } })
    .png({ palette: true, colours: 2, compressionLevel: 9 })
    .toFile(join(OUT, file));
  console.log("wrote", file);
}

// Hero portrait as an ink print, at the width it is shown (400 CSS px) so
// each dot maps to a whole pixel. Same aspect as the photo, so the two layers line up.
await dither("src/assets/portrait.jpg", "portrait-ink.png", 400, (s) =>
  s.normalise().linear(1, 38),
569);

if (badgeDir) {
  for (const id of BADGES) {
    await dither(join(badgeDir, `${id}.img`), `badge-${id}.png`, 260, (s) => s.normalise().linear(1.15, -10));
  }
}
