import { Component, input, output, inject, DestroyRef } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';

import { InboxMessage } from '../../../model/inbox.model';
import { InboxDialog } from '../../dialogs/inbox-dialog/inbox-dialog';

@Component({
  imports: [MatIconModule, MatTooltipModule, TitleCasePipe],
  selector: 'app-inbox-card',
  templateUrl: './inbox-card.html',
  styleUrls: ['../cards.css', './inbox-card.css'],
})
export class InboxCard {
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly message = input.required<InboxMessage>();
  readonly messageUpdated = output<void>();

  openMessage(): void {
    this.dialog.open<InboxDialog, InboxMessage, boolean>(
      InboxDialog,
      {
        width: '600px',
        maxWidth: '95vw',
        disableClose: true,
        data: this.message()
      }
    ).afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(updated => {
        if (updated) {
          this.messageUpdated.emit();
        }
      });
  }
}