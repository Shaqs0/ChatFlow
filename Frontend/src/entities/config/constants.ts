// API Configuration
import { BASE_URL } from '@/shared/config/env';

export const API_CONFIG = {
  BASE_URL,
  WS_URL: 'wss://api.chatflowonline.ru/ws',
  TIMEOUT: 10000,
} as const;

// Pagination
export const PAGINATION = {
  DEFAULT_LIMIT: 30,
  MAX_LIMIT: 100,
  MIN_LIMIT: 10,
} as const;

// Animation
export const ANIMATION = {
  DURATION: {
    FAST: 0.15,
    NORMAL: 0.3,
    SLOW: 0.5,
  },
  DELAY: {
    STAGGER: 0.08,
    ITEM: 0.1,
  },
  EASING: {
    EASE_OUT: [0.25, 0.46, 0.45, 0.94],
    EASE_IN_OUT: [0.4, 0, 0.2, 1],
  },
} as const;

// UI Constants
export const UI = {
  SIDEBAR_WIDTH: 350,
  HEADER_HEIGHT: 60,
  MESSAGE_MAX_WIDTH: '70%',
  AVATAR_SIZE: {
    SMALL: 32,
    MEDIUM: 40,
    LARGE: 64,
  },
} as const;

// Storage Keys
export const STORAGE_KEYS = {
  SESSION: 'session',
  PUBLIC_KEY: (login: string) => `publicKey:${login}`,
  PRIVATE_KEY: (login: string) => `privateKey:${login}`,
  THEME: 'theme',
  LANGUAGE: 'language',
} as const;

// Crypto Configuration
export const CRYPTO = {
  RSA_MODULUS_LENGTH: 2048,
  PBKDF2_ITERATIONS: 200_000,
  AES_KEY_LENGTH: 256,
  SALT_LENGTH: 16,
  IV_LENGTH: 12,
} as const;

// Message Types
export const MESSAGE_TYPES = {
  SEND: 'Send',
  RECEIVE: 'Receive',
} as const;

// Chat Types
export const CHAT_TYPES = {
  PRIVATE: 'private',
  GROUP: 'group',
  CHANNEL: 'channel',
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Ошибка сети. Проверьте подключение к интернету.',
  AUTH_ERROR: 'Ошибка авторизации. Проверьте логин и пароль.',
  SERVER_ERROR: 'Ошибка сервера. Попробуйте позже.',
  VALIDATION_ERROR: 'Ошибка валидации данных.',
  UNKNOWN_ERROR: 'Неизвестная ошибка.',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Успешный вход в систему',
  REGISTER_SUCCESS: 'Регистрация прошла успешно',
  MESSAGE_SENT: 'Сообщение отправлено',
  MESSAGE_DELETED: 'Сообщение удалено',
  CHAT_DELETED: 'Чат удален',
} as const;
