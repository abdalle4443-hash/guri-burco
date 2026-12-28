import { useState } from 'react';
import { House } from 'lucide-react';
import { cn } from '../utils/cn';

/** Photo with a shimmer skeleton while loading and a calm fallback if it fails. */
export function PropertyImage({
  src,
  alt,
  className,
  imgClassName,
  eager = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className={cn('relative overflow-hidden bg-brand-50', className)}>
      {!loaded && !failed && <div className="skeleton absolute inset-0" aria-hidden />}
      {failed || !src ? (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-50 to-gold-soft/60">
          <House className="size-10 text-brand-300" aria-hidden />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn('img-fade h-full w-full object-cover', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
        />
      )}
    </div>
  );
}
