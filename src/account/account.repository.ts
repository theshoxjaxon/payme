import { Injectable } from '@nestjs/common';
import { Account } from './account.types.js';

@Injectable()
export class AccountRepository {
  private readonly accounts = new Map<string, Account>();

  findById(id: string): Account | undefined {
    return this.accounts.get(id);
  }

  findByEmail(email: string): Account | undefined {
    return [...this.accounts.values()].find((a) => a.email === email);
  }

  findByPhone(phone: string): Account | undefined {
    return [...this.accounts.values()].find((a) => a.phone === phone);
  }

  existsByAccountNumber(accountNumber: string): boolean {
    return [...this.accounts.values()].some(
      (a) => a.accountNumber === accountNumber,
    );
  }

  save(account: Account): Account {
    this.accounts.set(account.id, account);
    return account;
  }

  delete(id: string): boolean {
    return this.accounts.delete(id);
  }
}
