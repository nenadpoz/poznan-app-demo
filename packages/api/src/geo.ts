/**
 * Predlozi adrese iz Photon-a (OpenStreetMap, photon.komoot.io): besplatno, bez ključa, radi i na webu i na telefonu.
 * Ne ide kroz Supabase jer ne čita ni ne menja podatke aplikacije. Prednost imaju rezultati oko Novog Sada.
 * `lang=default` daje lokalne nazive (ćirilica, pa latinica), a ne engleske po jeziku telefona („Beocin Municipality“).
 */
import { addressSuggestions, chooseLocation, GEO_HOME, geoTarget, nearestTo, parseAddressQuery, parseGeocode, parseNominatim, type AddressSuggestion, type LatLng, type PhotonFeature } from '@poznan/shared';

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

/*
 * Lokacija posla za mapu: Nominatim (OpenStreetMap), jer bolje od Photon-a nalazi sela upisana bez kvačica
 * („Krcedin“) i ume da traži samo naseljena mesta. Pravila servisa: najviše 1 upit u sekundi i oznaka aplikacije.
 */
const NOMINATIM = 'https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=rs&';
let lastCall = 0;
async function nominatim(params: string): Promise<LatLng[]> {
  const wait = lastCall + 1100 - Date.now();
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastCall = Date.now();
  const res = await fetch(NOMINATIM + params, { headers: { Accept: 'application/json', 'User-Agent': 'poznan-app/1.0 (interna aplikacija)' } });
  if (!res.ok) throw new Error(`Pretraga lokacije nije uspela (${res.status})`);
  return parseNominatim(await res.json());
}

/**
 * Lokacija za adresu i mesto posla: prvo mesto (najbliže Novom Sadu od istoimenih), pa ulica i broj u tom mestu.
 * Ulica koja se ne nađe ili je daleko od mesta → pin na mesto (`precise: false`). Ništa → null. Greška mreže se baca dalje.
 */
export async function geocodeJob(address: string | null | undefined, city: string | null | undefined): Promise<{ point: LatLng; precise: boolean } | null> {
  const t = geoTarget(address, city);
  if (!t) return null;
  const enc = encodeURIComponent;
  const place = t.place ? nearestTo(await nominatim(`limit=10&featureType=settlement&q=${enc(t.place)}`), GEO_HOME) : null;
  const street = t.street
    ? nearestTo(await nominatim(t.place ? `limit=5&street=${enc(t.street)}&city=${enc(t.place)}` : `limit=5&q=${enc(t.street)}`), place ?? GEO_HOME)
    : null;
  return chooseLocation(street, place);
}
