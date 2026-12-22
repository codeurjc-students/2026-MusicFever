export interface ActiveUser {
  username: string;
  email: string;
  profilePicture: string;
  isAdmin: boolean;
}

export interface UserDisplay {
  username: string;
  profilePicture: string;
  email: string;
  accountCreatedDate: string;
  musicProvider: string;
  isAdmin: boolean;
}

export interface AdminUserDisplay {
  id: number;
  username: string;
  email: string;
  profilePicture: string;
  accountCreatedDate: string;
  role: 'USER' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED';
  musicProvider: string;
}

export interface UserPage {
  content: AdminUserDisplay[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}