export interface AuthorizationRequest {
  login: string;
  password: string;
  publicKey: string;
  refreshToken?: string;
}

export interface AuthorizationResponse {
  personId: string;
  deviceId: string;
  accessExpiresAt: string;
}