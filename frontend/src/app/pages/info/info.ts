import { Component, inject } from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {MatButtonModule} from '@angular/material/button';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { ContactDialog, ContactUser } from '../../components/dialogs/contact-dialog/contact-dialog';
import { AuthService } from '../../services/auth.services';

@Component({
  imports: [MatIconModule, MatButtonModule],
  selector: 'app-info',
  styleUrl: './info.css',
  templateUrl: './info.html',
})
export class Info {
  private router = inject(Router);

  createRoom(): void {
    void this.router.navigate(['/rooms']);
  }

  joinRoom(): void {
    void this.router.navigate(['/rooms']);
  }

  readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  contactUs(user: ContactUser | null): void {
      this.dialog.open(ContactDialog, {
      width: '500px',
      maxWidth: '95vw',
      disableClose: true,
      data: user
      });
  }
}
