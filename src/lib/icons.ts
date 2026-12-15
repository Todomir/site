import sharp from "sharp";
import svg from "../../public/favicon.svg?raw";

export const icoSizes = [16, 32, 48];
export const manifestSizes = [192, 512];
export const faviconSize = 96;
export const touchSize = 180;

export function dimensions(size: number) {
  return `${size}x${size}`;
}

export function png(size: number) {
  return sharp(Buffer.from(svg), { density: 1152 })
    .resize(size)
    .png()
    .toBuffer();
}

export async function touchIcon() {
  const padding = 16;
  const background = "#b4a8ee";
  return sharp(await png(touchSize - 2 * padding))
    .extend({
      top: padding,
      bottom: padding,
      left: padding,
      right: padding,
      background,
    })
    .flatten({ background })
    .png()
    .toBuffer();
}

export async function favicon() {
  const images = await Promise.all(icoSizes.map(png));
  // ICO stores a six-byte header and one 16-byte directory entry per PNG.
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((image, index) => {
    const entry = 6 + 16 * index;
    header[entry] = header[entry + 1] = icoSizes[index];
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}
