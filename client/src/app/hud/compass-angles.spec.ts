import { describe, expect, it } from 'vitest';
import { compassAngles, nearestTurn } from './compass-angles';

describe('compassAngles', () => {
  describe('2D (north up)', () => {
    it('keeps the rose still', () => {
      expect(compassAngles(30, false, 90).rose).toBe(0);
    });

    it('points the needle up for an exit due north and right for one due east', () => {
      expect(compassAngles(90, false, 90).needle).toBe(0);
      expect(compassAngles(0, false, 90).needle).toBe(90);
      expect(compassAngles(270, false, 90).needle).toBe(180); // south
      expect(compassAngles(135, false, 90).needle).toBe(315); // north-west: up-left
    });
  });

  describe('3D (the heading is up)', () => {
    it('points the needle up when the exit is straight ahead', () => {
      expect(compassAngles(180, false, 180).needle).toBe(0); // facing west, exit west
    });

    it('turns the rose so N points to the real north', () => {
      // facing east: north is on the left, a quarter turn anticlockwise
      expect(compassAngles(0, false, 0).rose).toBe(270);
      // facing south: north is behind
      expect(compassAngles(0, false, 270).rose).toBe(180);
    });

    it('puts an exit to the north on the left when facing east', () => {
      expect(compassAngles(90, false, 0).needle).toBe(270);
    });
  });

  it('hides the needle when the hero is on an exit', () => {
    expect(compassAngles(0, true, 90).needle).toBeNull();
  });
});

describe('nearestTurn', () => {
  it('turns the short way across north', () => {
    expect(nearestTurn(350, 10)).toBe(370);
    expect(nearestTurn(10, 350)).toBe(-10);
  });

  it('keeps counting after several full turns', () => {
    expect(nearestTurn(725, 0)).toBe(720);
  });

  it('leaves small turns alone', () => {
    expect(nearestTurn(90, 120)).toBe(120);
  });
});
