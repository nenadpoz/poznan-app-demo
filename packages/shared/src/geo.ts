/**
 * Mapa aktivnih poslova (zahtev 21. dec 2026.): upit za pretragu adrese, granice prikaza i razdaljina.
 * Lokacija se traži preko OpenStreetMap (Nominatim): prvo mesto, pa ulica i broj. Ako se ulica ne nađe (ili je
 * nađena predaleko od mesta), pin ide na mesto. Od više mesta istog imena (Rakovac, Popovica…) bira se najbliže Novom Sadu.
 */
export interface LatLng { lat: number; lng: number }

/** Centar Srbije, za mapu bez ijedne lokacije. */
export const SERBIA_CENTER: LatLng = { lat: 44.0165, lng: 21.0059 };

/** Novi Sad: odatle se radi, pa je od više mesta istog imena verovatno ono najbliže. */
export const GEO_HOME: LatLng = { lat: 45.2551, lng: 19.8451 };
/** Ulica nađena dalje od ovoliko km od mesta je verovatno pogrešna (ista ulica u drugom gradu): tada pin ide na mesto. */
export const GEO_STREET_MAX_KM = 15;

/** Šta se traži za posao: ulica i broj, i mesto. „Ulica 3, Rakovac“ bez mesta → mesto je deo posle zareza. Poštanski broj se uklanja. */
export function geoTarget(address: string | null | undefined, city: string | null | undefined): { street: string | null; place: string | null } | null {
  const clean = (x: string | null | undefined) => (x ?? '').replace(/\b\d{5}\b/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '') || null;
  let street = clean(address), place = clean(city);
  if (street && !place && street.includes(',')) {
    const parts = street.split(',').map(x => x.trim()).filter(Boolean);
    place = parts.pop() ?? null; street = parts.join(', ') || null;
  }
  if (street && place && street.toLowerCase().endsWith(place.toLowerCase())) street = street.slice(0, -place.length).replace(/[\s,]+$/, '') || null;
  if (street && !/\p{L}/u.test(street)) street = null;
  return street || place ? { street, place } : null;
}

/** Svi rezultati Nominatim pretrage kao tačke (neispravni se preskaču). */
export function parseNominatim(json: unknown): LatLng[] {
  if (!Array.isArray(json)) return [];
  return json.map(r => ({ lat: Number((r as { lat?: unknown })?.lat), lng: Number((r as { lon?: unknown })?.lon) }))
    .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180);
}

/** Tačka najbliža zadatoj (ili null kad nema nijedne). */
export function nearestTo(points: readonly LatLng[], ref: LatLng): LatLng | null {
  let best: LatLng | null = null, d = Infinity;
  for (const p of points) { const x = distanceKm(p, ref); if (x < d) { d = x; best = p; } }
  return best;
}

/** Konačna lokacija: ulica ako je nađena i blizu mesta (tačno), inače mesto (približno), inače null. */
export function chooseLocation(street: LatLng | null, place: LatLng | null): { point: LatLng; precise: boolean } | null {
  if (street && (!place || distanceKm(street, place) <= GEO_STREET_MAX_KM)) return { point: street, precise: true };
  return place ? { point: place, precise: false } : null;
}

/** Tekst za pretragu adrese: adresa i mesto posla (ili klijenta), uz „Srbija“; bez ijednog podatka null. */
export function geoQuery(address: string | null | undefined, city: string | null | undefined): string | null {
  const a = address?.trim(), c = city?.trim();
  if (!a && !c) return null;
  const parts = [a, c && !(a ?? '').toLowerCase().includes(c.toLowerCase()) ? c : null].filter(Boolean);
  return `${parts.join(', ')}, Srbija`;
}

/** Prvi rezultat pretrage kao tačka: Photon (GeoJSON, [dužina, širina]) ili Nominatim (niz sa lat/lon); ništa ili neispravno → null. */
export function parseGeocode(json: unknown): LatLng | null {
  const f = (json as { features?: { geometry?: { coordinates?: unknown[] } }[] } | null)?.features?.[0];
  const r = Array.isArray(json) ? json[0] : null;
  const [lng, lat] = f ? [Number(f.geometry?.coordinates?.[0]), Number(f.geometry?.coordinates?.[1])] : [Number(r?.lon), Number(r?.lat)];
  return (f || r) && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Razdaljina u km (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/** Granice prikaza [[jug, zapad], [sever, istok]] sa malim okvirom; bez tačaka null. */
export function geoBounds(points: readonly LatLng[]): [[number, number], [number, number]] | null {
  if (!points.length) return null;
  const lats = points.map(p => p.lat), lngs = points.map(p => p.lng);
  const pad = 0.01;
  return [[Math.min(...lats) - pad, Math.min(...lngs) - pad], [Math.max(...lats) + pad, Math.max(...lngs) + pad]];
}

/**
 * Redosled pinova na mapi: po datumu početka bušenja (pa vremenu); poslovi bez datuma na kraju. Broj pina je mesto u ovom redu (od 1).
 */
export function mapOrder<T extends { id: string; startDate?: string | null; startTime?: string | null }>(jobs: readonly T[]): (T & { no: number })[] {
  const key = (j: T) => [j.startDate ? '0' + j.startDate : '1', j.startTime ? '0' + j.startTime : '1', j.id].join('|');
  return [...jobs].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)).map((j, i) => ({ ...j, no: i + 1 }));
}
