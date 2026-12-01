import React from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, CheckCircle2, X, DownloadCloud } from 'lucide-react';
import Button from './Button';

export default function PwaNotification() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      if (process.env.NODE_ENV !== 'production') {
        console.log('[TenderFlow PWA] Service Worker registered:', r);
      }
    },
    onRegisterError(error) {
      console.warn('[TenderFlow PWA] Service Worker registration failed:', error);
    },
  });

  if (!needRefresh && !offlineReady) {
    return null;
  }

  return (
    <aside aria-label="Application Notifications" className="fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100vw-32px)]">
      {needRefresh && (
        <div className="animate-toast-enter rounded-lg border border-hairline border-l-[3px] border-l-cobalt-700 bg-surface p-4 shadow-elevated">
          <div className="flex items-start gap-3">
            <DownloadCloud className="h-4 w-4 text-cobalt-700 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-semibold text-ink">App Update Available</h4>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                A newer version of TenderFlow ERP is ready to load.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <Button size="sm" variant="primary" icon={RefreshCw} onClick={() => updateServiceWorker(true)}>
                  Reload &amp; Update
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setNeedRefresh(false)}>
                  Later
                </Button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="text-ink-muted hover:text-ink transition-colors p-1"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {offlineReady && !needRefresh && (
        <div className="animate-toast-enter rounded-lg border border-hairline border-l-[3px] border-l-[#15573B] bg-surface p-3.5 shadow-elevated">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#15573B] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-ink">Offline Mode Ready</p>
                <p className="text-[11px] text-ink-muted">Workspace saved for offline access.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOfflineReady(false)}
              className="text-ink-muted hover:text-ink transition-colors p-1"
              aria-label="Close message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
