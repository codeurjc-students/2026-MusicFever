import { Component, inject } from '@angular/core';
import { Router, NavigationEnd, isActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { MatTooltipModule } from '@angular/material/tooltip';
import {MatSlideToggle} from '@angular/material/slide-toggle';
import { BreakpointObserver } from '@angular/cdk/layout';

import { MenuItem } from '../../components/menu-item/menu-item';
import { AuthService } from '../../services/auth.services';
import { SearchService } from '../../services/search.services';
import { MatDialog } from '@angular/material/dialog';
import { ContactDialog, ContactUser } from '../../components/dialogs/contact-dialog/contact-dialog';

@Component({
  selector: 'app-side-header',
  standalone: true,
  imports: [MenuItem, MatSlideToggle, MatTooltipModule],
  templateUrl: './side-header.html',
  styleUrl: './side-header.css'
})
export class SideHeader {
  private router = inject(Router);
  authService = inject(AuthService);
  searchService = inject(SearchService);
  readonly encodeURIComponent = encodeURIComponent;
  readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 1024px)')
      .pipe(map(result => result.matches)),
    { initialValue: false }
  );

  isSearchPage = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      startWith(null),
      map(() => {
        const url = this.router.url.split('?')[0].split('#')[0];

        return url === '/search' ||
              url.startsWith('/artist/') ||
              url.startsWith('/album/');
      })
    ),
    { initialValue: false }
  );

  login() {
    void this.router.navigate(['/login']);
  }

  register() {
    void this.router.navigate(['/register']);
  }

  howItWorks() {
    void this.router.navigate(['/info']);
  }

  private readonly dialog = inject(MatDialog);
  contactUs(user: ContactUser | null): void {
    this.dialog.open(ContactDialog, {
      width: '500px',
      maxWidth: '95vw',
      disableClose: true,
      data: user
    });
  }

  readonly isProfileActive = isActive('/profile', this.router);
  
  profile() {
    void this.router.navigate(['/profile']);
  }

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe({
      next: user => {
        this.authService.setCurrentUser(user);
      },
      error: () => {
        this.authService.setCurrentUser(null);
      }
    });
  }
}