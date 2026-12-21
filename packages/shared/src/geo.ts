/**
 * Mapa aktivnih poslova (zahtev 21. dec 2026.): upit za pretragu adrese, granice prikaza i razdaljina.
 * Adresa se traži preko OpenStreetMap (Photon, isti servis kao predlozi adrese) samo na dugme, jedna po jedna.
 */
export interface LatLng { lat: number; lng: number }

/** Centar Srbije, za mapu bez ijedne lokacije. */
export const SERBIA_CENTER: LatLng = { lat: 44.0165, lng: 21.0059 };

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
