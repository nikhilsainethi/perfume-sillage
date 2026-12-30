import { describe, expect, it } from 'vitest';
import { snapBottle } from './galleryMotion';

describe('photograph gallery gestures', () => {
  it('ignores tap movement but recognises a short flick in either direction', () => {
    expect(snapBottle(0, 7, .75, 180)).toBe(0);
    expect(snapBottle(0, 28, 0, 430)).toBe(0);
    expect(snapBottle(0, 28, .7, 430)).toBe(1);
    expect(snapBottle(0, -28, -.7, 430)).toBe(-1);
  });

  it('commits a deliberate slow drag even on a wide screen', () => {
    expect(snapBottle(10, 51, 0, 180)).toBe(11);
    expect(snapBottle(10, -89, 0, 540)).toBe(9);
  });

  it('supports a long drag and maintains direction when wrapping', () => {
    expect(snapBottle(31, 180, 0, 180)).toBe(32);
    expect(snapBottle(32, 320, .21, 180)).toBe(34);
    expect(snapBottle(0, -338, -.5, 180)).toBe(-2);
  });

  it('lets the user catch a moving bottle and drag it back', () => {
    expect(snapBottle(.8, -80, -.49, 180)).toBe(0);
    expect(snapBottle(2, 56, -.75, 180)).toBe(2);
  });
});
