import { Component, inject, signal, DestroyRef } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';

import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule
} from '@angular/material/dialog';

import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AdminService } from '../../../services/admin.services';
import { InboxMessage } from '../../../model/inbox.model';


@Component({
  imports: [
    MatDialogModule,
    MatIconModule,
    MatButtonModule,
    TitleCasePipe
  ],
  selector: 'app-inbox-dialog',
  templateUrl: './inbox-dialog.html',
  styleUrls: ['../dialogs.css', './inbox-dialog.css'],
})
export class InboxDialog {
  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<InboxDialog, boolean>);

  readonly message: InboxMessage = inject(MAT_DIALOG_DATA);

  readonly updating = signal(false);
  readonly error = signal(false);

  markAsRead(): void {
    if (this.updating() || this.message.read) return;

    this.updateMessage(
      this.adminService.markAsRead(this.message.id)
    );
  }

  markAsResolved(): void {
    if (this.updating() || this.message.status === 'RESOLVED') return;

    this.updateMessage(
      this.adminService.markAsResolved(this.message.id)
    );
  }

  private updateMessage(request: Observable<void>): void {
    this.updating.set(true);
    this.error.set(false);

    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.updating.set(false))
    ).subscribe({
      next: () => this.dialogRef.close(true),
      error: () => this.error.set(true)
    });
  }
}