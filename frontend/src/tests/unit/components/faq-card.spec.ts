
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { FaqCard } from '../../../app/components/cards/faq-card/faq-card';
import { Faq } from '../../../app/model/faq.model';

describe('FaqCard', () => {
  let fixture: ComponentFixture<FaqCard>;
  let component: FaqCard;

  const faq: Faq = {
    id: 1,
    question: 'What is Music Fever?',
    answer: 'Music Fever is a collaborative music application.',
    visible: true
  };

  const createComponent = (
    item: Faq | null = faq,
    mode: boolean = true
  ) => {
    fixture = TestBed.createComponent(FaqCard);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('faq', item);
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
  };

  const setQuestion = (value: string) => {
    const element = fixture.nativeElement.querySelector(
      'input.question'
    ) as HTMLInputElement;

    element.value = value;
    element.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  const setAnswer = (value: string) => {
    const element = fixture.nativeElement.querySelector(
      'textarea.answer'
    ) as HTMLTextAreaElement;

    element.value = value;
    element.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [FaqCard]
    }).compileComponents();
  });

  // Display mode

  it('should display the FAQ information in read-only mode', () => {
    createComponent(faq, false);

    const element = fixture.nativeElement;

    expect(element.querySelector('p.question').textContent)
      .toContain('What is Music Fever?');

    expect(element.querySelector('p.answer').textContent)
      .toContain('Music Fever is a collaborative music application.');

    expect(element.querySelector('input.question'))
      .toBeNull();

    expect(element.querySelector('textarea.answer'))
      .toBeNull();
  });

  it('should hide editing controls in read-only mode', () => {
    createComponent(faq, false);

    const element = fixture.nativeElement;

    expect(element.querySelector('.visibility-toggle'))
      .toBeNull();

    expect(element.querySelector('.purple-btn'))
      .toBeNull();

    expect(element.querySelector('.delete-faq-button'))
      .toBeNull();
  });

  it('should display no FAQ information when the FAQ is null in read-only mode', () => {
    createComponent(null, false);

    const element = fixture.nativeElement;

    expect(element.querySelector('.question'))
      .toBeNull();

    expect(element.querySelector('.answer'))
      .toBeNull();

    expect(element.querySelector('.actions'))
      .toBeNull();
  });

  // Edit mode

  it('should display the FAQ information in edit mode', () => {
    createComponent(faq, true);

    const element = fixture.nativeElement;

    expect(element.querySelector('input.question').value)
      .toBe('What is Music Fever?');

    expect(element.querySelector('textarea.answer').value)
      .toBe('Music Fever is a collaborative music application.');

    expect(element.querySelector('.purple-btn').textContent)
      .toContain('Save Changes');

    expect(element.querySelector('.delete-faq-button'))
      .not.toBeNull();
  });

  it('should display empty fields when creating a new FAQ', () => {
    createComponent(null, true);

    const element = fixture.nativeElement;

    expect(element.querySelector('input.question').value)
      .toBe('');

    expect(element.querySelector('textarea.answer').value)
      .toBe('');

    expect(element.querySelector('.purple-btn').textContent)
      .toContain('Save');

    expect(element.querySelector('.delete-faq-button'))
      .toBeNull();

    expect(component.visible())
      .toBe(true);
  });

  it('should configure the input attributes correctly', () => {
    createComponent(null, true);

    const questionInput = fixture.nativeElement.querySelector(
      'input.question'
    ) as HTMLInputElement;

    const answerInput = fixture.nativeElement.querySelector(
      'textarea.answer'
    ) as HTMLTextAreaElement;

    expect(questionInput.getAttribute('placeholder'))
      .toBe('Question');

    expect(questionInput.getAttribute('maxlength'))
      .toBe('150');

    expect(questionInput.required)
      .toBe(true);

    expect(answerInput.getAttribute('placeholder'))
      .toBe('Answer');

    expect(answerInput.getAttribute('maxlength'))
      .toBe('250');

    expect(answerInput.required)
      .toBe(true);
  });

  it('should update the question when typing', () => {
    createComponent(null, true);

    setQuestion('New FAQ question');

    expect(component.question())
      .toBe('New FAQ question');
  });

  it('should update the answer when typing', () => {
    createComponent(null, true);

    setAnswer('New FAQ answer');

    expect(component.answer())
      .toBe('New FAQ answer');
  });

  // Validation

  it('should disable Save when both fields are empty', () => {
    createComponent(null, true);

    expect(component.canSave())
      .toBe(false);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(true);
  });

  it('should disable Save when the question is empty', () => {
    createComponent(null, true);

    setAnswer('Test answer');

    expect(component.canSave())
      .toBe(false);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(true);
  });

  it('should disable Save when the answer is empty', () => {
    createComponent(null, true);

    setQuestion('Test question');

    expect(component.canSave())
      .toBe(false);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(true);
  });

  it('should reject whitespace-only fields', () => {
    createComponent(null, true);

    setQuestion('   ');
    setAnswer('   ');

    expect(component.canSave())
      .toBe(false);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(true);
  });

  it('should enable Save when creating a valid FAQ', () => {
    createComponent(null, true);

    setQuestion('Test question');
    setAnswer('Test answer');

    expect(component.canSave())
      .toBe(true);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(false);
  });

  it('should disable Save Changes when the FAQ has not changed', () => {
    createComponent(faq, true);

    expect(component.hasChanges())
      .toBe(false);

    expect(component.canSave())
      .toBe(false);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(true);
  });

  it('should detect changes to the question', () => {
    createComponent(faq, true);

    setQuestion('Updated question');

    expect(component.hasChanges())
      .toBe(true);

    expect(component.canSave())
      .toBe(true);

    expect(fixture.nativeElement.querySelector('.purple-btn').disabled)
      .toBe(false);
  });

  it('should detect changes to the answer', () => {
    createComponent(faq, true);

    setAnswer('Updated answer');

    expect(component.hasChanges())
      .toBe(true);

    expect(component.canSave())
      .toBe(true);
  });

  it('should detect changes to the visibility', () => {
    createComponent(faq, true);

    component.toggleVisibility();
    fixture.detectChanges();

    expect(component.visible())
      .toBe(false);

    expect(component.hasChanges())
      .toBe(true);

    expect(component.canSave())
      .toBe(true);
  });

  it('should disable Save Changes when the original values are restored', () => {
    createComponent(faq, true);

    setQuestion('Updated question');

    expect(component.hasChanges())
      .toBe(true);

    setQuestion(faq.question);

    expect(component.hasChanges())
      .toBe(false);

    expect(component.canSave())
      .toBe(false);
  });

  // Visibility

  it('should display the visible state correctly', () => {
    createComponent(faq, true);

    const button = fixture.nativeElement.querySelector(
      '.visibility-toggle'
    );

    expect(button.classList.contains('open'))
      .toBe(true);

    expect(button.getAttribute('aria-label'))
      .toBe('Hide FAQ');

    expect(button.textContent)
      .toContain('visibility');
  });

  it('should display the hidden state correctly', () => {
    createComponent({
      ...faq,
      visible: false
    }, true);

    const button = fixture.nativeElement.querySelector(
      '.visibility-toggle'
    );

    expect(component.visible())
      .toBe(false);

    expect(button.classList.contains('closed'))
      .toBe(true);

    expect(button.getAttribute('aria-label'))
      .toBe('Show FAQ');

    expect(button.textContent)
      .toContain('visibility_off');
  });

  it('should toggle visibility when clicked', () => {
    createComponent(faq, true);

    const button = fixture.nativeElement.querySelector(
      '.visibility-toggle'
    );

    button.click();
    fixture.detectChanges();

    expect(component.visible())
      .toBe(false);

    expect(button.classList.contains('closed'))
      .toBe(true);

    expect(button.getAttribute('aria-label'))
      .toBe('Show FAQ');

    button.click();
    fixture.detectChanges();

    expect(component.visible())
      .toBe(true);

    expect(button.classList.contains('open'))
      .toBe(true);

    expect(button.getAttribute('aria-label'))
      .toBe('Hide FAQ');
  });

  // Save FAQ

  it('should emit the new FAQ when Save is clicked', () => {
    createComponent(null, true);

    const saveFaqMock = vi.fn();
    component.saveFaq.subscribe(saveFaqMock);

    setQuestion('New question');
    setAnswer('New answer');

    fixture.nativeElement.querySelector('.purple-btn').click();

    expect(saveFaqMock)
      .toHaveBeenCalledWith({
        question: 'New question',
        answer: 'New answer',
        visible: true
      });

    expect(saveFaqMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should emit the updated FAQ when Save Changes is clicked', () => {
    createComponent(faq, true);

    const saveFaqMock = vi.fn();
    component.saveFaq.subscribe(saveFaqMock);

    setQuestion('Updated question');
    setAnswer('Updated answer');

    fixture.nativeElement.querySelector('.purple-btn').click();

    expect(saveFaqMock)
      .toHaveBeenCalledWith({
        question: 'Updated question',
        answer: 'Updated answer',
        visible: true
      });

    expect(saveFaqMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should emit the updated visibility when saving', () => {
    createComponent(faq, true);

    const saveFaqMock = vi.fn();
    component.saveFaq.subscribe(saveFaqMock);

    fixture.nativeElement.querySelector('.visibility-toggle').click();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.purple-btn').click();

    expect(saveFaqMock)
      .toHaveBeenCalledWith({
        question: faq.question,
        answer: faq.answer,
        visible: false
      });
  });

  it('should not emit Save when the FAQ is invalid', () => {
    createComponent(null, true);

    const saveFaqMock = vi.fn();
    component.saveFaq.subscribe(saveFaqMock);

    component.save();

    expect(saveFaqMock)
      .not.toHaveBeenCalled();
  });

  it('should not emit Save in read-only mode', () => {
    createComponent(faq, false);

    const saveFaqMock = vi.fn();
    component.saveFaq.subscribe(saveFaqMock);

    component.question.set('Modified question');
    component.save();

    expect(saveFaqMock)
      .not.toHaveBeenCalled();
  });

  it('should not emit Save when the existing FAQ has no changes', () => {
    createComponent(faq, true);

    const saveFaqMock = vi.fn();
    component.saveFaq.subscribe(saveFaqMock);

    component.save();

    expect(saveFaqMock)
      .not.toHaveBeenCalled();
  });

  // Delete FAQ

  it('should display the delete button for an existing FAQ', () => {
    createComponent(faq, true);

    const button = fixture.nativeElement.querySelector(
      '.delete-faq-button'
    );

    expect(button)
      .not.toBeNull();

    expect(button.getAttribute('aria-label'))
      .toBe('Delete FAQ');

    expect(button.textContent)
      .toContain('delete_outline');
  });

  it('should emit the FAQ ID when Delete is clicked', () => {
    createComponent(faq, true);

    const removeFaqMock = vi.fn();
    component.removeFaq.subscribe(removeFaqMock);

    fixture.nativeElement.querySelector('.delete-faq-button').click();

    expect(removeFaqMock)
      .toHaveBeenCalledWith(1);

    expect(removeFaqMock)
      .toHaveBeenCalledTimes(1);
  });

  it('should not emit Delete when the FAQ is null', () => {
    createComponent(null, true);

    const removeFaqMock = vi.fn();
    component.removeFaq.subscribe(removeFaqMock);

    component.deleteFaq();

    expect(removeFaqMock)
      .not.toHaveBeenCalled();
  });

  it('should not emit Delete in read-only mode', () => {
    createComponent(faq, false);

    const removeFaqMock = vi.fn();
    component.removeFaq.subscribe(removeFaqMock);

    component.deleteFaq();

    expect(removeFaqMock)
      .not.toHaveBeenCalled();
  });

  // Input updates

  it('should update the fields when the FAQ input changes', () => {
    createComponent(faq, true);

    const updatedFaq: Faq = {
      id: 2,
      question: 'Second question',
      answer: 'Second answer',
      visible: false
    };

    fixture.componentRef.setInput('faq', updatedFaq);
    fixture.detectChanges();

    expect(component.question())
      .toBe('Second question');

    expect(component.answer())
      .toBe('Second answer');

    expect(component.visible())
      .toBe(false);

    expect(component.hasChanges())
      .toBe(false);

    const element = fixture.nativeElement;

    expect(element.querySelector('input.question').value)
      .toBe('Second question');

    expect(element.querySelector('textarea.answer').value)
      .toBe('Second answer');
  });

  it('should reset the fields when switching to a new FAQ', () => {
    createComponent(faq, true);

    setQuestion('Modified question');
    setAnswer('Modified answer');

    fixture.componentRef.setInput('faq', null);
    fixture.detectChanges();

    expect(component.question())
      .toBe('');

    expect(component.answer())
      .toBe('');

    expect(component.visible())
      .toBe(true);

    expect(component.hasChanges())
      .toBe(false);

    expect(fixture.nativeElement.querySelector('.purple-btn').textContent)
      .toContain('Save');

    expect(fixture.nativeElement.querySelector('.delete-faq-button'))
      .toBeNull();
  });
});