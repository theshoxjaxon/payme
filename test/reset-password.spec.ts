import express from 'express';
import request from 'supertest';
import { createResetPasswordRouter } from '../modules/reset-password/resetPasswordRoute.js';

function createApp(options = {}) {
  const findAccount = vi.fn(async () => ({ id: 'user-1' }));
  const deliverCode = vi.fn(async () => undefined);
  const updatePassword = vi.fn(async () => undefined);
  const app = express();

  app.use(express.json());
  app.use(
    '/reset-password',
    createResetPasswordRouter({
      findAccount,
      deliverCode,
      updatePassword,
      exposeTestCode: true,
      ...options,
    }),
  );

  return { app, findAccount, deliverCode, updatePassword };
}

describe('reset password router', () => {
  it('verifies a one-time code and updates the password', async () => {
    const { app, updatePassword } = createApp();
    const requested = await request(app)
      .post('/reset-password/request-code')
      .send({ identifier: 'person@example.com' })
      .expect(202);

    const verified = await request(app)
      .post('/reset-password/verify-code')
      .send({ identifier: 'person@example.com', code: requested.body.testCode })
      .expect(200);

    await request(app)
      .post('/reset-password/reset-password')
      .send({ resetToken: verified.body.resetToken, password: 'newpass123' })
      .expect(200);

    expect(updatePassword).toHaveBeenCalledWith(
      'person@example.com',
      'newpass123',
    );
    await request(app)
      .post('/reset-password/reset-password')
      .send({ resetToken: verified.body.resetToken, password: 'newpass123' })
      .expect(400);
  });

  it('rejects incorrect codes and passwords shorter than six characters', async () => {
    const { app } = createApp();
    const requested = await request(app)
      .post('/reset-password/request-code')
      .send({ identifier: 'person@example.com' })
      .expect(202);

    await request(app)
      .post('/reset-password/verify-code')
      .send({
        identifier: 'person@example.com',
        code: requested.body.testCode === '999999' ? '000000' : '999999',
      })
      .expect(400);

    const verified = await request(app)
      .post('/reset-password/verify-code')
      .send({ identifier: 'person@example.com', code: requested.body.testCode })
      .expect(200);

    await request(app)
      .post('/reset-password/reset-password')
      .send({ resetToken: verified.body.resetToken, password: 'short' })
      .expect(400);
  });

  it('does not expose test codes when development exposure is disabled', async () => {
    const deliverCode = vi.fn(async () => undefined);
    const { app } = createApp({ exposeTestCode: false, deliverCode });
    const response = await request(app)
      .post('/reset-password/request-code')
      .send({ identifier: 'person@example.com' })
      .expect(202);

    expect(response.body.testCode).toBeUndefined();
    expect(deliverCode).toHaveBeenCalledWith(
      'person@example.com',
      expect.stringMatching(/^[0-9]{6}$/),
    );
  });
});
