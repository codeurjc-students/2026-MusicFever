
import { Component, input, output, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { MatDialog } from '@angular/material/dialog';

import { FaqUI } from '../../../app/pages/faq/faq';
import { FaqCard } from '../../../app/components/cards/faq-card/faq-card';
import { ContactDialog } from '../../../app/components/dialogs/contact-dialog/contact-dialog';
import { Faq } from '../../../app/model/faq.model';
import { FaqService } from '../../../app/services/faq.services';
import { AuthService } from '../../../app/services/auth.services';

// Child component stub
@Component({
  selector: 'app-faq-card',
  standalone: true,
  template: `
    <div class="faq-content">
      @if (faq(); as item) {
        <p class="question">{{ item.question }}</p>
        <p class="answer">{{ item.answer }}</p>
      } @else {
        <p class="new-faq">New FAQ</p>
      }
    </div>

    <button class="save-test" (click)="saveFaq.emit(testDto)">
      Save FAQ
    </button>

    <button class="delete-test" (click)="removeFaq.emit(faq()?.id ?? 0)">
      Delete FAQ
    </button>
  `
})
class FaqCardStub {
  faq = input.required<Faq | null>();
  mode = input.required<boolean>();

  saveFaq = output<Omit<Faq, 'id'>>();
  removeFaq = output<number>();

  testDto: Omit<Faq, 'id'> = {
    question: 'New question',
    answer: 'New answer',
    visible: true
  };
}

describe('FaqPage', () => {
  let fixture: ComponentFixture<FaqUI>;
  let component: FaqUI;

  const dialogMock = {
    open: vi.fn()
  };

  // Test FAQs
  const faq: Faq = {
    id: 1,
    question: 'What is Music Fever?',
    answer: 'Music Fever is a collaborative music application.',
    visible: true
  };

  const secondFaq: Faq = {
    id: 2,
    question: 'How does Music Fever work?',
    answer: 'Users can create collaborative music rooms.',
    visible: true
  };

  // AuthServiceMock
  const authServiceMock = {
    currentUser: signal<{ username: string; isAdmin: boolean } | null>({
      username: 'Test admin',
      isAdmin: true
    })
  };

  // FaqServiceMock
  const faqServiceMock = {
    getFaqPage: vi.fn(),
    addFaq: vi.fn(),
    modifyFaq: vi.fn(),
    deleteFaq: vi.fn()
  };

  const getCards = () =>
    fixture.debugElement.queryAll(By.directive(FaqCardStub));

  const getPaginator = () =>
    fixture.nativeElement.querySelector('mat-paginator');

  beforeEach(async () => {
    vi.clearAllMocks();

    authServiceMock.currentUser.set({
      username: 'Test admin',
      isAdmin: true
    });

    faqServiceMock.getFaqPage.mockReturnValue(of({
      content: [faq, secondFaq],
      totalElements: 2,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    faqServiceMock.addFaq.mockReturnValue(of({ ...faq }));
    faqServiceMock.modifyFaq.mockReturnValue(of({ ...faq }));
    faqServiceMock.deleteFaq.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [FaqUI],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: FaqService,
          useValue: faqServiceMock
        },
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: MatDialog,
          useValue: dialogMock
        }
      ]
    })
    .overrideComponent(FaqUI, {
      remove: {
        imports: [FaqCard]
      },
      add: {
        imports: [FaqCardStub]
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(FaqUI);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Initialization

  it('should initialize the FAQ page', () => {
    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledWith(0, 10);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(1);

    expect(component.faqs())
      .toEqual([faq, secondFaq]);

    expect(component.totalElements())
      .toBe(2);

    expect(component.pageIndex())
      .toBe(0);

    expect(component.pageSize())
      .toBe(10);

    expect(component.showNewFaq())
      .toBe(false);
  });

  it('should display the FAQ page information', () => {
    const element = fixture.nativeElement;

    expect(element.querySelector('.faq-header h3').textContent).toContain('Frequently Asked Questions');
    expect(element.querySelector('.invisible-container').textContent).toContain('Everything you need to know about Music Fever');
    expect(element.querySelector('.contact-help').textContent).toContain('Still have questions?');
    expect(element.querySelector('.contact-help a').textContent).toContain('Contact us');
  });

  // FAQ display

  it('should display the FAQs', () => {
    const element = fixture.nativeElement;

    const cards = element.querySelectorAll('app-faq-card');

    expect(cards.length)
      .toBe(2);

    expect(cards[0].textContent)
      .toContain('What is Music Fever?');

    expect(cards[0].textContent)
      .toContain('Music Fever is a collaborative music application.');

    expect(cards[1].textContent)
      .toContain('How does Music Fever work?');

    expect(cards[1].textContent)
      .toContain('Users can create collaborative music rooms.');
  });

  it('should pass the correct FAQ to each card', () => {
    const cards = getCards();

    expect(cards.length)
      .toBe(2);

    expect(cards[0].componentInstance.faq())
      .toEqual(faq);

    expect(cards[1].componentInstance.faq())
      .toEqual(secondFaq);
  });

  it('should display no FAQ cards when the list is empty', () => {
    component.faqs.set([]);
    fixture.detectChanges();

    expect(getCards().length)
      .toBe(0);

    expect(fixture.nativeElement.querySelector('.faq-header'))
      .not.toBeNull();

    expect(getPaginator())
      .not.toBeNull();
  });

  it('should update the displayed FAQs when the list changes', () => {
    component.faqs.set([faq]);
    fixture.detectChanges();

    expect(getCards().length)
      .toBe(1);

    component.faqs.set([faq, secondFaq]);
    fixture.detectChanges();

    expect(getCards().length)
      .toBe(2);
  });

  // Authentication

  it('should display the add FAQ button for administrators', () => {
    const button = fixture.nativeElement.querySelector(
      '.add-faq-button'
    );

    expect(button)
      .not.toBeNull();

    expect(button.textContent)
      .toContain('add');

    expect(button.disabled)
      .toBe(false);
  });

  it('should enable editing for administrators', () => {
    const cards = getCards();

    expect(cards.length)
      .toBe(2);

    expect(cards[0].componentInstance.mode())
      .toBe(true);

    expect(cards[1].componentInstance.mode())
      .toBe(true);
  });

  it('should hide the add FAQ button for regular users', () => {
    authServiceMock.currentUser.set({
      username: 'Test user',
      isAdmin: false
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.add-faq-button'))
      .toBeNull();

    expect(getCards().length)
      .toBe(2);
  });

  it('should disable editing for regular users', () => {
    authServiceMock.currentUser.set({
      username: 'Test user',
      isAdmin: false
    });
    fixture.detectChanges();

    const cards = getCards();

    expect(cards[0].componentInstance.mode())
      .toBe(false);

    expect(cards[1].componentInstance.mode())
      .toBe(false);
  });

  it('should hide administrator controls for unauthenticated users', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.add-faq-button'))
      .toBeNull();

    const cards = getCards();

    expect(cards.length)
      .toBe(2);

    expect(cards[0].componentInstance.mode())
      .toBe(false);

    expect(cards[1].componentInstance.mode())
      .toBe(false);
  });

  it('should update editing permissions when authentication changes', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.add-faq-button'))
      .toBeNull();

    authServiceMock.currentUser.set({
      username: 'Test admin',
      isAdmin: true
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.add-faq-button'))
      .not.toBeNull();

    expect(getCards()[0].componentInstance.mode())
      .toBe(true);
  });

  // Create FAQ

  it('should display a new FAQ editor when Add FAQ is clicked', () => {
    const button = fixture.nativeElement.querySelector(
      '.add-faq-button'
    );

    button.click();
    fixture.detectChanges();

    expect(component.showNewFaq())
      .toBe(true);

    const cards = getCards();

    expect(cards.length)
      .toBe(3);

    expect(cards[0].componentInstance.faq())
      .toBeNull();

    expect(cards[0].componentInstance.mode())
      .toBe(true);

    expect(fixture.nativeElement.querySelector('.new-faq'))
      .not.toBeNull();
  });

  it('should disable the Add FAQ button while creating a new FAQ', () => {
    fixture.nativeElement.querySelector('.add-faq-button').click();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.add-faq-button'
    );

    expect(button.disabled)
      .toBe(true);

    expect(getCards().length)
      .toBe(3);
  });

  it('should not display the new FAQ editor when the user is not an administrator', () => {
    authServiceMock.currentUser.set({
      username: 'Test user',
      isAdmin: false
    });

    component.showNewFaq.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.new-faq'))
      .toBeNull();

    expect(getCards().length)
      .toBe(2);
  });

  it('should create a new FAQ when the editor emits saveFaq', () => {
    fixture.nativeElement.querySelector('.add-faq-button').click();
    fixture.detectChanges();

    const dto = {
      question: 'New question',
      answer: 'New answer',
      visible: true
    };

    const newCard = getCards()[0].componentInstance as FaqCardStub;

    newCard.saveFaq.emit(dto);
    fixture.detectChanges();

    expect(faqServiceMock.addFaq)
      .toHaveBeenCalledWith(dto);

    expect(faqServiceMock.addFaq)
      .toHaveBeenCalledTimes(1);

    expect(component.showNewFaq())
      .toBe(false);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(2);

    expect(getCards().length)
      .toBe(2);
  });

  it('should keep the new FAQ editor open until the creation request completes', () => {
    const response = new Subject<Faq>();

    faqServiceMock.addFaq.mockReturnValue(
      response.asObservable()
    );

    component.showNewFaq.set(true);
    fixture.detectChanges();

    getCards()[0].componentInstance.saveFaq.emit({
      question: 'New question',
      answer: 'New answer',
      visible: true
    });

    fixture.detectChanges();

    expect(component.showNewFaq())
      .toBe(true);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(1);

    expect(getCards().length)
      .toBe(3);

    response.next({
      id: 3,
      question: 'New question',
      answer: 'New answer',
      visible: true
    });
    response.complete();

    fixture.detectChanges();

    expect(component.showNewFaq())
      .toBe(false);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(2);
  });

  // Modify FAQ

  it('should modify an existing FAQ when its card emits saveFaq', () => {
    const updatedFaq: Faq = {
      ...faq,
      question: 'Updated question',
      answer: 'Updated answer',
      visible: false
    };

    faqServiceMock.modifyFaq.mockReturnValue(of(updatedFaq));

    getCards()[0].componentInstance.saveFaq.emit({
      question: updatedFaq.question,
      answer: updatedFaq.answer,
      visible: updatedFaq.visible
    });

    fixture.detectChanges();

    expect(faqServiceMock.modifyFaq)
      .toHaveBeenCalledWith(1, {
        question: 'Updated question',
        answer: 'Updated answer',
        visible: false
      });

    expect(component.faqs()[0])
      .toEqual(updatedFaq);

    expect(component.faqs()[1])
      .toEqual(secondFaq);

    expect(getCards()[0].componentInstance.faq())
      .toEqual(updatedFaq);
  });

  it('should update only the modified FAQ', () => {
    const updatedFaq: Faq = {
      ...secondFaq,
      answer: 'Updated second answer'
    };

    faqServiceMock.modifyFaq.mockReturnValue(of(updatedFaq));

    component.modifyFaq(2, {
      answer: 'Updated second answer'
    });

    expect(component.faqs())
      .toEqual([faq, updatedFaq]);

    expect(component.faqs()[0])
      .toEqual(faq);
  });

  it('should preserve the displayed FAQs until the modification completes', () => {
    const response = new Subject<Faq>();

    faqServiceMock.modifyFaq.mockReturnValue(
      response.asObservable()
    );

    component.modifyFaq(1, {
      question: 'Updated question'
    });

    expect(component.faqs()[0])
      .toEqual(faq);

    response.next({
      ...faq,
      question: 'Updated question'
    });
    response.complete();

    fixture.detectChanges();

    expect(component.faqs()[0].question)
      .toBe('Updated question');

    expect(getCards()[0].componentInstance.faq().question)
      .toBe('Updated question');
  });

  // Delete FAQ

  it('should delete a FAQ when its card emits removeFaq', () => {
    getCards()[0].componentInstance.removeFaq.emit(1);

    expect(faqServiceMock.deleteFaq)
      .toHaveBeenCalledWith(1);

    expect(faqServiceMock.deleteFaq)
      .toHaveBeenCalledTimes(1);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(2);
  });

  it('should reload the FAQs after deleting one', () => {
    faqServiceMock.getFaqPage.mockReturnValueOnce(of({
      content: [secondFaq],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 10
    }));

    component.deleteFaq(1);
    fixture.detectChanges();

    expect(component.faqs())
      .toEqual([secondFaq]);

    expect(component.totalElements())
      .toBe(1);

    expect(getCards().length)
      .toBe(1);

    expect(getCards()[0].componentInstance.faq())
      .toEqual(secondFaq);
  });

  it('should wait for deletion to complete before reloading FAQs', () => {
    const response = new Subject<void>();

    faqServiceMock.deleteFaq.mockReturnValue(
      response.asObservable()
    );

    component.deleteFaq(1);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(1);

    response.next();
    response.complete();

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledTimes(2);
  });

  // Pagination

  it('should display the paginator', () => {
    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    expect(paginator)
      .not.toBeNull();

    expect(paginator.componentInstance.length)
      .toBe(2);

    expect(paginator.componentInstance.pageIndex)
      .toBe(0);

    expect(paginator.componentInstance.pageSize)
      .toBe(10);

    expect(paginator.componentInstance.showFirstLastButtons)
      .toBe(true);

    expect(paginator.componentInstance.pageSizeOptions)
      .toEqual([5, 10, 25]);
  });

  it('should load the selected page when the paginator emits a page event', () => {
    const thirdFaq: Faq = {
      id: 3,
      question: 'Third question',
      answer: 'Third answer',
      visible: true
    };

    faqServiceMock.getFaqPage.mockReturnValue(of({
      content: [thirdFaq],
      totalElements: 25,
      totalPages: 3,
      number: 1,
      size: 10
    }));

    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    paginator.componentInstance.page.emit({
      pageIndex: 1,
      pageSize: 10,
      length: 25
    });

    fixture.detectChanges();

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledWith(1, 10);

    expect(component.pageIndex())
      .toBe(1);

    expect(component.totalElements())
      .toBe(25);

    expect(component.faqs())
      .toEqual([thirdFaq]);

    expect(getCards()[0].componentInstance.faq())
      .toEqual(thirdFaq);
  });

  it('should update the page size when pagination changes', () => {
    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    paginator.componentInstance.page.emit({
      pageIndex: 0,
      pageSize: 25,
      length: 50
    });

    expect(component.pageSize())
      .toBe(25);

    expect(component.pageIndex())
      .toBe(0);

    expect(faqServiceMock.getFaqPage)
      .toHaveBeenCalledWith(0, 25);
  });

  it('should update the paginator when the total number of FAQs changes', () => {
    component.totalElements.set(35);
    fixture.detectChanges();

    const paginator = fixture.debugElement.query(
      By.css('mat-paginator')
    );

    expect(paginator.componentInstance.length)
      .toBe(35);
  });

  // Asynchronous loading

  it('should update the FAQ list when the loading request completes', () => {
    const response = new Subject<{
      content: Faq[];
      totalElements: number;
    }>();

    faqServiceMock.getFaqPage.mockReturnValue(
      response.asObservable()
    );

    component.faqs.set([]);
    component.loadFaqs();

    expect(component.faqs())
      .toEqual([]);

    response.next({
      content: [faq],
      totalElements: 1
    });
    response.complete();

    fixture.detectChanges();

    expect(component.faqs()).toEqual([faq]);
    expect(component.totalElements()).toBe(1);
    expect(getCards().length).toBe(1);
  });

  it('should open the contact dialog for an administrator', () => {
    const user = authServiceMock.currentUser();

    const link: HTMLAnchorElement =
      fixture.nativeElement.querySelector('.contact-help a');

    link.click();

    expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
      ContactDialog,
      {
        width: '500px',
        maxWidth: '95vw',
        disableClose: true,
        data: user
      }
    );
  });

  it('should open the contact dialog for a regular user', () => {
    const user = {
      username: 'Test user',
      isAdmin: false
    };

    authServiceMock.currentUser.set(user);
    fixture.detectChanges();

    const link: HTMLAnchorElement =
      fixture.nativeElement.querySelector('.contact-help a');

    link.click();

    expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
      ContactDialog,
      {
        width: '500px',
        maxWidth: '95vw',
        disableClose: true,
        data: user
      }
    );
  });

  it('should open the contact dialog without user data when unauthenticated', () => {
    authServiceMock.currentUser.set(null);
    fixture.detectChanges();

    const link: HTMLAnchorElement =
      fixture.nativeElement.querySelector('.contact-help a');

    link.click();

    expect(dialogMock.open).toHaveBeenCalledExactlyOnceWith(
      ContactDialog,
      {
        width: '500px',
        maxWidth: '95vw',
        disableClose: true,
        data: null
      }
    );
  });
});