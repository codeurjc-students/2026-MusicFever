import { Routes } from '@angular/router';

import { MainLayout } from './layout/main-layout';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';

import { Home } from './pages/home/home';
import { Player } from './pages/player/player';
import { Rooms } from './pages/rooms/rooms';
import { Stats } from './pages/stats/stats';
import { Search } from './pages/search/search';
import { Faq } from './pages/faq/faq';
import { Privacy } from './pages/legal/privacy/privacy';
import { Terms } from './pages/legal/terms/terms';
import { Info } from './pages/info/info';
import { ArtistPage } from './pages/search/artist/artist';
import { AlbumPage } from './pages/search/album/album';
import { Profile } from './pages/profile/profile';
import { PlaylistEditor } from './pages/playlist/playlist';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: Home },
      { path: 'info', component: Info},
      { path: 'search', component: Search },
      { path: 'profile', component: Profile },
      { path: 'artist/:id', component: ArtistPage },
      { path: 'album/:id', component: AlbumPage },
      { path: 'player', component: Player },
      { path: 'create-playlist', component: PlaylistEditor },
      { path: 'modify/:id', component: PlaylistEditor },
      { path: 'rooms', component: Rooms },
      { path: 'stats', component: Stats },
      { path: 'faq', component: Faq },
      { path: 'privacy', component: Privacy },
      { path: 'terms', component: Terms }
    ]
  },
  { path: 'login', component: Login },
  { path: 'register', component: Register }
];