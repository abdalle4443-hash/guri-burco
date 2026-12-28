import { MapPinOff } from 'lucide-react';
import { LinkButton, EmptyState } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <EmptyState icon={MapPinOff} title="Bogga lama helin" description="Cinwaanka aad gashay ma jiro, ama waa la dhaqaajiyay." action={<LinkButton to="/">Dib u noqo Khariidadda</LinkButton>} />
    </div>
  );
}
