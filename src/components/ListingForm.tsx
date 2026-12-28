import { getPosition } from '../lib/location';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { ImagePlus, LocateFixed, Trash2, X, Info, Star } from 'lucide-react';
import { Button, Field, Input, Select, Textarea } from './ui';
import { MapView, type MapHandle } from './MapView';
import { useToast } from '../lib/toast';
import { createListing, updateListing } from '../lib/api';
import { ACTIVE_CITY, MAX_PHOTOS, MAX_PHOTO_BYTES } from '../lib/config';
import { AMENITIES, CATEGORY_LABEL, CATEGORY_ORDER, NEIGHBORHOODS } from '../lib/constants';
import { friendlyError } from '../lib/format';
import { preparePhoto } from '../lib/image';
import { collectNativePhotos, hasNativePhotoPicker, hasPendingNativePhotos, pickNativePhotos } from '../lib/nativePhotos';
import type { Amenity, Category, Listing, ListingInput, ListingType, Profile } from '../lib/types';
import { cn } from '../utils/cn';
import { PropertyImage } from './PropertyImage';

interface Props {
  actor: Profile;
  initial?: Listing | null;
  onSaved: (listing: Listing) => void;
  onCancel?: () => void;
}

type Errors = Partial<Record<'title' | 'price' | 'size' | 'neighborhood' | 'description' | 'photos' | 'bedrooms' | 'bathrooms', string>>;

/** Let the picker show every image; undecodable files get a Somali toast, never a crash. */
const ACCEPT = 'image/*';
const MAX_PHOTO_MB = Math.round(MAX_PHOTO_BYTES / (1024 * 1024));

/** Draft of a NEW listing, so a WebView reload (e.g. after the photo picker) loses nothing typed. */
const DRAFT_KEY = 'guri-listing-draft-v1';

interface Draft {
  listingType: ListingType;
  category: Category;
  neighborhood: string;
  title: string;
  price: string;
  sizeM2: string;
  bedrooms: string;
  bathrooms: string;
  parkingInfo: string;
  amenities: Amenity[];
  description: string;
  pos: [number, number];
  /** Photos cannot be persisted; remember they existed so we can say so honestly. */
  hadPhotos: number;
}

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if (!d || typeof d.title !== 'string' || !Array.isArray(d.pos) || d.pos.length !== 2) return null;
    return d as Draft;
  } catch {
    return null;
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* storage unavailable */
  }
}

interface NewPhoto {
  key: string;
  file: File;
  preview: string;
}

