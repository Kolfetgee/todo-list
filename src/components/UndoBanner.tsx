import type { UndoSnapshot } from '../types/todo';
import { CloseIcon } from './Icons';

interface UndoBannerProps {
  snapshot: UndoSnapshot;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoBanner({ snapshot, onUndo, onDismiss }: UndoBannerProps) {
  return (
    <div className="undo-banner" role="status" aria-live="polite">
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
