export interface Faq {
    id: number,
    question: string,
    answer: string
}

export interface FaqPage {
  content: Faq[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}