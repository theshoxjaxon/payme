import { Account, AccountLocation, AccountSettings } from './account.types.js';

export interface BalanceResponse {
  amount: number;
  amountInTiyin: number;
  currency: string;
  formatted: string;
}

export interface AccountResponse {
  id: string;
  accountNumber: string;
  fullName: string;
  email: string;
  phone: string;
  balance: BalanceResponse;
  location: AccountLocation;
  settings: AccountSettings;
  createdAt: string;
  updatedAt: string;
}

export function toBalanceResponse(account: Account): BalanceResponse {
  const amount = account.balance / 100;
  const formatted = new Intl.NumberFormat('uz-UZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return {
    amount,
    amountInTiyin: account.balance,
    currency: account.currency,
    formatted: `${formatted} so'm`,
  };
}

export function toAccountResponse(account: Account): AccountResponse {
  return {
    id: account.id,
    accountNumber: account.accountNumber,
    fullName: account.fullName,
    email: account.email,
    phone: account.phone,
    balance: toBalanceResponse(account),
    location: { ...account.location },
    settings: {
      ...account.settings,
      notifications: { ...account.settings.notifications },
    },
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}
