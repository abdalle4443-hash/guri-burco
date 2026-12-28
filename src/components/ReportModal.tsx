import { useState, type FormEvent } from 'react';
import { Flag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Field, Modal, Select, Textarea } from './ui';
import { createReport } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { friendlyError } from '../lib/format';

const REASONS = ['Macluumaadka been ah', 'Qiimaha khalad ah', 'Sawirro aan saxda ahayn', 'Hantidu ma jirto', 'Kale'];

export function ReportModal({ listingId, open, onClose }: { listingId: string; open: boolean; onClose: () => void }) {
  const { profile } = useAuth();
  const toast = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setBusy(true);
    try {
      await createReport(listingId, reason, details, profile);
      toast.show('Warbixintaada waa la diray. Mahadsanid.', 'success');
      setDetails('');
      onClose();
    } catch (err) {
      toast.show(friendlyError(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Ka warbixi hantidan" description="Warbixintaadu waxay gaartaa admin-ka GURI." size="sm">
      {!profile ? (
        <div className="space-y-4 text-sm">
          <p className="text-ink/80">Si aad u warbixiso, marka hore gal akoonkaaga.</p>
          <Link to="/akoon" onClick={onClose} className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-600 font-semibold text-white">
            Gal akoonkaaga
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Sababta" htmlFor="rp-reason">
            <Select id="rp-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <Field label="Faahfaahin (ikhtiyaari)" htmlFor="rp-details">
            <Textarea id="rp-details" rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
          </Field>
          <Button type="submit" full loading={busy} variant="danger" icon={Flag}>
            Dir warbixinta
          </Button>
        </form>
      )}
    </Modal>
  );
}
