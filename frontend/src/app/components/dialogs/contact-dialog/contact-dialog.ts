import { Component, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { finalize } from 'rxjs';
import { ContactService } from '../../../services/contact.services';
import { MatSnackBar } from '@angular/material/snack-bar';

export interface ContactUser {
  username: string;
  email: string;
}

@Component({
  selector: 'app-contact-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule
  ],
  templateUrl: './contact-dialog.html',
  styleUrls: ['../dialogs.css', './contact-dialog.css'],
})
export class ContactDialog {
  private readonly contactService = inject(ContactService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<ContactDialog>);
  private readonly snackBar = inject(MatSnackBar);

  readonly user: ContactUser | null = inject(MAT_DIALOG_DATA);

  readonly sending = signal(false);
  readonly error = signal(false);

  readonly categories = [
    { value: 'ACCOUNT_ISSUES', label: 'Account Issues' },
    { value: 'CONNECTION', label: 'Connection' },
    { value: 'PLAYBACK_ISSUES', label: 'Playback Issues' },
    { value: 'ROOM_ISSUES', label: 'Room Issues' },
    { value: 'PLAYLIST_ISSUES', label: 'Playlist Issues' },
    { value: 'BUG_REPORT', label: 'Bug Report' },
    { value: 'REPORT_A_USER', label: 'Report a User' },
    { value: 'FEATURE_REQUEST', label: 'Feature Request' },
    { value: 'PRIVACY_n_SECURITY', label: 'Privacy and Security' },
    { value: 'GENERAL_INQUIRY', label: 'General Inquiry' }
  ];

  readonly form = new FormGroup({
    email: new FormControl(
      {
        value: this.user?.email ?? '',
        disabled: this.user !== null
      },
      {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.email
        ]
      }
    ),

    category: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),

    message: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(50),
        Validators.pattern(/^(?=.*[\p{L}\p{N}])[\p{L}\p{M}\p{N} \n\r.,¿?]+$/u)
      ]
    })
  });

  sendMessage(): void {
    if (this.sending()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();

    this.sending.set(true);
    this.error.set(false);

    this.contactService.sendMessage({
      username: this.user?.username ?? 'ANONYMOUS',
      email: this.user?.email ?? values.email.trim(),
      category: values.category,
      message: values.message.trim()
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.sending.set(false))
      )
      .subscribe({
        next: () => {
        this.snackBar.open('Message sent successfully!', 'OK', {
            duration: 3000
        });

        this.dialogRef.close(true);
      },
      error: () => this.error.set(true)
    });
  }
}