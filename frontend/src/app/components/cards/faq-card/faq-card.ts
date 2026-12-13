import { Component, input } from '@angular/core';
import { Faq } from '../../../model/faq.model'

@Component({
  imports: [],
  selector: 'app-faq-card',
  styleUrl: '../cards.css',
  templateUrl: './faq-card.html',
})
export class FaqCard {
  faq = input.required<Faq>();
}
