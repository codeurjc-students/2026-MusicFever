import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog } from '@angular/material/dialog';

import { MiniPlayer } from '../../components/mini-player/mini-player';
import { SearchBar } from '../../components/search-bar/search-bar';
import { ContactDialog } from '../../components/dialogs/contact-dialog/contact-dialog';
import { AuthService } from '../../services/auth.services';

@Component({
    imports: [
        MiniPlayer,
        SearchBar,
        MatIconModule,
        MatMenuModule
    ],
    selector: 'app-top-header',
    styleUrl: './top-header.css',
    templateUrl: './top-header.html'
})
export class TopHeader {

    readonly authService = inject(AuthService);

    private readonly router = inject(Router);
    private readonly dialog = inject(MatDialog);

    profile(): void {
        void this.router.navigate(['/profile']);
    }

    login(): void {
        void this.router.navigate(['/login']);
    }

    register(): void {
        void this.router.navigate(['/register']);
    }

    howItWorks(): void {
        void this.router.navigate(['/info']);
    }

    contactUs(): void {
        this.dialog.open(ContactDialog, {
            width: '500px',
            maxWidth: '95vw',
            disableClose: true,
            data: this.authService.currentUser()
        });
    }
}