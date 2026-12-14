export interface Faq {
    id: number,
    question: string,
    answer: string,
    visible: boolean
}

export interface FaqPage {
  content: Faq[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}