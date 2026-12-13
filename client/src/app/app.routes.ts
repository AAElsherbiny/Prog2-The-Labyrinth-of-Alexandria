import { Routes } from '@angular/router';
import { ChooseMazeComponent } from './choose-maze/choose-maze.component';
import { GamePageComponent } from './game-page/game-page.component';
import { HomeComponent } from './home/home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'play', component: ChooseMazeComponent },
  { path: 'game/:id', component: GamePageComponent },
];