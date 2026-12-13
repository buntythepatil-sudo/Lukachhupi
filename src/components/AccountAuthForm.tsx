import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  RotateCcw,
  ShieldQuestion,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { resetFirestoreAccountPasswordClient } from '../game/firestoreAccountClient';

interface AccountAuthFormProps {
  authBusy: boolean;
  errorMessage?: string | null;
  defaultUsername?: string;
  compact?: boolean;
  onCreateFirestoreAccount: (
    username: string,
    password: string,
    recoverySecret?: string,
  ) => Promise<void>;
  onSignInFirestoreAccount: (username: string, password: string) => Promise<void>;
  onSignInGoogle?: () => void;
  onSignInGoogleRedirect?: () => void;
}

const HANDLE_REGEX = /^[a-zA-Z0-9_.-]{3,20}$/;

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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoverySecret, setRecoverySecret] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isBusy = authBusy || resetBusy;

  const switchMode = (nextMode: 'create' | 'signin' | 'forgot') => {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setRecoverySecret('');
    setLocalError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async () => {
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

    if (mode === 'forgot') {
      const trimmedRecovery = recoverySecret.trim().replace(/\s+/g, ' ');
      if (trimmedRecovery.length < 4 || trimmedRecovery.length > 64) {
        setLocalError('Recovery word or PIN must be between 4 and 64 characters.');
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
        await resetFirestoreAccountPasswordClient({
          username: cleanedHandle,
          recoverySecret: trimmedRecovery,
          newPassword: password,
        });
        setMode('signin');
        setUsername('');
        setPassword('');
        setConfirmPassword('');
        setRecoverySecret('');
        setSuccessMessage(
          'Password reset successful! Sign in with your new password.',
        );
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? err.message
            : 'Could not reset your password right now. Please try again.',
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
      const trimmedRecovery = recoverySecret.trim().replace(/\s+/g, ' ');
      if (trimmedRecovery.length < 4 || trimmedRecovery.length > 64) {
        setLocalError(
          'Enter a recovery word or PIN (4–64 characters) so you can reset a forgotten password.',
        );
        return;
      }
    }

    try {
      if (mode === 'create') {
        await onCreateFirestoreAccount(
          cleanedHandle,
          password,
          recoverySecret.trim().replace(/\s+/g, ' '),
        );
      } else {
        await onSignInFirestoreAccount(cleanedHandle, password);
      }
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      setRecoverySecret('');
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
            <span>Forgot Password</span>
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

        {mode === 'forgot' && (
          <div>
            <label className="block text-[10px] font-semibold text-amber-200/90 mb-0.5">
              Recovery Word / PIN
            </label>
            <input
              type="text"
              name="gully_recovery_verify"
              value={recoverySecret}
              onChange={(e) => {
                setRecoverySecret(e.target.value.slice(0, 64));
                if (localError) setLocalError(null);
              }}
              placeholder="Enter the recovery word or PIN you set"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              minLength={4}
              maxLength={64}
              required
              disabled={isBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
          </div>
        )}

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

        {(mode === 'create' || mode === 'forgot') && (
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
              <ShieldQuestion className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
              <span>Recovery Word / PIN (for Forgot Password)</span>
            </label>
            <input
              type="text"
              name="gully_recovery_setup"
              value={recoverySecret}
              onChange={(e) => {
                setRecoverySecret(e.target.value.slice(0, 64));
                if (localError) setLocalError(null);
              }}
              placeholder="e.g. mango or 4-digit PIN"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              minLength={4}
              maxLength={64}
              required
              disabled={isBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
            {!compact && (
              <div className="mt-0.5 text-[9.5px] text-amber-100/50">
                Save this word or PIN — you will need it if you forget your password.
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
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isBusy
              ? mode === 'create'
                ? 'Creating Account...'
                : mode === 'forgot'
                  ? 'Resetting Password...'
                  : 'Signing In...'
              : mode === 'create'
                ? 'Create Account'
                : mode === 'forgot'
                  ? 'Reset Password'
                  : 'Sign In'}
          </span>
        </button>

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
