import { ThemeDefinition } from '../../theme/theme';
import { ThemeKit3D } from './kit';
import { CatacombsKit } from './kits/catacombs.kit';
import { LibraryKit } from './kits/library.kit';
import { LighthouseKit } from './kits/lighthouse.kit';
import { SunkenKit } from './kits/sunken.kit';

/**
 * The 3D kit for a theme (TH20). Pattern: Factory. A new theme adds one case.
 *
 * @param theme the theme to build
 * @returns its kit, owning its textures and materials until dispose()
 * @throws Error if the theme has no 3D kit yet
 */
export function kitFor(theme: ThemeDefinition): ThemeKit3D {
  switch (theme.id) {
    case 'catacombs':
      return new CatacombsKit(theme.palette);
    case 'library':
      return new LibraryKit(theme.palette);
    case 'sunken':
      return new SunkenKit(theme.palette);
    case 'lighthouse':
      return new LighthouseKit(theme.palette);
    default:
      throw new Error(`No 3D kit for theme ${theme.id} yet`);
  }
}
