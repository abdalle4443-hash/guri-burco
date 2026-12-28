import { useState } from 'react';
import { Button, Modal, Textarea } from './ui';

interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  confirmLabel: string;
  danger?: boolean;
  withNote?: boolean;
  noteLabel?: string;
  notePlaceholder?: string;
  busy?: boolean;
  onConfirm: (note: string) => void | Promise<void>;
}

/** Confirmation dialog, optionally with a note (used for rejecting listings). */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  danger,
  withNote,
  noteLabel = 'Sababta (ikhtiyaari)',
  notePlaceholder,
  busy,
  onConfirm,
}: ConfirmProps) {
  const [note, setNote] = useState('');
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={busy}>
            Jooji
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} className="flex-1" loading={busy} onClick={() => onConfirm(note.trim())}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {withNote ? (
        <div>
          <label className="label" htmlFor="confirm-note">{noteLabel}</label>
          <Textarea id="confirm-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={notePlaceholder} />
        </div>
      ) : (
        <div className="h-1" />
      )}
    </Modal>
  );
}
