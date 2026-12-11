import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, input, output, viewChild } from '@angular/core';
import { achievement } from './achievements';
import { AchievementIconComponent } from './achievement-icon.component';
import { TEAM_NAMES, glyphsFor } from './hieroglyphs';
import { ACHIEVEMENT_OF, OpenCard } from './secret.service';

/** The words on each card. Every card uses the same type sizes (eyebrow, title, body, flavour). */
const TEXT = {
  shelf: {
    eyebrow: 'The Lost Library', title: 'You found an old book',
    body: 'DSA 1: Data Structures and Algorithms, course notes.',
    flavour: "Some lessons never leave you. Some lecturers don't either.",
  },
  plinth: {
    eyebrow: 'The Forgotten Catacombs', title: 'A cartouche of names',
    body: 'Carved on the plinth for the builders of this labyrinth:',
    flavour: 'May their names live for ever.',
  },
  coins: {
    eyebrow: 'The Sunken Alexandria', title: 'The stack spills over',
    body: 'You pushed one coin too many.',
    flavour: 'Every stack has a limit. This one just found it.',
  },
  singleton: {
    eyebrow: 'The Lighthouse of Pharos', title: 'There can be only one',
    body: 'One tower, one fire, one instance.',
    flavour: 'Pharos was a Singleton long before the pattern had a name.',
  },
} as const;

/**
 * The card that opens when a story secret is found (EG1 to EG4): a picture,
 * what was found, a line of flavour, and the achievement it unlocks. Laid over
 * the maze like the end panel; "Keep exploring" closes it.
 */
@Component({
  selector: 'app-secret-card',
  imports: [AchievementIconComponent],
  templateUrl: './secret-card.component.html',
  styleUrl: './secret-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecretCardComponent {
  /** Which card, and whether its achievement is new. */
  readonly card = input.required<OpenCard>();
  /** "Keep exploring" was clicked. */
  readonly close = output<void>();

  protected readonly text = computed(() => TEXT[this.card().kind]);
  protected readonly achievement = computed(() => achievement(ACHIEVEMENT_OF[this.card().kind]));
  protected readonly names = TEAM_NAMES.map((name) => ({ name, glyphs: glyphsFor(name) }));
  protected readonly initials = TEAM_NAMES.map((name) => glyphsFor(name[0])[0]);
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  constructor() {
    afterNextRender(() => this.button().nativeElement.focus());
  }
}
