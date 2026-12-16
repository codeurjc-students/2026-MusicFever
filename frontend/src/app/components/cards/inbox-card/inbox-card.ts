import { Component, input } from '@angular/core';
import { InboxMessage } from '../../../model/inbox.model';

@Component({
  imports: [],
  selector: 'app-inbox-card',
  styleUrl: './inbox-card.css',
  templateUrl: './inbox-card.html',
})
export class InboxCard {
  readonly message = input.required<InboxMessage>();
}