export function ListingForm({ actor, initial, onSaved, onCancel }: Props) {
  const toast = useToast();
  const isEdit = Boolean(initial);
  // Restore a saved draft for a new listing (survives WebView reload after photo picker).
  const [draft] = useState<Draft | null>(() => (initial ? null : loadDraft()));
  const [listingType, setListingType] = useState<ListingType>(initial?.listingType ?? draft?.listingType ?? 'rent');
  const [category, setCategory] = useState<Category>(initial?.category ?? draft?.category ?? 'house');
  const [neighborhood, setNeighborhood] = useState(initial?.neighborhood ?? draft?.neighborhood ?? NEIGHBORHOODS[0]);
  const [title, setTitle] = useState(initial?.title ?? draft?.title ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : (draft?.price ?? ''));
  const [sizeM2, setSizeM2] = useState(initial ? String(initial.sizeM2) : (draft?.sizeM2 ?? ''));
  const [bedrooms, setBedrooms] = useState(initial ? String(initial.bedrooms) : (draft?.bedrooms ?? '1'));
  const [bathrooms, setBathrooms] = useState(initial ? String(initial.bathrooms) : (draft?.bathrooms ?? '1'));
  const [parkingInfo, setParkingInfo] = useState(initial?.parkingInfo ?? draft?.parkingInfo ?? '');
  const [amenities, setAmenities] = useState<Amenity[]>(initial?.amenities ?? draft?.amenities ?? []);
  const [description, setDescription] = useState(initial?.description ?? draft?.description ?? '');
  const [pos, setPos] = useState<[number, number]>(
    initial
      ? [initial.latitude, initial.longitude]
      : draft
        ? draft.pos
        : [ACTIVE_CITY.center[0], ACTIVE_CITY.center[1]],
  );
  const draftRestored = Boolean(draft && (draft.title || draft.price || draft.description || draft.hadPhotos));
  const initialPos = useRef<[number, number]>(pos).current;
  const [existing] = useState(initial?.photos ?? []);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<NewPhoto[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [processing, setProcessing] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [locating, setLocating] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const mapRef = useRef<MapHandle | null>(null);

  const keptExisting = existing.filter((p) => !removedIds.includes(p.id));
  const photoCount = keptExisting.length + newPhotos.length;
  const isLand = category === 'land';

  // Preview URLs are revoked only when the form unmounts (or the photo is removed).
  const newPhotosRef = useRef<NewPhoto[]>([]);
  newPhotosRef.current = newPhotos;
  useEffect(() => () => newPhotosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  const removeNewPhoto = (key: string) => {
    setNewPhotos((list) => {
      const gone = list.find((x) => x.key === key);
      if (gone) URL.revokeObjectURL(gone.preview);
      return list.filter((x) => x.key !== key);
    });
  };

  // Persist the draft (new listings only) on every change.
  useEffect(() => {
    if (isEdit) return;
    const t = window.setTimeout(() => {
      try {
        const d: Draft = {
          listingType, category, neighborhood, title, price, sizeM2, bedrooms, bathrooms,
          parkingInfo, amenities, description, pos, hadPhotos: newPhotos.length,
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      } catch {
        /* storage full/unavailable — form still works in memory */
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [isEdit, listingType, category, neighborhood, title, price, sizeM2, bedrooms, bathrooms, parkingInfo, amenities, description, pos, newPhotos.length]);

  /**
   * Downscale each picked photo to a light JPEG BEFORE preview/state, one at
   * a time. A full-resolution original in an <img> can OOM-kill the Android
   * WebView renderer (white screen); a ~1600px preview cannot. Any failure
   * is a Somali toast — the form and everything typed stay intact.
   */
  const addFiles = async (list: FileList | File[]) => {
    const incoming = Array.from(list);
    let room = MAX_PHOTOS - photoCount;
    if (incoming.length > room) toast.show(`Ugu badnaan ${MAX_PHOTOS} sawir ayaad soo geli kartaa.`, 'error');
    for (const file of incoming) {
      if (room <= 0) break;
      if (file.type && !file.type.startsWith('image/')) {
        toast.show(`"${file.name}" sawir ma aha.`, 'error');
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        toast.show(`"${file.name}" waa ka weyn ${MAX_PHOTO_MB}MB.`, 'error');
        continue;
      }
      setProcessing((n) => n + 1);
      try {
        const prepared = await preparePhoto(file);
        const photo: NewPhoto = {
          key: `${prepared.name}-${prepared.size}-${Math.random().toString(36).slice(2, 7)}`,
          file: prepared,
          preview: URL.createObjectURL(prepared),
        };
        setNewPhotos((prev) => [...prev, photo]);
        setErrors((e) => ({ ...e, photos: undefined }));
        room -= 1;
      } catch (err) {
        console.error('[GURI] photo prepare failed:', err);
        toast.show('Sawirka lama furi karin, mid kale dooro.', 'error');
      } finally {
        setProcessing((n) => Math.max(0, n - 1));
      }
    }
  };

  /**
   * APK path: Android picks + downscales natively and returns light JPEGs,
   * so the WebView never decodes a full-resolution photo (white screen on
   * low-RAM phones). Files arrive ready — no preparePhoto decode here.
   */
  const addNativePhotos = async (resume = false) => {
    const room = MAX_PHOTOS - photoCount;
    if (!resume && room <= 0) {
      toast.show(`Ugu badnaan ${MAX_PHOTOS} sawir ayaad soo geli kartaa.`, 'error');
      return;
    }
    setProcessing((n) => n + 1);
    try {
      const files = await (resume ? collectNativePhotos() : pickNativePhotos(room));
      if (!files.length) return; // user cancelled — form unchanged
      const photos: NewPhoto[] = files.slice(0, room).map((file) => ({
        key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: URL.createObjectURL(file),
      }));
      setNewPhotos((prev) => [...prev, ...photos]);
      setErrors((e) => ({ ...e, photos: undefined }));
    } catch (err) {
      console.error('[GURI] native photo pick failed:', err);
      toast.show(err instanceof Error ? err.message : 'Sawirka lama furi karin, mid kale dooro.', 'error');
    } finally {
      setProcessing((n) => Math.max(0, n - 1));
    }
  };

  // Android may have restarted the app while the gallery was open.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || isEdit) return;
    resumed.current = true;
    if (hasPendingNativePhotos()) void addNativePhotos(true);
  }, []);

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files);
  };

  const toggleAmenity = (key: Amenity) =>
    setAmenities((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      toast.show('App-kaagu ma taageero goobta.', 'error');
      return;
    }
    setLocating(true);
    getPosition(
      (p) => {
        const next: [number, number] = [p.coords.latitude, p.coords.longitude];
        setLocating(false);
        if (next[0] < 8 || next[0] > 11 || next[1] < 44 || next[1] > 47) {
          toast.show('Goobtaadu ma ahan Burco. Fadlan dhig pin-ka map-ka gacanta.', 'error');
          return;
        }
        setPos(next);
        mapRef.current?.flyTo(next[0], next[1], 16);
      },
      () => {
        setLocating(false);
        toast.show('Goobta lama heli karo. Fadlan dhig pin-ka map-ka gacanta.', 'error');
      },
    );
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (title.trim().length < 5) e.title = 'Cinwaanku waa inuu ahaadaa ugu yaraan 5 xaraf.';
    const p = Number(price);
    if (!price || !Number.isFinite(p) || p <= 0) e.price = 'Geli qiime sax ah oo USD ah.';
    const s = Number(sizeM2);
    if (!sizeM2 || !Number.isFinite(s) || s <= 0) e.size = 'Geli baaxadda m² (ugu yaraan 1).';
    const b = Number(bedrooms);
    if (!Number.isInteger(b) || b < 0 || b > 50) e.bedrooms = 'Qolalka waa inay noqdaan 0–50.';
    const ba = Number(bathrooms);
    if (!Number.isInteger(ba) || ba < 0 || ba > 50) e.bathrooms = 'Musqulaha waa inay noqdaan 0–50.';
    if (!neighborhood) e.neighborhood = 'Dooro xaafad.';
    if (description.trim().length < 20) e.description = 'Sharaxaadda waa inay ahaataa ugu yaraan 20 xaraf.';
    if (!isEdit && photoCount === 0) e.photos = 'Ugu yaraan hal sawir ayaa loo baahan yahay.';
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) {
      toast.show('Fadlan hagaaji khaladaadka foomka.', 'error');
      document.getElementById('form-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const input: ListingInput = {
      title,
      description,
      listingType,
      category,
      price: Number(price),
      neighborhood,
      latitude: Number(pos[0].toFixed(6)),
      longitude: Number(pos[1].toFixed(6)),
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      sizeM2: Number(sizeM2),
      parkingInfo,
      amenities,
    };
    setSubmitting(true);
    try {
      if (initial) {
        const saved = await updateListing(
          initial.id,
          input,
          { newFiles: newPhotos.map((p) => p.file), removedPhotoIds: removedIds },
          actor,
        );
        toast.show('Isbeddelka waa la keydiyay. Hantidu waxay dib u gashay xaqiijin haddii ay tahay mid la daabacay.', 'success');
        onSaved(saved);
      } else {
        const saved = await createListing(input, newPhotos.map((p) => p.file), actor);
        clearDraft();
        toast.show('Hantidaada waa la soo gudbiyay. Admin ayaa xaqiijin doona.', 'success');
        onSaved(saved);
      }
    } catch (err) {
      const withListing = err as Error & { listing?: Listing };
      if (withListing.listing) {
        toast.show(withListing.message, 'error');
        onSaved(withListing.listing);
      } else {
        toast.show(friendlyError(err), 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldError = (k: keyof Errors) => errors[k] ?? null;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6 pb-40 md:pb-10" id="form-top">
      {draftRestored ? (
        <div className="flex gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-700 ring-1 ring-brand-100" role="status">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="leading-relaxed">
            Qoraalkaagii hore waa la soo celiyay.
            {draft && draft.hadPhotos > 0
              ? ' Sawirradii waa in aad dib u doorataa — sawirro lama keydin karo.'
              : ''}
          </p>
        </div>
      ) : null}
      {isEdit ? (
        <div className="flex gap-3 rounded-2xl bg-gold-soft/70 p-4 text-sm text-gold-deep ring-1 ring-[#f1dfb5]">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="leading-relaxed">
            Haddii aad wax beddesho hanti la daabacay, waxay dib u gashaa xaqiijin admin ah ka hor intaysan dib u soo muuqan.
          </p>
        </div>
      ) : null}

      {/* ---------- type & category */}
      <section className="card space-y-5 p-5 md:p-6">
        <h3 className="text-base font-semibold">Macluumaadka aasaasiga ah</h3>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <span className="label">Nooca hantida</span>
            <div role="radiogroup" className="grid grid-cols-2 gap-2">
              {(['rent', 'sale'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={listingType === t}
                  onClick={() => setListingType(t)}
                  className={cn(
                    'h-11 rounded-xl border text-sm font-semibold transition',
                    listingType === t ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink hover:border-brand-200',
                  )}
                >
                  {t === 'rent' ? 'Kiro' : 'Iib'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Qaybta</span>
            <div role="radiogroup" className="flex flex-wrap gap-2">
              {CATEGORY_ORDER.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    'h-11 rounded-xl border px-3.5 text-sm font-medium transition',
                    category === c ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-200',
                  )}
                >
                  {CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Cinwaanka" htmlFor="f-title" error={fieldError('title')} hint="Tusaale: Guri casri ah oo 4 qol leh">
            <Input id="f-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Cinwaanka hantida" />
          </Field>
          <Field label="Xaafadda Burco" htmlFor="f-area" error={fieldError('neighborhood')}>
            <Select id="f-area" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)}>
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </Select>
          </Field>
          <Field label={listingType === 'rent' ? 'Qiimaha (USD / bil)' : 'Qiimaha (USD)'} htmlFor="f-price" error={fieldError('price')}>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">$</span>
              <Input id="f-price" inputMode="numeric" type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="pl-8" placeholder={listingType === 'rent' ? '350' : '18000'} />
            </div>
          </Field>
          <Field label="Baaxadda m²" htmlFor="f-size" error={fieldError('size')}>
            <Input id="f-size" inputMode="numeric" type="number" min={1} value={sizeM2} onChange={(e) => setSizeM2(e.target.value)} placeholder="150" />
          </Field>
          {!isLand ? (
            <>
              <Field label="Qolalka" htmlFor="f-beds" error={fieldError('bedrooms')}>
                <Input id="f-beds" type="number" min={0} max={50} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} />
              </Field>
              <Field label="Musqulaha" htmlFor="f-baths" error={fieldError('bathrooms')}>
                <Input id="f-baths" type="number" min={0} max={50} value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} />
              </Field>
            </>
          ) : null}
          <Field label="Baarkin" htmlFor="f-park" hint="Tusaale: Baarkin gaar ah oo 2 gaari" className={isLand ? 'md:col-span-2' : undefined}>
            <Input id="f-park" value={parkingInfo} maxLength={120} onChange={(e) => setParkingInfo(e.target.value)} placeholder="Ma jiro / Baarkin gaar ah" />
          </Field>
        </div>
      </section>

      {/* ---------- amenities & description */}
      <section className="card space-y-5 p-5 md:p-6">
        <div>
          <h3 className="text-base font-semibold">Adeegyada</h3>
          <p className="text-sm text-muted">Dooro waxa hantidu leedahay.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AMENITIES.map((a) => {
            const on = amenities.includes(a.key);
            return (
              <button
                key={a.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggleAmenity(a.key)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition',
                  on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-muted hover:border-brand-200 hover:text-ink',
                )}
              >
                <a.icon className="size-[18px] shrink-0" aria-hidden />
                <span className="truncate">{a.label}</span>
              </button>
            );
          })}
        </div>
        <Field label="Sharaxaadda" htmlFor="f-desc" error={fieldError('description')} hint={`${description.length}/4000`}>
          <Textarea id="f-desc" rows={5} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ku qor sharaxaad cad oo ku saabsan hantida, goobta iyo adeegyada..." />
        </Field>
      </section>

      {/* ---------- photos */}
      <section className="card space-y-5 p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold">Sawirrada hantida</h3>
            <p className="text-sm text-muted">Ilaa {MAX_PHOTOS} sawir · sawirka ugu horreeya ayaa cover noqonaya</p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{photoCount}/{MAX_PHOTOS}</span>
        </div>

        <label
          onClick={(e) => {
            if (hasNativePhotoPicker()) {
              e.preventDefault();
              if (processing === 0) void addNativePhotos();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition',
            dragOver ? 'border-brand-500 bg-brand-50' : 'border-brand-200 bg-brand-50/40 hover:border-brand-400 hover:bg-brand-50/70',
          )}
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
            <ImagePlus className="size-6" aria-hidden />
          </span>
          <span className="text-sm font-semibold">
            {processing > 0 ? 'Sawirka waa la diyaarinayaa…' : 'Riix si aad sawirro u soo geliso'}
          </span>
          <span className="text-xs text-muted">ama jiid oo daa halkan · ilaa {MAX_PHOTO_MB}MB sawir kasta</span>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            multiple
            disabled={processing > 0}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files?.length) void addFiles(e.target.files);
              e.target.value = '';
            }}
            aria-label="Soo geli sawirrada hantida"
          />
        </label>
        {errors.photos ? <p className="text-xs font-medium text-red-600" role="alert">{errors.photos}</p> : null}

        {keptExisting.length + newPhotos.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {keptExisting.map((p, i) => (
              <li key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-line">
                <PropertyImage src={p.url} alt={`Sawir ${i + 1}`} className="h-full w-full" />
                {i === 0 ? <CoverTag /> : null}
                <button
                  type="button"
                  onClick={() => setRemovedIds((ids) => [...ids, p.id])}
                  aria-label="Ka saar sawirkan"
                  className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white/95 text-red-600 shadow-sm"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
            {newPhotos.map((p, i) => (
              <li key={p.key} className="group relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-brand-200">
                <img
                  src={p.preview}
                  alt={`Sawir cusub ${i + 1}`}
                  decoding="async"
                  onError={() => {
                    removeNewPhoto(p.key);
                    toast.show('Sawirka lama furi karin, mid kale dooro.', 'error');
                  }}
                  className="h-full w-full object-cover"
                />
                {keptExisting.length === 0 && i === 0 ? <CoverTag /> : null}
                <span className="absolute bottom-2 left-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-semibold text-white">Cusub</span>
                <button
                  type="button"
                  onClick={() => removeNewPhoto(p.key)}
                  aria-label="Ka saar sawirkan"
                  className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white/95 text-red-600 shadow-sm"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* ---------- location */}
      <section className="card space-y-4 p-5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">Goobta hantida ee map-ka</h3>
            <p className="text-sm text-muted">Riix map-ka ama jiid pin-ka si aad u dhigto goobta saxda ah ee Burco.</p>
          </div>
          <Button variant="outline" size="sm" icon={LocateFixed} loading={locating} onClick={useMyLocation}>
            Isticmaal goobtayda
          </Button>
        </div>
        <div className="relative h-72 overflow-hidden rounded-2xl ring-1 ring-line md:h-80">
          <MapView
            ref={mapRef}
            className="h-full w-full"
            clustered={false}
            pin={pos}
            onPinChange={(lat, lng) => setPos([lat, lng])}
            initialCenter={initialPos}
            initialZoom={15}
          />
        </div>
        <p className="font-mono text-xs text-muted">
          {pos[0].toFixed(5)}, {pos[1].toFixed(5)}
        </p>
      </section>

      <div className="sticky bottom-[88px] z-[1100] -mx-4 flex items-center justify-end gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:bottom-0 md:mx-0 md:rounded-2xl md:border md:px-5 md:shadow-card">
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel} disabled={submitting}>
            Jooji
          </Button>
        ) : null}
        <Button type="submit" size="lg" loading={submitting} disabled={processing > 0} icon={Star} className="min-w-[200px]">
          {isEdit ? 'Keydi isbeddelka' : 'Soo gudbi xaqiijin'}
        </Button>
      </div>
    </form>
  );
}

function CoverTag() {
  return (
    <span className="absolute left-2 top-2 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink shadow-sm">
      Cover
    </span>
  );
}
