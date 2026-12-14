import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt, randomUUID } from 'node:crypto';
import { AccountRepository } from './account.repository.js';
import {
  CreateAccount,
  UpdateLocation,
  UpdateProfile,
  UpdateSettings,
} from './account.schemas.js';
import { Account, AccountSettings } from './account.types.js';

const ACCOUNT_NUMBER_PREFIX = '20206000';
const ACCOUNT_NUMBER_LENGTH = 20;

const DEFAULT_SETTINGS: AccountSettings = {
  language: 'uz',
  theme: 'system',
  hideBalance: false,
  notifications: { sms: true, email: true, push: true },
};

@Injectable()
export class AccountService {
  constructor(private readonly accounts: AccountRepository) {}

  create(input: CreateAccount): Account {
    this.assertEmailFree(input.email);
    this.assertPhoneFree(input.phone);

    const now = new Date();
    return this.accounts.save({
      id: randomUUID(),
      accountNumber: this.generateAccountNumber(),
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      balance: 0,
      currency: 'UZS',
      location: {
        country: 'Uzbekistan',
        region: '',
        city: '',
        address: '',
        ...input.location,
      },
      settings: structuredClone(DEFAULT_SETTINGS),
      createdAt: now,
      updatedAt: now,
    });
  }

  getById(id: string): Account {
    const account = this.accounts.findById(id);
    if (!account) {
      throw new NotFoundException(`Account ${id} not found`);
    }
    return account;
  }

  updateProfile(id: string, input: UpdateProfile): Account {
    const account = this.getById(id);
    if (input.email !== undefined && input.email !== account.email) {
      this.assertEmailFree(input.email);
    }
    if (input.phone !== undefined && input.phone !== account.phone) {
      this.assertPhoneFree(input.phone);
    }
    return this.touch({ ...account, ...input });
  }

  updateLocation(id: string, input: UpdateLocation): Account {
    const account = this.getById(id);
    return this.touch({
      ...account,
      location: { ...account.location, ...input },
    });
  }

  updateSettings(id: string, input: UpdateSettings): Account {
    const account = this.getById(id);
    const { notifications, ...rest } = input;
    return this.touch({
      ...account,
      settings: {
        ...account.settings,
        ...rest,
        notifications: { ...account.settings.notifications, ...notifications },
      },
    });
  }

  credit(id: string, amountInTiyin: number): Account {
    this.assertPositiveAmount(amountInTiyin);
    const account = this.getById(id);
    return this.touch({ ...account, balance: account.balance + amountInTiyin });
  }

  debit(id: string, amountInTiyin: number): Account {
    this.assertPositiveAmount(amountInTiyin);
    const account = this.getById(id);
    if (account.balance < amountInTiyin) {
      throw new BadRequestException('Insufficient balance');
    }
    return this.touch({ ...account, balance: account.balance - amountInTiyin });
  }

  remove(id: string): void {
    const account = this.getById(id);
    if (account.balance > 0) {
      throw new ConflictException(
        'Withdraw the remaining balance before closing the account',
      );
    }
    this.accounts.delete(id);
  }

  private touch(account: Account): Account {
    return this.accounts.save({ ...account, updatedAt: new Date() });
  }

  private assertEmailFree(email: string) {
    if (this.accounts.findByEmail(email)) {
      throw new ConflictException('Email is already in use');
    }
  }

  private assertPhoneFree(phone: string) {
    if (this.accounts.findByPhone(phone)) {
      throw new ConflictException('Phone number is already in use');
    }
  }

  private assertPositiveAmount(amount: number) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new BadRequestException(
        'Amount must be a positive whole number of tiyin',
      );
    }
  }

  private generateAccountNumber(): string {
    let accountNumber: string;
    do {
      let digits = ACCOUNT_NUMBER_PREFIX;
      while (digits.length < ACCOUNT_NUMBER_LENGTH) {
        digits += randomInt(0, 10).toString();
      }
      accountNumber = digits;
    } while (this.accounts.existsByAccountNumber(accountNumber));
    return accountNumber;
  }
}
