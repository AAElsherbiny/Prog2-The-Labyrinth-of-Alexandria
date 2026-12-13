import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap, tap, throwError } from 'rxjs';
import { GAME_PORT } from '../game-port';
import { ViewSettingsService } from '../theme/view-settings.service';
import { StoryService } from './story.service';

/**
 * Starts the current story chapter's game: switches to the chapter's theme,
 * asks for the maze list, starts an ordinary game with the chapter's level
 * (ST2) and ties it to the story. The pages then open the game page.
 */
@Injectable({ providedIn: 'root' })
export class StoryLauncher {
  private readonly port = inject(GAME_PORT);
  private readonly story = inject(StoryService);
  private readonly view = inject(ViewSettingsService);

  /**
   * Starts the current chapter.
   *
   * @return emits the new game's id once; errors if there is no story or the
   *   server refused (its message is already in the error banner, K3)
   */
  launch(): Observable<string> {
    const chapter = this.story.chapter();
    if (!chapter) {
      return throwError(() => new Error('No story in progress'));
    }
    this.view.setTheme(chapter.theme);
    return this.port.mazes().pipe(
      map((mazes) => this.story.request(mazes)),
      switchMap((request) => this.port.start(request)),
      tap((id) => this.story.attach(id)),
    );
  }
}
