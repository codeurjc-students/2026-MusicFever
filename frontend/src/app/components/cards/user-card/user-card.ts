import { Component, input, output } from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AdminUserDisplay } from '../../../model/user.model';

@Component({
  imports: [ MatIconModule, MatTooltipModule ],
  selector: 'app-user-card',
  templateUrl: './user-card.html',
  styleUrls: ['../cards.css', './user-card.css'],
})
export class UserCard {
  readonly user = input.required<AdminUserDisplay>();
  readonly updating = input<boolean>(false);

  readonly roleChanged = output<AdminUserDisplay>();

  emitRoleChange(): void {
    if (this.user().role === 'ADMIN' || this.updating()) return;

    this.roleChanged.emit(this.user());
  }
}