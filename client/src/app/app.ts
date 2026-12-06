import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ErrorPopupComponent } from './error-popup/error-popup.component';

@Component({
  imports: [RouterOutlet, ErrorPopupComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('client');
}
