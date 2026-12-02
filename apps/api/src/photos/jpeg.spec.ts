import { InvalidJpegError, stripJpegMetadata } from './jpeg';

const seg = (marker: number, payload: Buffer) => {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([head, payload]);
};

function sof(width: number, height: number) {
  const p = Buffer.alloc(15);
  p[0] = 8; // precision
  p.writeUInt16BE(height, 1);
  p.writeUInt16BE(width, 3);
  p[5] = 3; // components
  return seg(0xc0, p);
}

const SOI = Buffer.from([0xff, 0xd8]);
const JFIF = seg(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'binary'));
const EXIF = seg(0xe1, Buffer.from('Exif\0\0GPSLatitude=40.18', 'binary'));
const XMP = seg(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>', 'binary'));
const IPTC = seg(0xed, Buffer.from('Photoshop 3.0\0author', 'binary'));
const ICC = seg(0xe2, Buffer.from('ICC_PROFILE\0data', 'binary'));
const COM = seg(0xfe, Buffer.from('shot by Ani', 'binary'));
const SCAN = Buffer.concat([
  seg(0xda, Buffer.alloc(10)),
  Buffer.from([1, 2, 3, 0xff, 0x00, 4, 0xff, 0xd9]),
]);

describe('stripJpegMetadata', () => {
  it('removes EXIF/GPS, XMP, IPTC and comments, keeps JFIF, ICC and the image data', () => {
    const input = Buffer.concat([SOI, JFIF, EXIF, XMP, IPTC, ICC, COM, sof(1200, 1600), SCAN]);
    const out = stripJpegMetadata(input);
    expect(out.changed).toBe(true);
    expect(out.width).toBe(1200);
    expect(out.height).toBe(1600);
    expect(out.data).toEqual(Buffer.concat([SOI, JFIF, ICC, sof(1200, 1600), SCAN]));
    const text = out.data.toString('binary');
    expect(text).not.toContain('GPS');
    expect(text).not.toContain('xmpmeta');
    expect(text).not.toContain('Ani');
  });

  it('returns the same buffer when there is nothing to remove', () => {
    const input = Buffer.concat([SOI, JFIF, sof(10, 20), SCAN]);
    const out = stripJpegMetadata(input);
    expect(out.changed).toBe(false);
    expect(out.data).toBe(input);
  });

  it.each([
    ['empty', Buffer.alloc(0)],
    ['a PNG', Buffer.from('\x89PNG\r\n\x1a\n0000', 'binary')],
    ['truncated segment', Buffer.concat([SOI, JFIF.subarray(0, 8)])],
    ['no frame header', Buffer.concat([SOI, JFIF, SCAN])],
    ['no image data', Buffer.concat([SOI, JFIF, sof(10, 10), Buffer.from([0xff, 0xd9])])],
    ['garbage after header', Buffer.concat([SOI, Buffer.from('hello world')])],
  ])('rejects %s', (_name, input) => {
    expect(() => stripJpegMetadata(input)).toThrow(InvalidJpegError);
  });
});
