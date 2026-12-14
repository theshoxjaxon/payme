import { useEffect, useState } from 'react';
import './ResetPassword.css';

const steps = [
  'Hisobni topish',
  'Kodni tasdiqlash',
  'Yangi parol',
  'Muvaffaqiyatli',
];

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "So'rovni bajarib bo'lmadi.");
  }

  return data;
}

export default function ResetPassword({
  onBackToLogin,
  apiBaseUrl = '/api/auth/reset-password',
}) {
  const [step, setStep] = useState(0);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [testCode, setTestCode] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (step !== 1 || countdown < 1) return undefined;
    const timer = window.setTimeout(
      () => setCountdown((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [step, countdown]);

  async function submitRequestCode(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const data = await postJson(`${apiBaseUrl}/request-code`, { identifier });
      setTestCode(data.testCode || '');
      setCountdown(data.retryAfterSeconds || 60);
      setStep(1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setError('');
    setBusy(true);

    try {
      const data = await postJson(`${apiBaseUrl}/request-code`, { identifier });
      setTestCode(data.testCode || '');
      setCountdown(data.retryAfterSeconds || 60);
      setCode('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const data = await postJson(`${apiBaseUrl}/verify-code`, {
        identifier,
        code,
      });
      setResetToken(data.resetToken);
      setStep(2);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(event) {
    event.preventDefault();
    setError('');

    if (password.length < 6) {
      setError("Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (password !== confirmation) {
      setError('Parollar mos kelmadi.');
      return;
    }

    setBusy(true);
    try {
      await postJson(`${apiBaseUrl}/reset-password`, { resetToken, password });
      setStep(3);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function backToLogin() {
    if (onBackToLogin) {
      onBackToLogin();
      return;
    }
    window.location.assign('/login');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -left-24 top-0 h-80 w-80 rounded-full bg-violet-700/20 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
      </div>

      <section className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/90 p-6 shadow-2xl shadow-black/40 sm:p-9">
        <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 text-xl font-bold shadow-lg shadow-violet-950/50">
          P
        </div>

        <div className="mb-8 grid grid-cols-4 gap-2" aria-label="Tikichlar">
          {steps.map((label, index) => (
            <div key={label}>
              <div
                className={`mb-2 h-1 rounded-full transition-colors duration-300 ${
                  index <= step ? 'bg-violet-400' : 'bg-slate-700'
                }`}
              />
              <span
                className={`text-[10px] leading-tight sm:text-xs ${index === step ? 'text-violet-200' : 'text-slate-500'}`}
              >
                {label}
              </span>
            </div>
          ))}
        </div>

        <div key={step} className="reset-password-step">
          {step === 3 ? (
            <div className="py-5 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/10 text-3xl text-emerald-300">
                ✓
              </div>
              <h1 className="mb-3 text-2xl font-semibold">Muvaffaqiyatli</h1>
              <p className="mb-8 text-sm leading-6 text-slate-400">
                Parolingiz yangilandi. Endi yangi parol bilan tizimga
                kirishingiz mumkin.
              </p>
              <button
                type="button"
                onClick={backToLogin}
                className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3.5 text-sm font-semibold shadow-lg shadow-indigo-950/40 transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-violet-300 focus:ring-offset-2 focus:ring-offset-slate-900"
              >
                Kirish sahifasiga o'tish
              </button>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
                  Parolni qayta tiklash
                </p>
                <h1 className="text-2xl font-semibold sm:text-3xl">
                  {steps[step]}
                </h1>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {step === 0 &&
                    'Hisobingizga bog‘langan telefon raqami yoki emailni kiriting.'}
                  {step === 1 &&
                    `${identifier} manziliga yuborilgan 6 xonali kodni kiriting.`}
                  {step === 2 &&
                    'Hisobingiz uchun yangi va ishonchli parol yarating.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
                >
                  {error}
                </div>
              )}

              {step === 0 && (
                <form onSubmit={submitRequestCode} className="space-y-5">
                  <label
                    className="block text-sm font-medium text-slate-200"
                    htmlFor="reset-identifier"
                  >
                    Telefon raqam yoki Email
                  </label>
                  <input
                    id="reset-identifier"
                    type="text"
                    autoComplete="username"
                    required
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    placeholder="+998 90 123 45 67 yoki email@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
                  />
                  <button
                    type="submit"
                    disabled={busy || !identifier.trim()}
                    className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3.5 text-sm font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? 'Yuborilmoqda...' : 'Tasdiqlash kodini yuborish'}
                  </button>
                </form>
              )}

              {step === 1 && (
                <form onSubmit={submitCode} className="space-y-5">
                  <label
                    className="block text-sm font-medium text-slate-200"
                    htmlFor="reset-code"
                  >
                    6 xonali tasdiqlash kodi
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-4 text-center text-2xl tracking-[0.5em] text-white outline-none transition placeholder:text-slate-700 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
                  />
                  {testCode && (
                    <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
                      Sinov kodi (faqat development):{' '}
                      <strong className="font-mono">{testCode}</strong>
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={busy || code.length !== 6}
                    className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3.5 text-sm font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? 'Tekshirilmoqda...' : 'Kodni tasdiqlash'}
                  </button>
                  <div className="text-center text-sm text-slate-400">
                    Kod kelmadimi?{' '}
                    <button
                      type="button"
                      disabled={busy || countdown > 0}
                      onClick={resendCode}
                      className="font-medium text-violet-300 transition hover:text-violet-200 disabled:cursor-not-allowed disabled:text-slate-600"
                    >
                      {countdown > 0
                        ? `${countdown} soniyadan keyin qayta yuborish`
                        : 'Qayta yuborish'}
                    </button>
                  </div>
                </form>
              )}

              {step === 2 && (
                <form onSubmit={submitPassword} className="space-y-5">
                  <label
                    className="block text-sm font-medium text-slate-200"
                    htmlFor="reset-password"
                  >
                    Yangi parol
                  </label>
                  <input
                    id="reset-password"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Kamida 6 ta belgi"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
                  />
                  <label
                    className="block text-sm font-medium text-slate-200"
                    htmlFor="reset-confirmation"
                  >
                    Parolni tasdiqlang
                  </label>
                  <input
                    id="reset-confirmation"
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    required
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    placeholder="Yangi parolni qayta kiriting"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((visible) => !visible)}
                    className="text-sm font-medium text-violet-300 transition hover:text-violet-200"
                  >
                    {showPasswords ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  </button>
                  <button
                    type="submit"
                    disabled={
                      busy || password.length < 6 || confirmation.length < 6
                    }
                    className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3.5 text-sm font-semibold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? 'Saqlanmoqda...' : 'Yangi parolni saqlash'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
