import { EStatus } from "./common";

export enum EUserRole {
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
  USER = 'USER',
}

export interface UserDTO {
  id: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: EUserRole;
  status: EStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResBodyDTO {
  token: string;
  refreshToken: string;
  refreshTokenExpiry: number;
  user: UserDTO;
}
