import { useState } from 'react';
import ResetPassword from './ResetPassword.jsx';

export default function ResetPasswordFlow({
  LoginComponent,
  loginProps = {},
  resetPasswordProps = {},
}) {
  const [showResetPassword, setShowResetPassword] = useState(false);

  if (showResetPassword) {
    return (
      <ResetPassword
        {...resetPasswordProps}
        onBackToLogin={() => setShowResetPassword(false)}
      />
    );
  }

  return (
    <LoginComponent
      {...loginProps}
      onForgotPassword={() => setShowResetPassword(true)}
    />
  );
}
