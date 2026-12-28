import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import type { ListingPhoto } from '../lib/types';
import { PropertyImage } from './PropertyImage';
import { cn } from '../utils/cn';

/** Full-width photo gallery with arrows, dots, counter, thumbnails and keyboard support. */
export function Gallery({ photos, title }: { photos: ListingPhoto[]; title: string }) {
  const [index, setIndex] = useState(0);
  const count = photos.length;

  useEffect(() => {
    setIndex(0);
  }, [photos]);

  const go = (d: number) => setIndex((i) => (i + d + count) % count);

  useEffect(() => {
    if (count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (count === 0) {
    return (
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 bg-brand-50 text-muted md:aspect-[21/8] md:rounded-3xl">
        <ImageOff className="size-8" aria-hidden />
        <span className="text-sm">Sawir ma jiro</span>
      </div>
    );
  }

  return (
    <section aria-label="Sawirrada hantida" className="w-full">
      <div className="group relative aspect-[4/3] w-full overflow-hidden bg-brand-50 sm:aspect-[16/10] md:aspect-[21/9] md:rounded-3xl">
        <PropertyImage key={photos[index].id} src={photos[index].url} alt={`${title} — sawir ${index + 1}`} eager className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/30 to-transparent" aria-hidden />
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Sawirka hore"
              className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-lift transition hover:scale-105 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Sawirka xiga"
              className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-lift transition hover:scale-105 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        ) : null}
        <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          {index + 1} / {count}
        </span>
        {count > 1 ? (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden" role="tablist" aria-label="Dooro sawir">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Sawir ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn('h-1.5 rounded-full bg-white/80 transition-all', i === index ? 'w-6 bg-white' : 'w-1.5')}
              />
            ))}
          </div>
        ) : null}
      </div>
      {count > 1 ? (
        <div className="scrollbar-none mx-auto hidden max-w-7xl gap-3 overflow-x-auto px-8 pt-4 md:flex">
          {photos.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Sawir ${i + 1}`}
              className={cn(
                'relative h-20 w-28 shrink-0 overflow-hidden rounded-xl ring-2 transition',
                i === index ? 'ring-brand-600' : 'ring-transparent opacity-75 hover:opacity-100',
              )}
            >
              <PropertyImage src={p.url} alt="" className="h-full w-full" />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
