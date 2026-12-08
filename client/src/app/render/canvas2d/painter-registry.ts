import { ThemeDefinition } from '../../theme/theme';
import { CatacombsPainter } from './catacombs.painter';
import { TilePainter } from './tile-painter';

/**
 * The 2D painter for a theme. Pattern: Factory. A new theme adds one case.
 *
 * @param theme the theme to paint
 * @returns its painter
 * @throws Error if the theme has no 2D painter yet
 */
export function painterFor(theme: ThemeDefinition): TilePainter {
  switch (theme.id) {
    case 'catacombs':
      return new CatacombsPainter(theme.palette);
    default:
      throw new Error(`No 2D painter for theme ${theme.id} yet`);
  }
}
