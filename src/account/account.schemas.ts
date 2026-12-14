import { BadRequestException, PipeTransform } from '@nestjs/common';
import {
  AccountLocation,
  AccountSettings,
  LANGUAGES,
  Language,
  NotificationSettings,
  THEMES,
  Theme,
} from './account.types.js';

export interface CreateAccount {
  fullName: string;
  email: string;
  phone: string;
  location?: Partial<AccountLocation>;
}

export interface UpdateProfile {
  fullName?: string;
  email?: string;
  phone?: string;
}

export type UpdateLocation = Partial<AccountLocation>;

export type UpdateSettings = Partial<
  Omit<AccountSettings, 'notifications'> & {
    notifications: Partial<NotificationSettings>;
  }
>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+998\d{9}$/;

type Body = Record<string, unknown>;

function asObject(value: unknown, field = 'body'): Body {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BadRequestException(`${field} must be an object`);
  }
  return value as Body;
}

function rejectUnknownKeys(body: Body, allowed: string[], field = 'body') {
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) {
    throw new BadRequestException(
      `${field} has unknown fields: ${unknown.join(', ')}`,
    );
  }
}

function optionalString(
  body: Body,
  key: string,
  max: number,
): string | undefined {
  const value = body[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestException(`${key} must be a non-empty string`);
  }
  if (value.length > max) {
    throw new BadRequestException(`${key} must be at most ${max} characters`);
  }
  return value.trim();
}

function requiredString(body: Body, key: string, max: number): string {
  const value = optionalString(body, key, max);
  if (value === undefined) {
    throw new BadRequestException(`${key} is required`);
  }
  return value;
}

function optionalEmail(body: Body): string | undefined {
  const email = optionalString(body, 'email', 254);
  if (email !== undefined && !EMAIL_RE.test(email)) {
    throw new BadRequestException('email is not a valid email address');
  }
  return email?.toLowerCase();
}

function optionalPhone(body: Body): string | undefined {
  const phone = optionalString(body, 'phone', 20)?.replace(/[\s-]/g, '');
  if (phone !== undefined && !PHONE_RE.test(phone)) {
    throw new BadRequestException('phone must look like +998901234567');
  }
  return phone;
}

function optionalBoolean(body: Body, key: string): boolean | undefined {
  const value = body[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') {
    throw new BadRequestException(`${key} must be a boolean`);
  }
  return value;
}

function optionalEnum<T extends string>(
  body: Body,
  key: string,
  values: readonly T[],
): T | undefined {
  const value = body[key];
  if (value === undefined) return undefined;
  if (!values.includes(value as T)) {
    throw new BadRequestException(
      `${key} must be one of: ${values.join(', ')}`,
    );
  }
  return value as T;
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;
}

export function parseLocation(value: unknown): UpdateLocation {
  const body = asObject(value, 'location');
  rejectUnknownKeys(body, ['country', 'region', 'city', 'address'], 'location');
  return withoutUndefined({
    country: optionalString(body, 'country', 60),
    region: optionalString(body, 'region', 60),
    city: optionalString(body, 'city', 60),
    address: optionalString(body, 'address', 200),
  });
}

export function parseCreateAccount(value: unknown): CreateAccount {
  const body = asObject(value);
  rejectUnknownKeys(body, ['fullName', 'email', 'phone', 'location']);
  const email = optionalEmail(body);
  const phone = optionalPhone(body);
  if (email === undefined) throw new BadRequestException('email is required');
  if (phone === undefined) throw new BadRequestException('phone is required');
  return withoutUndefined({
    fullName: requiredString(body, 'fullName', 100),
    email,
    phone,
    location:
      body.location === undefined ? undefined : parseLocation(body.location),
  });
}

export function parseUpdateProfile(value: unknown): UpdateProfile {
  const body = asObject(value);
  rejectUnknownKeys(body, ['fullName', 'email', 'phone']);
  const result = withoutUndefined({
    fullName: optionalString(body, 'fullName', 100),
    email: optionalEmail(body),
    phone: optionalPhone(body),
  });
  if (Object.keys(result).length === 0) {
    throw new BadRequestException('nothing to update');
  }
  return result;
}

export function parseUpdateLocation(value: unknown): UpdateLocation {
  const result = parseLocation(value);
  if (Object.keys(result).length === 0) {
    throw new BadRequestException('nothing to update');
  }
  return result;
}

export function parseUpdateSettings(value: unknown): UpdateSettings {
  const body = asObject(value);
  rejectUnknownKeys(body, [
    'language',
    'theme',
    'hideBalance',
    'notifications',
  ]);

  let notifications: Partial<NotificationSettings> | undefined;
  if (body.notifications !== undefined) {
    const n = asObject(body.notifications, 'notifications');
    rejectUnknownKeys(n, ['sms', 'email', 'push'], 'notifications');
    notifications = withoutUndefined({
      sms: optionalBoolean(n, 'sms'),
      email: optionalBoolean(n, 'email'),
      push: optionalBoolean(n, 'push'),
    });
  }

  const result = withoutUndefined({
    language: optionalEnum<Language>(body, 'language', LANGUAGES),
    theme: optionalEnum<Theme>(body, 'theme', THEMES),
    hideBalance: optionalBoolean(body, 'hideBalance'),
    notifications,
  });
  if (Object.keys(result).length === 0) {
    throw new BadRequestException('nothing to update');
  }
  return result;
}

export class ParseBodyPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly parse: (value: unknown) => T) {}

  transform(value: unknown): T {
    return this.parse(value);
  }
}
