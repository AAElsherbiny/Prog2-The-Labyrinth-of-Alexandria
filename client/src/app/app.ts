import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ErrorPopupComponent } from './error-popup/error-popup.component';

@Component({
  imports: [RouterOutlet, ErrorPopupComponent],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}
