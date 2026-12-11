import type { StorageNotice } from '../types/todo';
import { CloseIcon } from './Icons';

interface StorageAlertProps {
  notice: StorageNotice;
  onDismiss: () => void;
}

export function StorageAlert({ notice, onDismiss }: StorageAlertProps) {
  return (
    <div className="storage-alert" role="alert">
      <p className="storage-alert-text">{notice.message}</p>
      <button
        type="button"
        className="btn-icon-dismiss"
        onClick={onDismiss}
        aria-label="Закрыть предупреждение"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
