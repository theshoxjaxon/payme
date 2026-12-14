# Parolni qayta tiklash

Modul React + Tailwind CSS interfeysi va alohida Express routeridan iborat. Interfeysni loyihangizda `ResetPassword.jsx` hamda unga bog‘langan `ResetPassword.css` bilan birga import qiling; sahifaning Tailwind CSS sozlamalari mavjud bo‘lishi kerak.

## API ulash

`resetPasswordRoute.js` dan routerni import qilib, JSON body parserdan keyin ilovaga ulang:

```js
import express from 'express';
import { createResetPasswordRouter } from './resetPasswordRoute.js';

const app = express();
app.use(express.json());
app.use(
  '/api/auth/reset-password',
  createResetPasswordRouter({
    findAccount: (identifier) => users.findByEmailOrPhone(identifier),
    deliverCode: (identifier, code) => smsOrEmail.send(identifier, code),
    updatePassword: async (identifier, password) =>
      users.updatePassword(identifier, await hashPassword(password)),
    exposeTestCode: process.env.NODE_ENV === 'development',
  }),
);
```

`findAccount` hisobni topadi; `deliverCode` haqiqiy SMS/email yuboradi; `updatePassword` parolni xeshlab, bazada saqlaydi. Routerning endpointlari `POST /request-code`, `POST /verify-code` va `POST /reset-password`.

Interfeysda `apiBaseUrl` routerning mount manziliga mos kelishi kerak. `onBackToLogin` callback berilmasa, tugma `/login` sahifasiga yo‘naltiradi:

```jsx
<ResetPassword
  apiBaseUrl="/api/auth/reset-password"
  onBackToLogin={() => navigate('/login')}
/>
```

## Kirish sahifasi bilan bog‘lash

`ResetPasswordFlow.jsx` mavjud kirish komponentini o‘zgartirmasdan unga `onForgotPassword` callbackini uzatadi. Kirish sahifasidagi “Parolni unutdingizmi?” tugmasi shu callbackni chaqirishi kerak:

```jsx
import LoginPage from './LoginPage.jsx';
import ResetPasswordFlow from './modules/reset-password/ResetPasswordFlow.jsx';

<ResetPasswordFlow
  LoginComponent={LoginPage}
  resetPasswordProps={{ apiBaseUrl: '/api/auth/reset-password' }}
/>;
```

Kirish komponentining tegishli joyida:

```jsx
function LoginPage({ onForgotPassword }) {
  return (
    <div>
      {/* Kirish formasi */}
      <button type="button" onClick={onForgotPassword}>
        Parolni unutdingizmi?
      </button>
    </div>
  );
}
```

Sinov kodini faqat developmentda ko‘rsatish uchun `exposeTestCode: true` belgilang; boshqa muhitlarda kod javobga qo‘shilmaydi va `deliverCode` yuborish xizmati talab qilinadi. Kodlar hamda tiklash tokenlari xotirada saqlanadi, shuning uchun bu saqlash usulini productionda doimiy, umumiy omborga almashtiring va API uchun IP bo‘yicha rate limiting qo‘shing.
