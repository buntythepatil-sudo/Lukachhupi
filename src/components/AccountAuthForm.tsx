import { Cloud, Eye, EyeOff, KeyRound, LogIn, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { getRememberedFirestoreHandle } from '../game/firestoreAccountClient';

interface AccountAuthFormProps {
  authBusy: boolean;
  errorMessage?: string | null;
  defaultUsername?: string;
  compact?: boolean;
  onCreateFirestoreAccount: (username: string, password: string) => Promise<void>;
  onSignInFirestoreAccount: (username: string, password: string) => Promise<void>;
  onSignInGoogle?: () => void;
  onSignInGoogleRedirect?: () => void;
}

const HANDLE_REGEX = /^[a-zA-Z0-9_.-]{3,20}$/;

export function AccountAuthForm({
  authBusy,
  errorMessage,
  defaultUsername = '',
  compact = false,
  onCreateFirestoreAccount,
  onSignInFirestoreAccount,
  onSignInGoogle,
  onSignInGoogleRedirect,
}: AccountAuthFormProps) {
  const rememberedHandle = getRememberedFirestoreHandle();
  const sanitizedDefault = defaultUsername
    .replace(/\s+/g, '')
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_.-]/g, '')
    .slice(0, 20);

  const [mode, setMode] = useState<'create' | 'signin'>(
    rememberedHandle ? 'signin' : 'create',
  );
  const [username, setUsername] = useState(
    rememberedHandle || (sanitizedDefault.length >= 3 ? sanitizedDefault : ''),
  );
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const cleanedHandle = username.replace(/\s+/g, '').replace(/^@+/, '').trim();
    if (!HANDLE_REGEX.test(cleanedHandle)) {
      setLocalError(
        'Username must be 3–20 characters using letters, numbers, _, ., or - (no spaces).',
      );
      return;
    }
    if (password.length < 6 || password.length > 72) {
      setLocalError('Password must be between 6 and 72 characters.');
      return;
    }
    if (mode === 'create' && password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    try {
      if (mode === 'create') {
        await onCreateFirestoreAccount(cleanedHandle, password);
      } else {
        await onSignInFirestoreAccount(cleanedHandle, password);
      }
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

  return (
    <div className={compact ? 'mt-2 space-y-2 text-left' : 'mt-2 space-y-2.5 text-left'}>
      {/* Mode Tabs: Create Account | Sign In */}
      <div
        role="tablist"
        aria-label="Firestore account mode"
        className="grid grid-cols-2 gap-1 rounded-lg border border-amber-100/15 bg-[#0f0906] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'create'}
          disabled={authBusy}
          onClick={() => {
            setMode('create');
            setConfirmPassword('');
            setLocalError(null);
          }}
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
          aria-selected={mode === 'signin'}
          disabled={authBusy}
          onClick={() => {
            setMode('signin');
            setConfirmPassword('');
            setLocalError(null);
          }}
          className={`inline-flex items-center justify-center gap-1 min-h-[34px] rounded-md px-2 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            mode === 'signin'
              ? 'bg-amber-500 text-[#1d140e]'
              : 'text-amber-100/75 hover:bg-[#231710]'
          }`}
        >
          <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sign In</span>
        </button>
      </div>

      {/* Username + Password Form */}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2">
        <div>
          <label className="block text-[10px] font-semibold text-amber-200/90 mb-0.5">
            Username (Login ID)
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(
                e.target.value.replace(/\s+/g, '').replace(/^@+/, '').slice(0, 20),
              );
              if (localError) setLocalError(null);
            }}
            placeholder="e.g. kanha_1995"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            minLength={3}
            maxLength={20}
            required
            disabled={authBusy}
            className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
          />
          {!compact && (
            <div className="mt-0.5 text-[9.5px] text-amber-100/50">
              3–20 characters: letters, numbers, _, ., -
            </div>
          )}
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-amber-200/90 mb-0.5">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value.slice(0, 72));
                if (localError) setLocalError(null);
              }}
              placeholder={mode === 'create' ? 'At least 6 characters' : 'Enter your password'}
              autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              minLength={6}
              maxLength={72}
              required
              disabled={authBusy}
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

        {mode === 'create' && (
          <div>
            <label className="block text-[10px] font-semibold text-amber-200/90 mb-0.5">
              Confirm Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value.slice(0, 72));
                if (localError) setLocalError(null);
              }}
              placeholder="Re-enter password"
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              minLength={6}
              maxLength={72}
              required
              disabled={authBusy}
              className="w-full min-h-[34px] rounded-lg border border-amber-100/20 bg-[#0f0906] px-2.5 py-1 text-xs font-semibold text-amber-50 placeholder:text-amber-100/35 focus:border-amber-300 focus:outline-none select-text"
            />
          </div>
        )}

        {localError && (
          <div className="rounded-lg border border-rose-400/40 bg-rose-950/70 px-2.5 py-1.5 text-[10.5px] font-medium text-rose-100 leading-snug">
            {localError}
          </div>
        )}

        <button
          type="submit"
          disabled={authBusy}
          className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] px-3 py-1.5 text-xs font-bold text-[#1d140e] transition-colors cursor-pointer disabled:opacity-60"
        >
          <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {authBusy
              ? mode === 'create'
                ? 'Creating Account...'
                : 'Signing In...'
              : mode === 'create'
                ? 'Create Firestore Account'
                : 'Sign In to Account'}
          </span>
        </button>
      </form>

      {onSignInGoogle && (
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
            disabled={authBusy}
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
                  disabled={authBusy}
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
