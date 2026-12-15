import React, { useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Laptop,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { getShareableAppBaseUrl } from '../game/inviteUrl';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  /** 'header' renders a compact Main Menu action button; 'card' renders a full Settings panel card */
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isEmbeddedFrame,
    install,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Automatically suppress install button when already running as an installed standalone app
  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/45 px-3 py-2.5 flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-300/35 shrink-0">
            <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-emerald-100">
              Installed on This Device
            </div>
            <div className="text-[10.5px] text-emerald-200/75">
              Running in standalone app mode with offline solo support.
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      const accepted = await install();
      setInstalling(false);
      if (!accepted) {
        // Keep button available without nagging
      }
      return;
    }
    setShowGuide(true);
  };

  const fullPageUrl =
    getShareableAppBaseUrl() ||
    (typeof window !== 'undefined' ? window.location.href : '/');

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          disabled={installing}
          title="Install game on your phone or PC"
          aria-label="Install app on phone or PC"
          className={`inline-flex items-center justify-center gap-1 min-h-[38px] rounded-xl border px-2.5 py-1 text-[10.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
            isInstallable
              ? 'bg-[#d96b27] hover:bg-[#e87933] border-amber-200/50 text-white shadow'
              : 'bg-[#1b120c]/85 hover:bg-[#2a1c13] border-amber-300/35 text-amber-200'
          }`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{installing ? 'Installing...' : 'Install'}</span>
        </button>
      ) : (
        <div className="rounded-xl border border-amber-300/35 bg-[#18100b] p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="Gully Chhupan Chhupai 1995 app icon"
                className="w-10 h-10 rounded-xl border border-amber-200/30 object-cover shrink-0 bg-[#1d1008]"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-50">
                  Download App (Phone &amp; PC)
                </div>
                <div className="text-[10.5px] text-amber-100/70 leading-snug">
                  Install to your home screen or desktop for full-screen play and offline solo matches.
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleInstallClick()}
            disabled={installing}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] rounded-xl bg-[#d96b27] hover:bg-[#e87933] active:scale-[0.98] px-4 py-2 text-xs font-bold text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-200"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {installing
                ? 'Installing...'
                : isInstallable
                  ? 'Install App Now'
                  : isIOS
                    ? 'Install on iPhone / iPad'
                    : 'How to Install on Phone & PC'}
            </span>
          </button>
        </div>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install Gully Chhupan Chhupai 1995"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-amber-200/25 bg-[#1e140e] p-5 text-left shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-amber-100/12 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="Gully Chhupan Chhupai 1995"
                  className="w-10 h-10 rounded-xl border border-amber-200/30 shrink-0 bg-[#1d1008]"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-amber-50 leading-tight">
                    Install Chhupan 95
                  </h3>
                  <p className="text-[11px] text-amber-100/70">
                    Works on Android, iPhone &amp; PC
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-amber-100/15 bg-[#140d09] text-amber-100/80 hover:bg-[#2a1c14] hover:text-amber-50 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isEmbeddedFrame && (
              <div className="rounded-xl border border-amber-300/35 bg-amber-950/45 p-3 space-y-2">
                <p className="text-xs text-amber-100/90 leading-relaxed">
                  Browsers disable direct installation inside an embedded preview frame. Open the app in its own browser tab to install it in one tap.
                </p>
                <a
                  href={fullPageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-[#1d140e] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-200"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Open Full Page to Install</span>
                </a>
              </div>
            )}

            {isIOS ? (
              <div className="space-y-2.5 text-xs text-amber-100/85 leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-amber-200">
                  <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-amber-50/90">
                  <li>
                    Tap the{' '}
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-200">
                      <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                      Share
                    </span>{' '}
                    button in the Safari toolbar.
                  </li>
                  <li>
                    Scroll down and tap{' '}
                    <strong className="text-amber-200">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-amber-200">Add</strong> — the game icon will appear on your home screen.
                  </li>
                </ol>
              </div>
            ) : isAndroid ? (
              <div className="space-y-2.5 text-xs text-amber-100/85 leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-amber-200">
                  <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Android Phone (Chrome / Edge)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-amber-50/90">
                  <li>
                    Tap the browser menu (<strong className="text-amber-200">⋮</strong>) in the top-right corner.
                  </li>
                  <li>
                    Tap <strong className="text-amber-200">Install app</strong> or{' '}
                    <strong className="text-amber-200">Add to Home screen</strong>.
                  </li>
                  <li>
                    Confirm <strong className="text-amber-200">Install</strong> to download the app icon to your phone.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-amber-100/85 leading-relaxed">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-amber-200">
                    <Laptop className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>PC (Windows, Mac, Chromebook)</span>
                  </div>
                  <p className="text-amber-50/90">
                    In Chrome or Edge, click the{' '}
                    <strong className="text-amber-200">Install</strong> icon in the right side of the address bar (or open the browser menu →{' '}
                    <strong className="text-amber-200">Cast, save, and share → Install page as app</strong>).
                  </p>
                </div>
                <div className="border-t border-amber-100/12 pt-2.5 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-amber-200">
                    <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Mobile Phone</span>
                  </div>
                  <p className="text-amber-50/85">
                    Open this link on your phone: Android Chrome menu →{' '}
                    <strong className="text-amber-200">Install app</strong>; iPhone Safari Share →{' '}
                    <strong className="text-amber-200">Add to Home Screen</strong>.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[40px] rounded-xl border border-amber-100/20 bg-[#271b13] hover:bg-[#342419] px-4 py-2 text-xs font-bold text-amber-50 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-3 left-3 z-50 inline-flex items-center gap-2 rounded-xl border border-amber-300/45 bg-[#1e140e]/95 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Solo play is ready</span>
    </div>
  );
};
