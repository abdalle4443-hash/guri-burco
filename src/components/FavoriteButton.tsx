import { Heart } from 'lucide-react';
import { useFavorites } from '../lib/favorites';
import { cn } from '../utils/cn';

export function FavoriteButton({ listingId, className, size = 'md' }: { listingId: string; className?: string; size?: 'sm' | 'md' }) {
  const { isFavorite, toggle } = useFavorites();
  const saved = isFavorite(listingId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? 'Ka saar kaydsan' : 'Kaydi'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(listingId);
      }}
      className={cn(
        'grid place-items-center rounded-full bg-white/95 text-ink shadow-[0_4px_14px_-6px_rgba(20,30,25,0.4)] ring-1 ring-black/5 backdrop-blur transition hover:scale-105 active:scale-95',
        size === 'md' ? 'size-10' : 'size-9',
        className,
      )}
    >
      <Heart className={cn('size-[18px] transition', saved ? 'fill-red-500 text-red-500 pop' : 'text-ink')} aria-hidden />
    </button>
  );
}
