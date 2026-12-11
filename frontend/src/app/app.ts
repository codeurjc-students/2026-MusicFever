import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PlayerStateService } from './services/player-state.services';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly playbackService = inject(PlayerStateService);
}