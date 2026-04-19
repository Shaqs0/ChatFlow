// Common types used across the application
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = unknown> {
  message: string;
  successfully: boolean;
  status: number;
  type: string;
  errors?: string;
  data: T;
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

export interface PaginationResponse {
  totalCount: number;
  returnedCount: number;
  limit: number;
  offset: number;
  nextOffset: number;
}

export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

export interface User {
  personId: string;
  name: string;
  surname: string;
  tag: string;
  image?: {
    imageId: string;
    url: string;
  };
}

export interface ChatParticipant {
  personId: string;
  name: string;
  surname: string;
  imageUrl?: string;
}

// Utility types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
