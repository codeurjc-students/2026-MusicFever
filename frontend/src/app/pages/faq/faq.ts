import { Component, inject, OnInit, signal } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';

import { FaqService } from '../../services/faq.services';
import { Faq } from '../../model/faq.model';
import { FaqCard } from '../../components/cards/faq-card/faq-card';
import { AuthService } from '../../services/auth.services';

@Component({
    selector: 'app-faq',
    imports: [
        MatPaginatorModule,
        FaqCard,
        MatIconModule,
        MatTooltipModule,
        RouterLink
    ],
    templateUrl: './faq.html',
    styleUrl: './faq.css'
})
export class FaqPage implements OnInit {
    private faqService = inject(FaqService);
    authService = inject(AuthService);

    faqs = signal<Faq[]>([]);
    totalElements = signal(0);
    pageIndex = signal(0);
    pageSize = signal(10);

    showNewFaq = signal(false);

    ngOnInit() {
        this.loadFaqs();
    }

    loadFaqs() {
        this.faqService.getFaqPage(
            this.pageIndex(),
            this.pageSize()
        ).subscribe(response => {
            this.faqs.set(response.content);
            this.totalElements.set(response.totalElements);
        });
    }

    onPageChange(event: PageEvent) {
        this.pageIndex.set(event.pageIndex);
        this.pageSize.set(event.pageSize);
        this.loadFaqs();
    }

    addFaq(dto: Omit<Faq, 'id'>): void {
        this.faqService.addFaq(dto).subscribe(() => {
            this.showNewFaq.set(false);
            this.loadFaqs();
        });
    }

    modifyFaq(id: number, dto: Partial<Omit<Faq, 'id'>>): void {
        this.faqService.modifyFaq(id, dto).subscribe(updatedFaq => {
            this.faqs.update(faqs =>
                faqs.map(faq => faq.id === id ? updatedFaq : faq)
            );
        });
    }

    deleteFaq(id: number): void {
        this.faqService.deleteFaq(id).subscribe(() => {
            this.loadFaqs();
        });
    }
}