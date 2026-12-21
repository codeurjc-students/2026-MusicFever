import { Component, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';

import { Artist } from '../../../model/artist.model';
import { AlbumPage } from '../../../model/album.model';
import { ArtistService } from '../../../services/artist.services';

@Component({
  imports: [],
  selector: 'app-artist-card',
  styleUrl: '../cards.css',
  templateUrl: './artist-card.html',
})
export class ArtistCard {
  artist = input.required<Artist>();
  private router = inject(Router);

  navigateOnSearch = input<boolean>(true);
  albums = output<AlbumPage>();

  pageSize = input<number>(10);

  artistPage(){
    if(this.navigateOnSearch()){
      void this.router.navigate(['/artist', this.artist().id]);
    }
  }
}
