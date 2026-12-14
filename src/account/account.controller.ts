import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  type AccountResponse,
  type BalanceResponse,
  toAccountResponse,
  toBalanceResponse,
} from './account.mapper.js';
import {
  type CreateAccount,
  ParseBodyPipe,
  type UpdateLocation,
  type UpdateProfile,
  type UpdateSettings,
  parseCreateAccount,
  parseUpdateLocation,
  parseUpdateProfile,
  parseUpdateSettings,
} from './account.schemas.js';
import { AccountService } from './account.service.js';
import type { AccountLocation, AccountSettings } from './account.types.js';

@Controller('accounts')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Post()
  create(
    @Body(new ParseBodyPipe(parseCreateAccount)) body: CreateAccount,
  ): AccountResponse {
    return toAccountResponse(this.accountService.create(body));
  }

  @Get(':id')
  getAccount(@Param('id', ParseUUIDPipe) id: string): AccountResponse {
    return toAccountResponse(this.accountService.getById(id));
  }

  @Get(':id/balance')
  getBalance(@Param('id', ParseUUIDPipe) id: string): BalanceResponse {
    return toBalanceResponse(this.accountService.getById(id));
  }

  @Patch(':id/profile')
  updateProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ParseBodyPipe(parseUpdateProfile)) body: UpdateProfile,
  ): AccountResponse {
    return toAccountResponse(this.accountService.updateProfile(id, body));
  }

  @Get(':id/location')
  getLocation(@Param('id', ParseUUIDPipe) id: string): AccountLocation {
    return toAccountResponse(this.accountService.getById(id)).location;
  }

  @Patch(':id/location')
  updateLocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ParseBodyPipe(parseUpdateLocation)) body: UpdateLocation,
  ): AccountLocation {
    return toAccountResponse(this.accountService.updateLocation(id, body))
      .location;
  }

  @Get(':id/settings')
  getSettings(@Param('id', ParseUUIDPipe) id: string): AccountSettings {
    return toAccountResponse(this.accountService.getById(id)).settings;
  }

  @Patch(':id/settings')
  updateSettings(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ParseBodyPipe(parseUpdateSettings)) body: UpdateSettings,
  ): AccountSettings {
    return toAccountResponse(this.accountService.updateSettings(id, body))
      .settings;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): void {
    this.accountService.remove(id);
  }
}
