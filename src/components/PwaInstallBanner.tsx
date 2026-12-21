import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Mascot } from './Mascot';

const DISMISS_KEY = 'chambapre_pwa_dismissed_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (dismissed) return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in window.navigator &&
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone));
    if (isStandalone) return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Discreet iOS Safari mobile hint
    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios/.test(ua);
    if (isIos && isSafari) {
      setShowIosHint(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, [dismissed]);

  const handleDismiss = () => {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosHint(false);
    try {
      localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      handleDismiss();
    }
  };

  if (dismissed || (!deferredPrompt && !showIosHint)) return null;

  return (
    <div className="no-print md:hidden fixed bottom-3 left-3 right-3 z-50">
      <div className="surface-card rounded-2xl p-3 bg-[#FFFDF8] border-[#D6C7B2] shadow-lg flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Mascot size="sm" className="rounded-xl shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1C1917] truncate">
              Agregar ChambaPre a tu inicio
            </p>
            <p className="text-[11px] text-[#57534E] truncate">
              {showIosHint && !deferredPrompt
                ? 'Toca Compartir → Agregar a inicio'
                : 'Acceso rápido a prácticas desde tu celular'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#C2590A] text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              Instalar
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Cerrar aviso de instalación"
            className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
