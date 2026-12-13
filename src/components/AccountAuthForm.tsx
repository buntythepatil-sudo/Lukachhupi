import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  RotateCcw,
  Send,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  requestPasswordResetOtpClient,
  verifyOtpAndResetPasswordClient,
} from '../game/firestoreAccountClient';

interface AccountAuthFormProps {
  authBusy: boolean;
  errorMessage?: string | null;
  defaultUsername?: string;
  compact?: boolean;
  onCreateFirestoreAccount: (
    username: string,
    password: string,
    recoveryEmail?: string,
  ) => Promise<void>;
  onSignInFirestoreAccount: (username: string, password: string) => Promise<void>;
  onSignInGoogle?: () => void;
  onSignInGoogleRedirect?: () => void;
}

const HANDLE_REGEX = /^[a-zA-Z0-9_.-]{3,20}$/;
const EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function AccountAuthForm({
  authBusy,
  errorMessage,
  compact = false,
  onCreateFirestoreAccount,
  onSignInFirestoreAccount,
  onSignInGoogle,
  onSignInGoogleRedirect,
}: AccountAuthFormProps) {
  const [mode, setMode] = useState<'create' | 'signin' | 'forgot'>('create');
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [username, setUsername] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isBusy = authBusy || resetBusy;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (nextMode: 'create' | 'signin' | 'forgot') => {
    setMode(nextMode);
    setOtpStep('request');
    setPassword('');
    setConfirmPassword('');
    setRecoveryEmail('');
    setOtpCode('');
    setOtpNotice(null);
    setDevPreviewOtp(null);
    setResendCooldown(0);
    setLocalError(null);
    setSuccessMessage(null);
  };

  const handleRequestOtp = async () => {
    if (isBusy) return;
    setLocalError(null);
    setSuccessMessage(null);

    const cleanedHandle = username.replace(/\s+/g, '').replace(/^@+/, '').trim();
    if (!HANDLE_REGEX.test(cleanedHandle)) {
      setLocalError(
        'Username must be 3–20 characters using letters, numbers, _, ., or - (no spaces).',
      );
      return;
    }

    const cleanedEmail = recoveryEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanedEmail)) {
      setLocalError('Please enter a valid recovery email address.');
      return;
    }

    setResetBusy(true);
    try {
      const result = await requestPasswordResetOtpClient({
        username: cleanedHandle,
        recoveryEmail: cleanedEmail,
      });
      setOtpStep('verify');
      setOtpCode('');
      setPassword('');
      setConfirmPassword('');
      setOtpNotice(result.message);
      setDevPreviewOtp(result.devPreviewOtp ?? null);
      setResendCooldown(result.cooldownSeconds);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Could not send OTP right now. Please try again.',
      );
    } finally {
      setResetBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (isBusy) return;
    setLocalError(null);
    setSuccessMessage(null);

    if (mode === 'forgot' && otpStep === 'request') {
      await handleRequestOtp();
      return;
    }

    const cleanedHandle = username.replace(/\s+/g, '').replace(/^@+/, '').trim();
    if (!HANDLE_REGEX.test(cleanedHandle)) {
      setLocalError(
        'Username must be 3–20 characters using letters, numbers, _, ., or - (no spaces).',
      );
      return;
    }

    if (mode === 'forgot' && otpStep === 'verify') {
      const cleanedEmail = recoveryEmail.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanedEmail)) {
        setLocalError('Please enter a valid recovery email address.');
        return;
      }
      const cleanedOtp = otpCode.replace(/\D/g, '').trim();
      if (!/^\d{6}$/.test(cleanedOtp)) {
        setLocalError('Enter the 6-digit OTP.');
        return;
      }
      if (password.length < 6 || password.length > 72) {
        setLocalError('New password must be between 6 and 72 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('New passwords do not match.');
        return;
      }

      setResetBusy(true);
      try {
        await verifyOtpAndResetPasswordClient({
          username: cleanedHandle,
          recoveryEmail: cleanedEmail,
          otp: cleanedOtp,
          newPassword: password,
        });
        setMode('signin');
        setOtpStep('request');
        setUsername('');
        setRecoveryEmail('');
        setOtpCode('');
        setPassword('');
        setConfirmPassword('');
        setOtpNotice(null);
        setDevPreviewOtp(null);
        setResendCooldown(0);
        setSuccessMessage(
          'Password reset successful! Sign in with your new password.',
        );
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? err.message
            : 'Invalid or expired OTP. Please check the code and try again.',
        );
      } finally {
        setResetBusy(false);
      }
      return;
    }

    if (password.length < 6 || password.length > 72) {
      setLocalError('Password must be between 6 and 72 characters.');
      return;
    }

    if (mode === 'create') {
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      const cleanedEmail = recoveryEmail.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanedEmail)) {
        setLocalError(
          'Enter a valid recovery email address so you can receive an OTP if you forget your password.',
        );
        return;
      }
    }

    try {
      if (mode === 'create') {
        await onCreateFirestoreAccount(
          cleanedHandle,
          password,
          recoveryEmail.trim().toLowerCase(),
        );
      } else {
        await onSignInFirestoreAccount(cleanedHandle, password);
      }
      setUsername('');
      setRecoveryEmail('');
      setOtpCode('');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Could not complete request right now. Please try again.',
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div className={compact ? 'mt-2 space-y-2 text-left' : 'mt-2 space-y-2.5 text-left'}>
      {/* Mode Tabs: Create Account | Sign In */}
      <div
        role="tablist"
        aria-label="Account mode"
        className="grid grid-cols-2 gap-1 rounded-lg border border-amber-100/15 bg-[#0f0906] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'create'}
          disabled={isBusy}
          onClick={() => switchMode('create')}
          className={`inline-flex items-center justify-center gap-1 min-h-[34px] rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            mode === 'create'
              ? 'bg-amber-500 text-[#1d140e]'
              : 'text-amber-100/75 hover:bg-[#231710]'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Create Account</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin' || mode === 'forgot'}
          disabled={isBusy}
          onClick={() => switchMode('signin')}
          className={`inline-flex items-center justify-center gap-1 min-h-[34px] rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            mode === 'signin' || mode === 'forgot'
              ? 'bg-amber-500 text-[#1d140e]'
              : 'text-amber-100/75 hover:bg-[#231710]'
          }`}
        >
          <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sign In</span>
        </button>
      </div>

      {mode === 'forgot' && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/20 bg-[#1a110b] px-2.5 py-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200">
            <RotateCcw className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              {otpStep === 'request' ? 'Forgot Password (OTP)' : 'Verify 6-Digit OTP'}
            </span>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => switchMode('signin')}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-300/90 hover:text-amber-200 cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Back to Sign In</span>
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-950/70 px-2.5 py-1.5 text-[10.5px] font-medium text-emerald-100 leading-snug">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Credential fields rendered outside native <form> so browsers never prompt to save username/password */}
      <div
        role="region"
        aria-label="Account credentials"
        onKeyDown={handleKeyDown}
        className="space-y-2"
      >
        {(mode !== 'forgot' || otpStep === 'request') && (
          <div>
            <label className="block text-[10px] font-semibold text-amber-200/90 mb-0.5">
              Username (Login ID)
            </label>
            <input
              type="text"
              name="gully_handle_field"
              value={username}
              onChange={(e) => {
                setUsername(
                  e.target.value.replace(/\s+/g, '').replace(/^@+/, '').slice(0, 20),
                );
                if (localError) setLocalError(null);
              }}
              placeholder="e.g. kanha_1995"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              minLength={3}
              maxLength={20}
              required
              disabled={isBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
            {!compact && mode === 'create' && (
              <div className="mt-0.5 text-[9.5px] text-amber-100/50">
                3–20 characters: letters, numbers, _, ., -
              </div>
            )}
          </div>
        )}

        {mode === 'forgot' && otpStep === 'request' && (
          <div>
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200/90 mb-0.5">
              <Mail className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Recovery Email</span>
            </label>
            <input
              type="email"
              name="gully_recovery_email_req"
              value={recoveryEmail}
              onChange={(e) => {
                setRecoveryEmail(e.target.value.slice(0, 254));
                if (localError) setLocalError(null);
              }}
              placeholder="you@example.com"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              required
              disabled={isBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
            <div className="mt-0.5 text-[9.5px] text-amber-100/50">
              We will send a 6-digit OTP to the email linked to this account.
            </div>
          </div>
        )}

        {mode === 'forgot' && otpStep === 'verify' && (
          <>
            {otpNotice && (
              <div className="rounded-lg border border-amber-300/30 bg-amber-950/50 px-2.5 py-1.5 text-[10.5px] text-amber-100 leading-snug space-y-1">
                <div>{otpNotice}</div>
                {devPreviewOtp && (
                  <div className="flex items-center justify-between gap-2 rounded bg-[#0f0906] border border-amber-400/40 px-2 py-1">
                    <span className="text-[10px] text-amber-200/80">Preview Test OTP:</span>
                    <span className="font-mono text-sm font-bold tracking-[0.25em] text-amber-300 select-text">
                      {devPreviewOtp}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200/90">
                  <ShieldCheck className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>6-Digit OTP</span>
                </label>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setOtpStep('request');
                    setOtpCode('');
                    setLocalError(null);
                  }}
                  className="text-[10px] font-semibold text-amber-300/85 hover:text-amber-200 underline underline-offset-2 cursor-pointer disabled:opacity-50"
                >
                  Change Email
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                name="gully_otp_code"
                value={otpCode}
                onChange={(e) => {
                  setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (localError) setLocalError(null);
                }}
                placeholder="000000"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                maxLength={6}
                required
                disabled={isBusy}
                className="w-full min-h-[38px] rounded-lg border border-amber-100/25 bg-[#0f0906] px-2.5 py-1 text-center font-mono text-base font-bold tracking-[0.35em] text-amber-100 placeholder:text-amber-100/25 focus:border-amber-300 focus:outline-none select-text"
              />
            </div>
          </>
        )}

        {(mode !== 'forgot' || otpStep === 'verify') && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <label className="block text-[10px] font-semibold text-amber-200/90">
                {mode === 'forgot' ? 'New Password' : 'Password'}
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => switchMode('forgot')}
                  className="text-[10px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer disabled:opacity-50"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="gully_secret_field"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value.slice(0, 72));
                  if (localError) setLocalError(null);
                }}
                placeholder={
                  mode === 'signin' ? 'Enter your password' : 'At least 6 characters'
                }
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                minLength={6}
                maxLength={72}
                required
                disabled={isBusy}
                className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] pl-2.5 pr-9 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-7 h-7 rounded text-amber-200/70 hover:text-amber-100 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        )}

        {(mode === 'create' || (mode === 'forgot' && otpStep === 'verify')) && (
          <div>
            <label className="block text-[10px] font-semibold text-amber-200/90 mb-0.5">
              {mode === 'forgot' ? 'Confirm New Password' : 'Confirm Password'}
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              name="gully_secret_confirm"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value.slice(0, 72));
                if (localError) setLocalError(null);
              }}
              placeholder={
                mode === 'forgot' ? 'Re-enter new password' : 'Re-enter password'
              }
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              minLength={6}
              maxLength={72}
              required
              disabled={isBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
          </div>
        )}

        {mode === 'create' && (
          <div>
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-200/90 mb-0.5">
              <Mail className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Recovery Email (for OTP Password Reset)</span>
            </label>
            <input
              type="email"
              name="gully_recovery_email_setup"
              value={recoveryEmail}
              onChange={(e) => {
                setRecoveryEmail(e.target.value.slice(0, 254));
                if (localError) setLocalError(null);
              }}
              placeholder="you@example.com"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              required
              disabled={isBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
            {!compact && (
              <div className="mt-0.5 text-[9.5px] text-amber-100/50">
                Used only to send a 6-digit OTP if you forget your password.
              </div>
            )}
          </div>
        )}

        {localError && (
          <div className="rounded-lg border border-rose-400/40 bg-rose-950/70 px-2.5 py-1.5 text-[10.5px] font-medium text-rose-100 leading-snug">
            {localError}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={isBusy}
          className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-3 py-1.5 text-xs font-bold text-[#1d140e] transition-colors cursor-pointer disabled:opacity-60"
        >
          {mode === 'forgot' ? (
            otpStep === 'request' ? (
              <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )
          ) : (
            <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isBusy
              ? mode === 'create'
                ? 'Creating Account...'
                : mode === 'forgot'
                  ? otpStep === 'request'
                    ? 'Sending OTP...'
                    : 'Resetting Password...'
                  : 'Signing In...'
              : mode === 'create'
                ? 'Create Account'
                : mode === 'forgot'
                  ? otpStep === 'request'
                    ? 'Send OTP'
                    : 'Verify OTP & Reset Password'
                  : 'Sign In'}
          </span>
        </button>

        {mode === 'forgot' && otpStep === 'verify' && (
          <button
            type="button"
            disabled={isBusy || resendCooldown > 0}
            onClick={() => void handleRequestOtp()}
            className="w-full inline-flex items-center justify-center gap-1.5 min-h-[32px] rounded-lg border border-amber-100/20 bg-[#1a110b] hover:bg-[#271a11] px-3 py-1 text-[11px] font-semibold text-amber-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>
              {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
            </span>
          </button>
        )}

        {mode === 'forgot' && (
          <p className="text-[10px] text-amber-100/55 leading-snug">
            Signed in with Google? Reset your password directly through your Google Account.
          </p>
        )}
      </div>

      {onSignInGoogle && mode !== 'forgot' && (
        <>
          <div className="flex items-center gap-2 py-0.5">
            <div className="h-px flex-1 bg-amber-100/15" />
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-amber-100/45">
              or
            </span>
            <div className="h-px flex-1 bg-amber-100/15" />
          </div>

          <button
            type="button"
            onClick={onSignInGoogle}
            disabled={isBusy}
            className="w-full inline-flex items-center justify-center gap-1.5 min-h-[34px] rounded-lg border border-amber-100/20 bg-[#1e140e] hover:bg-[#2a1c14] px-3 py-1 text-[11px] font-semibold text-amber-100 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Cloud className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            <span>Continue with Google</span>
          </button>

          {errorMessage && (
            <div className="rounded-lg border border-rose-400/35 bg-rose-950/65 px-2.5 py-1.5 text-[10.5px] font-medium text-rose-100 leading-snug space-y-1.5">
              <div>{errorMessage}</div>
              {onSignInGoogleRedirect && (
                <button
                  type="button"
                  onClick={onSignInGoogleRedirect}
                  disabled={isBusy}
                  className="w-full inline-flex items-center justify-center min-h-[30px] rounded-md border border-amber-300/40 bg-amber-500/20 hover:bg-amber-500/30 px-2.5 py-1 text-[10.5px] font-bold text-amber-100 transition-colors cursor-pointer disabled:opacity-60"
                >
                  Sign in with Google (Full Page)
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
