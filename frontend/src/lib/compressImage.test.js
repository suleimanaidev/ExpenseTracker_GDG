import { describe, expect, it } from 'vitest';
import { compressImageForScan, scaledSize, SCAN_SKIP_BYTES } from './compressImage';

describe('scaledSize', () => {
  it('caps the longest edge at 1600 keeping aspect', () => {
    expect(scaledSize(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(scaledSize(3024, 4032)).toEqual({ width: 1200, height: 1600 });
  });

  it('leaves small images untouched', () => {
    expect(scaledSize(1200, 900)).toEqual({ width: 1200, height: 900 });
  });
});

describe('compressImageForScan', () => {
  it('returns PDFs and small images unchanged', async () => {
    const pdf = new File(['x'.repeat(SCAN_SKIP_BYTES + 1)], 'bill.pdf', {
      type: 'application/pdf',
    });
    const small = new File(['x'], 'bill.jpg', { type: 'image/jpeg' });
    expect(await compressImageForScan(pdf)).toBe(pdf);
    expect(await compressImageForScan(small)).toBe(small);
  });
});
