import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Cutest Cat Photo Contest — u-mfnakmal-cutest-cat-photo-contest-a8f65d39
//
// The entry is a single fixed image, generated for this competition and
// bundled in the repository as assets/cat.png (JPEG bytes, 1024x1024).
// The program simply copies that bundled asset to the output path, so both
// grader runs are byte-identical. It reads nothing outside the repository,
// uses no network, and needs no secrets.

function imageFormat(bytes: Buffer): string {
  if (
    bytes.length > 4 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  ) {
    return "PNG";
  }
  if (bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return "JPEG";
  }
  return "unknown";
}

function imageDimensions(bytes: Buffer): string {
  // PNG: width/height live in the IHDR chunk (bytes 16..24).
  if (
    bytes.length > 24 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  ) {
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    return `${width}x${height}`;
  }
  // JPEG: scan markers for the first Start-Of-Frame segment (SOF0/SOF2).
  if (bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = bytes[offset + 1];
      if (marker === 0xc0 || marker === 0xc2) {
        const height = bytes.readUInt16BE(offset + 5);
        const width = bytes.readUInt16BE(offset + 7);
        return `${width}x${height}`;
      }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const length = bytes.readUInt16BE(offset + 2);
      offset += 2 + length;
    }
  }
  return "unknown";
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const assetPath = join(import.meta.dirname, "assets", "cat.png");
const assetBytes = readFileSync(assetPath);

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, assetBytes);

console.log(
  `wrote ${outPath}: ${imageFormat(assetBytes)} ${assetBytes.length} bytes, ${imageDimensions(assetBytes)} px`,
);
