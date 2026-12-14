import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import express from 'express';

const genericMessage = "Agar hisob mavjud bo'lsa, tasdiqlash kodi yuboriladi.";

function hash(value) {
  return createHash('sha256').update(value).digest();
}

function digestCode(salt, code) {
  return hash(`${salt}:${code}`);
}

function equalBuffers(left, right) {
  return left.length === right.length && timingSafeEqual(left, right);
}

function asyncRoute(handler) {
  return (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);
}

export function createResetPasswordRouter({
  findAccount,
  deliverCode,
  updatePassword,
  exposeTestCode = process.env.NODE_ENV === 'development',
  codeTtlSeconds = 300,
  resetTokenTtlSeconds = 600,
  resendCooldownSeconds = 60,
  maxCodeAttempts = 5,
}) {
  if (typeof findAccount !== 'function') {
    throw new TypeError('findAccount must be a function');
  }
  if (typeof updatePassword !== 'function') {
    throw new TypeError('updatePassword must be a function');
  }
  if (!exposeTestCode && typeof deliverCode !== 'function') {
    throw new TypeError(
      'deliverCode is required when exposeTestCode is disabled',
    );
  }
  if (
    !Number.isInteger(codeTtlSeconds) ||
    codeTtlSeconds < 1 ||
    !Number.isInteger(resetTokenTtlSeconds) ||
    resetTokenTtlSeconds < 1 ||
    !Number.isInteger(resendCooldownSeconds) ||
    resendCooldownSeconds < 1 ||
    !Number.isInteger(maxCodeAttempts) ||
    maxCodeAttempts < 1
  ) {
    throw new TypeError(
      'Reset password timeouts and attempt limits must be positive integers',
    );
  }

  const router = express.Router();
  const codes = new Map();
  const resetTokens = new Map();
  const resetTokensByIdentifier = new Map();
  const lastRequests = new Map();

  router.post(
    '/request-code',
    asyncRoute(async (req, res) => {
      const identifier =
        typeof req.body?.identifier === 'string'
          ? req.body.identifier.trim()
          : '';
      if (!identifier) {
        return res
          .status(400)
          .json({ message: 'Telefon raqam yoki emailni kiriting.' });
      }

      const key = identifier.toLowerCase();
      const now = Date.now();
      const lastRequestAt = lastRequests.get(key);
      if (lastRequestAt && now - lastRequestAt < resendCooldownSeconds * 1000) {
        const retryAfterSeconds = Math.ceil(
          resendCooldownSeconds - (now - lastRequestAt) / 1000,
        );
        return res
          .status(202)
          .json({ message: genericMessage, retryAfterSeconds });
      }

      const account = await findAccount(identifier);
      if (!account) {
        return res.status(202).json({
          message: genericMessage,
          retryAfterSeconds: resendCooldownSeconds,
        });
      }

      const requestTime = Date.now();
      const latestRequestAt = lastRequests.get(key);
      if (
        latestRequestAt &&
        requestTime - latestRequestAt < resendCooldownSeconds * 1000
      ) {
        const retryAfterSeconds = Math.ceil(
          resendCooldownSeconds - (requestTime - latestRequestAt) / 1000,
        );
        return res
          .status(202)
          .json({ message: genericMessage, retryAfterSeconds });
      }
      lastRequests.set(key, requestTime);

      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      const salt = randomBytes(16).toString('hex');
      codes.set(key, {
        salt,
        digest: digestCode(salt, code),
        expiresAt: requestTime + codeTtlSeconds * 1000,
        attempts: 0,
      });

      if (deliverCode) await deliverCode(identifier, code);

      return res.status(202).json({
        message: genericMessage,
        retryAfterSeconds: resendCooldownSeconds,
        ...(exposeTestCode ? { testCode: code } : {}),
      });
    }),
  );

  router.post(
    '/verify-code',
    asyncRoute(async (req, res) => {
      const identifier =
        typeof req.body?.identifier === 'string'
          ? req.body.identifier.trim()
          : '';
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      const key = identifier.toLowerCase();
      const challenge = codes.get(key);

      if (!challenge || challenge.expiresAt <= Date.now()) {
        codes.delete(key);
        return res
          .status(400)
          .json({ message: 'Kod yaroqsiz yoki uning muddati tugagan.' });
      }

      const validCode =
        /^[0-9]{6}$/.test(code) &&
        equalBuffers(challenge.digest, digestCode(challenge.salt, code));
      if (!validCode) {
        challenge.attempts += 1;
        if (challenge.attempts >= maxCodeAttempts) codes.delete(key);
        return res.status(400).json({ message: 'Tasdiqlash kodi noto‘g‘ri.' });
      }

      codes.delete(key);
      const resetToken = randomBytes(32).toString('hex');
      const resetTokenKey = hash(resetToken).toString('hex');
      const previousTokenKey = resetTokensByIdentifier.get(key);
      if (previousTokenKey) resetTokens.delete(previousTokenKey);
      resetTokens.set(resetTokenKey, {
        identifier,
        identifierKey: key,
        expiresAt: Date.now() + resetTokenTtlSeconds * 1000,
      });
      resetTokensByIdentifier.set(key, resetTokenKey);

      return res.json({ resetToken });
    }),
  );

  router.post(
    '/reset-password',
    asyncRoute(async (req, res) => {
      const resetToken =
        typeof req.body?.resetToken === 'string' ? req.body.resetToken : '';
      const password =
        typeof req.body?.password === 'string' ? req.body.password : '';

      if (password.length < 6) {
        return res.status(400).json({
          message: "Parol kamida 6 ta belgidan iborat bo'lishi kerak.",
        });
      }

      const tokenKey = hash(resetToken).toString('hex');
      const token = resetTokens.get(tokenKey);
      if (!token || token.expiresAt <= Date.now()) {
        resetTokens.delete(tokenKey);
        if (
          token &&
          resetTokensByIdentifier.get(token.identifierKey) === tokenKey
        ) {
          resetTokensByIdentifier.delete(token.identifierKey);
        }
        return res.status(400).json({
          message: 'Tiklash sessiyasi yaroqsiz yoki uning muddati tugagan.',
        });
      }

      resetTokens.delete(tokenKey);
      resetTokensByIdentifier.delete(token.identifierKey);
      await updatePassword(token.identifier, password);
      return res.json({ message: 'Parolingiz muvaffaqiyatli yangilandi.' });
    }),
  );

  return router;
}
