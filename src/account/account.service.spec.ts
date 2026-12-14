import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { AccountRepository } from './account.repository.js';
import { AccountService } from './account.service.js';

describe('AccountService', () => {
  let service: AccountService;

  const input = {
    fullName: 'Muslima Karimova',
    email: 'muslima@example.com',
    phone: '+998901234567',
  };

  beforeEach(() => {
    service = new AccountService(new AccountRepository());
  });

  it('creates an account with a 20-digit number, zero balance and defaults', () => {
    const account = service.create(input);

    expect(account.accountNumber).toMatch(/^20206000\d{12}$/);
    expect(account.balance).toBe(0);
    expect(account.currency).toBe('UZS');
    expect(account.location.country).toBe('Uzbekistan');
    expect(account.settings.language).toBe('uz');
    expect(service.getById(account.id)).toEqual(account);
  });

  it('rejects a duplicate email or phone', () => {
    service.create(input);

    expect(() => service.create({ ...input, phone: '+998901111111' })).toThrow(
      ConflictException,
    );
    expect(() =>
      service.create({ ...input, email: 'other@example.com' }),
    ).toThrow(ConflictException);
  });

  it('throws NotFound for an unknown id', () => {
    expect(() => service.getById('missing')).toThrow(NotFoundException);
  });

  it('updates profile, location and settings without losing other fields', () => {
    const { id } = service.create(input);

    service.updateProfile(id, { fullName: 'Muslima K.' });
    service.updateLocation(id, { city: 'Tashkent' });
    const account = service.updateSettings(id, {
      theme: 'dark',
      notifications: { sms: false },
    });

    expect(account.fullName).toBe('Muslima K.');
    expect(account.email).toBe(input.email);
    expect(account.location).toMatchObject({
      country: 'Uzbekistan',
      city: 'Tashkent',
    });
    expect(account.settings.theme).toBe('dark');
    expect(account.settings.notifications).toEqual({
      sms: false,
      email: true,
      push: true,
    });
  });

  it('does not let a profile update take another account email', () => {
    service.create(input);
    const other = service.create({
      ...input,
      email: 'other@example.com',
      phone: '+998902222222',
    });

    expect(() =>
      service.updateProfile(other.id, { email: input.email }),
    ).toThrow(ConflictException);
  });

  it('credits and debits the balance and refuses to overdraw', () => {
    const { id } = service.create(input);

    service.credit(id, 150_000_00);
    expect(service.debit(id, 50_000_00).balance).toBe(100_000_00);
    expect(() => service.debit(id, 200_000_00)).toThrow(BadRequestException);
    expect(() => service.credit(id, -1)).toThrow(BadRequestException);
    expect(() => service.credit(id, 1.5)).toThrow(BadRequestException);
  });

  it('only closes an account with an empty balance', () => {
    const { id } = service.create(input);
    service.credit(id, 100);

    expect(() => service.remove(id)).toThrow(ConflictException);
    service.debit(id, 100);
    service.remove(id);
    expect(() => service.getById(id)).toThrow(NotFoundException);
  });
});
