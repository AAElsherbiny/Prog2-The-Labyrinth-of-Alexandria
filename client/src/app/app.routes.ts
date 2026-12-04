import { Routes } from '@angular/router';
import { StartScreenComponent } from './start-screen/start-screen.component';
import { GamePageComponent } from './game-page/game-page.component';

export const routes: Routes = [
  { path: '', component: StartScreenComponent },
  { path: 'game/:id', component: GamePageComponent },
];