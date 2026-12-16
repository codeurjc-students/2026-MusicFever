export interface InboxMessage {
  id: number;
  username: string;
  email: string;
  message: string;
  category: string;
  createdAt: string;
  read: boolean;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
}

export interface InboxPage {
  content: InboxMessage[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}