export interface ActiveUser {
  username: string;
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