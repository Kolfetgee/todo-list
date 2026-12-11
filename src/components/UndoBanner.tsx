import { useCallback } from 'react';
import type { UndoSnapshot } from '../types/todo';
import { CloseIcon } from './Icons';

interface UndoBannerProps {
  snapshot: UndoSnapshot;
  onUndo: () => void;
  onDismiss: () => void;
  onFocusLost: () => void;
}

export function UndoBanner({ snapshot, onUndo, onDismiss, onFocusLost }: UndoBannerProps) {
  const bannerRef = useCallback((banner: HTMLDivElement | null) => {
    if (banner) {
      return () => {
        if (banner.contains(document.activeElement)) {
          onFocusLost();
        }
      };
    }
  }, [onFocusLost]);

  return (
    <div ref={bannerRef} className="undo-banner" role="status" aria-live="polite">
      <span className="undo-banner-text">{snapshot.description}</span>
      <div className="undo-banner-actions">
        <button type="button" className="btn-undo" onClick={onUndo}>
          Отменить
        </button>
        <button
          type="button"
          className="btn-icon-dismiss"
          onClick={onDismiss}
          aria-label="Скрыть уведомление"
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
