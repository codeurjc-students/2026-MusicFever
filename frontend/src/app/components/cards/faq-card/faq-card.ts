import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Faq } from '../../../model/faq.model';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  imports: [ MatIconModule, MatTooltipModule ],
  selector: 'app-faq-card',
  styleUrls: ['../cards.css', './faq-card.css'],
  templateUrl: './faq-card.html',
})
export class FaqCard {
  faq = input.required<Faq | null>();
  mode = input.required<boolean>();

  saveFaq = output<{
    question: string;
    answer: string;
    visible: boolean;
  }>();

  question = linkedSignal(() => this.faq()?.question ?? '');
  answer = linkedSignal(() => this.faq()?.answer ?? '');
  visible = linkedSignal(() => this.faq()?.visible ?? true);

  hasChanges = computed(() => {
    const faq = this.faq();

    return faq !== null && (
      this.question() !== faq.question ||
      this.answer() !== faq.answer ||
      this.visible() !== faq.visible
    );
  });

  canSave = computed(() =>
    this.question().trim().length > 0 &&
    this.answer().trim().length > 0 &&
    (this.faq() === null || this.hasChanges())
  );

  toggleVisibility(): void {
    this.visible.update(value => !value);
  }

  save(): void {
    if (!this.mode() || !this.canSave()) return;

    this.saveFaq.emit({
      question: this.question(),
      answer: this.answer(),
      visible: this.visible()
    });
  }

  removeFaq = output<number>();

  deleteFaq(): void {
      const faq = this.faq();

      if (this.mode() && faq !== null) {
          this.removeFaq.emit(faq.id);
      }
  }
}