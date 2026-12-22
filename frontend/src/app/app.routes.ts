import { Routes } from '@angular/router';

import { MainLayout } from './layout/main-layout';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';

import { Home } from './pages/home/home';
import { Player } from './pages/player/player';
import { Rooms } from './pages/rooms/room-lobby/rooms';
import { Stats } from './pages/stats/stats';
import { Search } from './pages/search/search';
import { FaqUI } from './pages/faq/faq';
import { Privacy } from './pages/legal/privacy/privacy';
import { Terms } from './pages/legal/terms/terms';
import { Info } from './pages/info/info';
import { ArtistPage } from './pages/search/artist/artist';
import { AlbumPage } from './pages/search/album/album';
import { Profile } from './pages/profile/profile';
import { PlaylistEditor } from './pages/playlist/playlist';
import { roomGuard } from './guards/room-guard';
import { Overview } from './pages/rooms/room-overview/overview';
import { ErrorPage } from './pages/error/error';
import { authGuard } from './guards/auth-guard';
import { AdminPortal } from './pages/admin-portal/admin-portal';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: Home },
      { path: 'info', component: Info},
      { path: 'search', component: Search },
      { path: 'profile', component: Profile, canActivate: [authGuard] },
      { path: 'admin-portal', component: AdminPortal, canActivate: [authGuard] },
      { path: 'artist/:id', component: ArtistPage },
      { path: 'album/:id', component: AlbumPage },
      { path: 'player', component: Player },
      { path: 'create-playlist', component: PlaylistEditor },
      { path: 'modify/:id', component: PlaylistEditor },
      { path: 'rooms', component: Rooms, canActivate: [roomGuard] },
      { path: 'rooms/:code', component: Overview, data: { hideTopHeader: true, hideFooter: true } },
      { path: 'stats', component: Stats },
      { path: 'faq', component: FaqUI },
      { path: 'privacy', component: Privacy },
      { path: 'terms', component: Terms }
    ]
  },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'error', component: ErrorPage },
  { path: '**', redirectTo: '/error?error=404' }
];