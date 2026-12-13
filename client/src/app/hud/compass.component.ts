import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { nearestTurn } from './compass-angles';

/** One tick of the degree ring: its angle and whether it is a long (30°) tick with a number. */
interface Tick { deg: number; major: boolean; }

const TICKS: Tick[] = Array.from({ length: 36 }, (_, i) => ({ deg: i * 10, major: i % 3 === 0 }));
/** Numbers on the ring every 30°, except where the N/E/S/W letters sit. */
const NUMBERS = TICKS.filter((t) => t.major && t.deg % 90 !== 0);
const CARDINALS = [{ deg: 0, text: 'N' }, { deg: 90, text: 'E' }, { deg: 180, text: 'S' }, { deg: 270, text: 'W' }];
const ORDINALS = [{ deg: 45, text: 'NE' }, { deg: 135, text: 'SE' }, { deg: 225, text: 'SW' }, { deg: 315, text: 'NW' }];

/** Centre of the dial in the SVG's own units (the crown sits above it). */
const CX = 100;
const CY = 116;

/**
 * A brass pocket compass, drawn in SVG so it stays sharp at any size. The rim
 * is polished brass; the face is glass, so the maze shows through it.
 * Presentational only: it draws the two angles it is given (see compass-angles.ts).
 */
@Component({
  selector: 'app-compass',
  templateUrl: './compass.component.html',
  styleUrl: './compass.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'img', '[attr.aria-label]': 'label()' },
})
export class CompassComponent {
  /** Rose rotation, clockwise degrees (0 = north up). */
  readonly rose = input(0);
  /** Needle rotation towards the exit, clockwise degrees; null hides it (hero on an exit). */
  readonly needle = input<number | null>(0);
  /** What a screen reader hears, e.g. "Compass: exit to the north-east". */
  readonly label = input('Compass');

  protected readonly cx = CX;
  protected readonly cy = CY;
  protected readonly ticks = TICKS;
  protected readonly numbers = NUMBERS;
  protected readonly cardinals = CARDINALS;
  protected readonly ordinals = ORDINALS;

  /**
   * The rotations actually applied. Each new angle is moved by whole turns to
   * be near the previous one, so the CSS transition never spins the long way.
   */
  protected readonly roseTurn = linkedSignal<number, number>({
    source: this.rose,
    computation: (next, previous) => nearestTurn(previous?.value ?? next, next),
  });
  protected readonly needleTurn = linkedSignal<number | null, number>({
    source: this.needle,
    computation: (next, previous) => (next === null ? (previous?.value ?? 0) : nearestTurn(previous?.value ?? next, next)),
  });
  protected readonly onExit = computed(() => this.needle() === null);

  /** Point on a circle round the dial centre, for an angle clockwise from up. */
  protected at(deg: number, r: number): { x: number; y: number } {
    const rad = (deg * Math.PI) / 180;
    return { x: CX + Math.sin(rad) * r, y: CY - Math.cos(rad) * r };
  }

  /** CSS rotation about the dial centre. */
  protected spin(deg: number): string {
    return `rotate(${deg}deg)`;
  }
}
