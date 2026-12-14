export const LANGUAGES = ['uz', 'ru', 'en'] as const;
export const THEMES = ['light', 'dark', 'system'] as const;

export type Language = (typeof LANGUAGES)[number];
export type Theme = (typeof THEMES)[number];
export type Currency = 'UZS';

export interface AccountLocation {
  country: string;
  region: string;
  city: string;
  address: string;
}

export interface NotificationSettings {
  sms: boolean;
  email: boolean;
  push: boolean;
}

export interface AccountSettings {
  language: Language;
  theme: Theme;
  hideBalance: boolean;
  notifications: NotificationSettings;
}

export interface Account {
  id: string;
  accountNumber: string;
  fullName: string;
  email: string;
  phone: string;
  balance: number;
  currency: Currency;
  location: AccountLocation;
  settings: AccountSettings;
  createdAt: Date;
  updatedAt: Date;
}
