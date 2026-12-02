/**
 * Minimal JPEG reader used on user photos: checks that the bytes are a real JPEG,
 * reads the pixel size, and removes metadata segments that can hold personal data
 * (EXIF with GPS location and camera serial, XMP, IPTC, comments).
 * Image data is copied as is, so the photo is not re-compressed.
 */

export class InvalidJpegError extends Error {}

export interface StrippedJpeg {
  data: Buffer;
  width: number;
  height: number;
  /** True when at least one metadata segment was removed. */
  changed: boolean;
}

/** Segments kept: APP0 (JFIF), APP2 (ICC color profile), APP14 (Adobe color transform). */
const KEEP_APP = new Set([0xe0, 0xe2, 0xee]);
const COMMENT = 0xfe;
const SOS = 0xda;
const EOI = 0xd9;
/** Start-of-frame markers that carry the image size (not DHT C4, JPG C8, DAC CC). */
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

export function stripJpegMetadata(input: Buffer): StrippedJpeg {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) {
    throw new InvalidJpegError('Not a JPEG file');
  }
  const parts: Buffer[] = [input.subarray(0, 2)];
  let pos = 2;
  let width = 0;
  let height = 0;
  let changed = false;

  while (pos < input.length) {
    if (input[pos] !== 0xff) throw new InvalidJpegError('Broken JPEG structure');
    // Fill bytes (0xFF 0xFF ...) are allowed before a marker.
    while (input[pos] === 0xff && input[pos + 1] === 0xff) pos++;
    const marker = input[pos + 1];
    if (marker === undefined) throw new InvalidJpegError('Truncated JPEG');
    if (marker === EOI) throw new InvalidJpegError('JPEG has no image data');
    // Standalone markers without a length (TEM, RST0-7) are not expected before SOS.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(input.subarray(pos, pos + 2));
      pos += 2;
      continue;
    }
    if (pos + 4 > input.length) throw new InvalidJpegError('Truncated JPEG');
    const len = input.readUInt16BE(pos + 2);
    const end = pos + 2 + len;
    if (len < 2 || end > input.length) throw new InvalidJpegError('Truncated JPEG');

    if (marker === SOS) {
      if (!width || !height) throw new InvalidJpegError('JPEG has no frame header');
      // Everything from here (scan data and later segments) is image data.
      parts.push(input.subarray(pos));
      const data = changed ? Buffer.concat(parts) : input;
      return { data, width, height, changed };
    }
    if (SOF.has(marker)) {
      if (len < 7) throw new InvalidJpegError('Broken frame header');
      height = input.readUInt16BE(pos + 5);
      width = input.readUInt16BE(pos + 7);
    }
    const isApp = marker >= 0xe0 && marker <= 0xef;
    if ((isApp && !KEEP_APP.has(marker)) || marker === COMMENT) {
      changed = true;
    } else {
      parts.push(input.subarray(pos, end));
    }
    pos = end;
  }
  throw new InvalidJpegError('JPEG has no image data');
}
