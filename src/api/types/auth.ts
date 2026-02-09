
export enum EUserRole {
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
  USER = 'USER',
}

export enum EStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DELETED = 'DELETED',
}

export class UserDTO {
    id: string;
    email: string;
    phone: string | null;
    emailVerified: boolean;
    phoneVerified: boolean;
    role: EUserRole;
    status: EStatus;
    createdAt: string;
    updatedAt: string;

    constructor(
        id: string,
        email: string,
        phone: string | null,
        emailVerified: boolean,
        phoneVerified: boolean,
        role: EUserRole,
        status: EStatus,
        createdAt: string,
        updatedAt: string
    ) {
        this.id = id;
        this.email = email;
        this.phone = phone;
        this.emailVerified = emailVerified;
        this.phoneVerified = phoneVerified;
        this.role = role;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }
}

export class LoginResBodyDTO {
  token: string;
  refreshToken: string;
  refreshTokenExpiry: number;
  user: UserDTO;

  constructor(token: string, refreshToken: string, refreshTokenExpiry: number, user: UserDTO) {
    this.token = token;
    this.refreshToken = refreshToken;
    this.refreshTokenExpiry = refreshTokenExpiry;
    this.user = user;
  }
}
