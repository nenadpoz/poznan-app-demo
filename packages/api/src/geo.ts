/**
 * Predlozi adrese iz Photon-a (OpenStreetMap, photon.komoot.io): besplatno, bez ključa, radi i na webu i na telefonu.
 * Ne ide kroz Supabase jer ne čita ni ne menja podatke aplikacije. Prednost imaju rezultati oko Novog Sada.
 * `lang=default` daje lokalne nazive (ćirilica, pa latinica), a ne engleske po jeziku telefona („Beocin Municipality“).
 */
import { addressSuggestions, parseAddressQuery, parseGeocode, type AddressSuggestion, type LatLng, type PhotonFeature } from '@poznan/shared';

const PHOTON = 'https://photon.komoot.io/api/';
const NEAR = { lat: 45.25, lon: 19.84 }; // Novi Sad

/** Predlozi za upisan tekst (najmanje 3 slova). Uz ulicu dodaje broj kuće koji je upisan. */
export async function searchAddress(input: string, opts: { signal?: AbortSignal; max?: number } = {}): Promise<AddressSuggestion[]> {
  const { query, number } = parseAddressQuery(input);
  if (query.replace(/[^\p{L}]/gu, '').length < 3) return [];
  const url = `${PHOTON}?q=${encodeURIComponent(query)}&limit=15&lang=default&lat=${NEAR.lat}&lon=${NEAR.lon}`;
  const res = await fetch(url, { signal: opts.signal, headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const json = (await res.json()) as { features?: PhotonFeature[] };
  return addressSuggestions(json.features ?? [], number, opts.max);
}

/** Tačka za adresu (lokacija posla na mapi): prvi rezultat ili null. Greška mreže se baca dalje. */
export async function geocodeAddress(query: string): Promise<LatLng | null> {
  const res = await fetch(`${PHOTON}?q=${encodeURIComponent(query)}&limit=1&lang=default&lat=${NEAR.lat}&lon=${NEAR.lon}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Pretraga adrese nije uspela (${res.status})`);
  return parseGeocode(await res.json());
}
