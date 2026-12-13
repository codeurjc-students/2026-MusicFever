import { Component, inject, OnInit, signal } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

import { FaqService } from '../../services/faq.services'
import { Faq } from '../../model/faq.model';
import { FaqCard } from '../../components/cards/faq-card/faq-card';
import { MatIconModule } from '@angular/material/icon';

@Component({
    selector: 'app-faq',
    imports: [MatPaginatorModule, FaqCard, MatIconModule],
    templateUrl: './faq.html',
    styleUrl: './faq.css'
})
export class FaqPage implements OnInit {
    private faqService = inject(FaqService);

    faqs = signal<Faq[]>([]);
    totalElements = signal(0);
    pageIndex = signal(0);
    pageSize = signal(10);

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
}