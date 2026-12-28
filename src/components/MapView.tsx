import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import L from 'leaflet';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import { ACTIVE_CITY } from '../lib/config';
import { formatMarkerPrice } from '../lib/format';
import type { Listing } from '../lib/types';

export type MapLayer = 'street' | 'satellite';

export interface MapHandle {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fitListings: () => void;
}

interface MapViewProps {
  listings?: Listing[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  layer?: MapLayer;
  userLocation?: [number, number] | null;
  /** Draggable location pin (used by the listing form). */
  pin?: [number, number] | null;
  onPinChange?: (lat: number, lng: number) => void;
  clustered?: boolean;
  initialCenter?: [number, number];
  initialZoom?: number;
  className?: string;
  /** Show a single centred marker instead of price pins (e.g. detail page). */
  homeMarker?: [number, number] | null;
}

// Tile providers. OpenStreetMap's own tile server (tile.openstreetmap.org) answers
// embedded/sandboxed frames with HTTP 403, and CARTO's free basemap now draws an
// "API KEY REQUIRED" watermark, so both are avoided. Esri's public basemaps need no key
// and load in the preview. Attribution is shown on every map.
const TILES: Record<MapLayer, { url: string; attribution: string; maxZoom: number; subdomains?: string }> = {
  street: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Basemap &copy; Esri, HERE, Garmin, OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
  },
};

export const MapView = forwardRef<MapHandle, MapViewProps>(function MapView(
  {
    listings = [],
    selectedId,
    onSelect,
    layer = 'street',
    userLocation,
    pin,
    onPinChange,
    clustered = true,
    initialCenter = ACTIVE_CITY.center,
    initialZoom = 14,
    className,
    homeMarker,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const clusterRef = useRef<MarkerClusterGroup | null>(null);
  const plainRef = useRef<L.LayerGroup | null>(null);
  const meRef = useRef<L.Marker | null>(null);
  const pinRef = useRef<L.Marker | null>(null);
  const homeRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  const onPinChangeRef = useRef(onPinChange);
  onSelectRef.current = onSelect;
  onPinChangeRef.current = onPinChange;

  // ---- create map once (initial view is read from refs so later prop changes don't rebuild the map)
  const initRef = useRef({ center: initialCenter, zoom: initialZoom });
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
    }).setView(initRef.current.center, initRef.current.zoom);
    mapRef.current = map;
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onPinChangeRef.current) onPinChangeRef.current(e.latlng.lat, e.latlng.lng);
      else onSelectRef.current?.(null);
    });
    const t = window.setTimeout(() => map.invalidateSize(), 60);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', onResize);
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      clusterRef.current = null;
      plainRef.current = null;
      meRef.current = null;
      pinRef.current = null;
      homeRef.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (lat, lng, zoom) => mapRef.current?.flyTo([lat, lng], zoom ?? Math.max(mapRef.current.getZoom(), 15), { duration: 0.8 }),
      zoomIn: () => mapRef.current?.zoomIn(),
      zoomOut: () => mapRef.current?.zoomOut(),
      fitListings: () => {
        const map = mapRef.current;
        if (!map || !listings.length) return;
        map.fitBounds(L.latLngBounds(listings.map((l) => [l.latitude, l.longitude] as [number, number])), { padding: [60, 60], maxZoom: 16 });
      },
    }),
    [listings],
  );

  // ---- tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const cfg = TILES[layer];
    tileRef.current?.remove();
    tileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      maxNativeZoom: Math.min(cfg.maxZoom, 19),
      referrerPolicy: 'strict-origin-when-cross-origin',
    }).addTo(map);
    tileRef.current.setZIndex(0);
  }, [layer]);

  // ---- price pins (clustered)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (clusterRef.current) map.removeLayer(clusterRef.current as unknown as L.Layer);
    plainRef.current?.remove();
    clusterRef.current = null;
    plainRef.current = null;

    const makeMarker = (l: Listing) => {
      const active = l.id === selectedId;
      const icon = L.divIcon({
        className: 'guri-pin',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `<button type="button" class="${l.listingType === 'rent' ? 'is-rent' : 'is-sale'}${active ? ' is-active' : ''}" aria-label="${escapeHtml(l.title)}, ${escapeHtml(formatMarkerPrice(l))}">${escapeHtml(formatMarkerPrice(l))}</button>`,
      });
      const m = L.marker([l.latitude, l.longitude], { icon, keyboard: false, riseOnHover: true, zIndexOffset: active ? 1000 : 0 });
      m.on('click', (ev: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(ev);
        onSelectRef.current?.(l.id);
      });
      return m;
    };

    if (clustered) {
      const cluster = new MarkerClusterGroup({
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        maxClusterRadius: 46,
        disableClusteringAtZoom: 17,
        iconCreateFunction: (c) =>
          L.divIcon({
            className: 'guri-cluster',
            html: `<div>${c.getChildCount()}</div>`,
            iconSize: [44, 44],
          }),
      });
      listings.forEach((l) => cluster.addLayer(makeMarker(l)));
      map.addLayer(cluster as unknown as L.Layer);
      clusterRef.current = cluster;
    } else {
      const group = L.layerGroup();
      listings.forEach((l) => group.addLayer(makeMarker(l)));
      group.addTo(map);
      plainRef.current = group;
    }
  }, [listings, selectedId, clustered]);

  // ---- user location
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    meRef.current?.remove();
    meRef.current = null;
    if (userLocation) {
      meRef.current = L.marker(userLocation, {
        icon: L.divIcon({ className: 'guri-me', iconSize: [18, 18], iconAnchor: [9, 9], html: '<span></span>' }),
        interactive: false,
        keyboard: false,
      }).addTo(map);
    }
  }, [userLocation]);

  // ---- editable pin (listing form)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!pin) {
      pinRef.current?.remove();
      pinRef.current = null;
      return;
    }
    if (!pinRef.current) {
      pinRef.current = L.marker(pin, {
        draggable: true,
        icon: L.divIcon({ className: 'guri-home', iconSize: [36, 36], iconAnchor: [18, 18], html: '<span>⌂</span>' }),
      }).addTo(map);
      pinRef.current.on('dragend', () => {
        const p = pinRef.current?.getLatLng();
        if (p) onPinChangeRef.current?.(p.lat, p.lng);
      });
    } else {
      pinRef.current.setLatLng(pin);
    }
  }, [pin]);

  // ---- home marker (detail page)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    homeRef.current?.remove();
    homeRef.current = null;
    if (homeMarker) {
      homeRef.current = L.marker(homeMarker, {
        icon: L.divIcon({ className: 'guri-home', iconSize: [36, 36], iconAnchor: [18, 18], html: '<span>⌂</span>' }),
        interactive: false,
      }).addTo(map);
    }
  }, [homeMarker]);

  return (
    <div
      ref={containerRef}
      className={className}
      role="application"
      aria-label="Khariidadda hantida ee Burco"
      style={{ width: '100%', height: '100%' }}
    />
  );
});

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

export { TILES };
