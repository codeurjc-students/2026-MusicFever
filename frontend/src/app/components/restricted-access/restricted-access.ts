import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  imports: [MatIconModule, MatButtonModule],
  selector: 'app-restricted-access',
  styleUrl: './restricted-access.css',
  templateUrl: './restricted-access.html',
})
export class RestrictedAccess {
  private readonly router = inject(Router);

  login(): void {
    void this.router.navigate(['/login'], {
      queryParams: { returnUrl: this.router.url }
    });
  }

  register(): void {
    void this.router.navigate(['/register'], {
      queryParams: { returnUrl: this.router.url }
    });
  }
}