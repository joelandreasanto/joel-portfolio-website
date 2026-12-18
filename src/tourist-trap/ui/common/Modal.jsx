import { useEffect } from 'react';
import MicroLabel from './MicroLabel.jsx';

/**
 * Overlay dialog. `placement="sheet"` renders a bottom sheet on phones
 * (used by the Payment Drawer); otherwise a centered panel.
 */
export default function Modal({ open, onClose, title, kicker, children, width = 'max-w-lg', placement = 'center', dismissable = true }) {
  useEffect(() => {
    if (!open || !dismissable) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dismissable, onClose]);

  if (!open) return null;
  const sheet = placement === 'sheet';
  return (
    <div
      className={`fixed inset-0 z-50 flex bg-[#05070A]/75 backdrop-blur-sm ${sheet ? 'items-end justify-center sm:items-center' : 'items-center justify-center p-3'}`}
      onMouseDown={(e) => {
        if (dismissable && e.target === e.currentTarget) onClose?.();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`tt-pop-in w-full ${width} max-h-[92vh] overflow-y-auto border border-[#2A303B] bg-[#181C22] shadow-2xl shadow-black/60 ${sheet ? 'rounded-t-2xl sm:rounded-2xl' : 'rounded-2xl'}`}
      >
        {(title || kicker) && (
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#2A303B] bg-[#181C22]/95 px-5 py-4 backdrop-blur">
            <div className="min-w-0">
              {kicker && <MicroLabel tone="accent">{kicker}</MicroLabel>}
              {title && <h2 className="mt-0.5 truncate text-lg font-semibold text-[#F1F5F9]">{title}</h2>}
            </div>
            {dismissable && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#1E2229] hover:text-white"
                aria-label="Close"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </div>
        )}
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
