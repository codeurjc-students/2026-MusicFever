import { Component, signal, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule, FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';

import { AuthService } from '../../services/auth.services';
import { EmailInput } from '../components/email-input/email-input';
import { PasswordInput } from '../components/password-input/password-input';
import { UsernameInput } from '../components/username-input/username-input';

@Component({
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    EmailInput,
    PasswordInput,
    UsernameInput,
    ReactiveFormsModule,
  ],
  selector: 'app-login',
  styleUrls: ['../auth.css', './register.css'],
  templateUrl: './register.html',
})
export class Register {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  registerForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9_]+$/)
      ]
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email]
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    confirm_password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  private readonly authService = inject(AuthService);

  loading = signal(false);
  errorMessage = signal('');

  onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    const { username, email, password, confirm_password } = this.registerForm.getRawValue();

    this.authService.register(username, email, password, confirm_password).subscribe({
      next: response => {
        this.loading.set(false);

        this.authService.getCurrentUser().subscribe({
          next: user => {
            this.authService.setCurrentUser(user);

            const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
            void this.router.navigateByUrl(returnUrl || '/');
          },
          error: err => {
            this.errorMessage.set(err.error?.message ?? err.message);
          }
        });
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message ?? err.message);
      }
    });
  }
}