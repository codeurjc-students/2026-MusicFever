import { Component, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { Album } from '../../../model/album.model';
import { TrackPage } from '../../../model/track.model';
import { AlbumService } from '../../../services/album.services';

@Component({
  imports: [MatIconModule],
  selector: 'app-album-card',
  styleUrl: '../cards.css',
  templateUrl: './album-card.html',
})
export class AlbumCard {
  album = input.required<Album>();
  private router = inject(Router);

  navigateOnSearch = input<boolean>(true);
  tracklist = output<TrackPage>();

  albumPage(){
    if (this.navigateOnSearch()){
      void this.router.navigate(['/album', this.album().id]);
    }
  }
}
