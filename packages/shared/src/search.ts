/**
 * Globalna pretraga: poređenje bez obzira na velika slova i kvačice (č, ć, š, ž, đ), kao `foldName`.
 * Upit se deli na reči; stavka odgovara kad se svaka reč nađe u bilo kom polju. Iznos se traži i sa tačkama
 * („117.200“) i bez („117200“), jer se razdvajači brišu.
 */
import { foldName } from './voice';

/** Tekst za poređenje: mala slova, bez kvačica, bez razdvajača u brojevima („117.200“ → „117200“). */
export const foldSearch = (v: string) => foldName(v.replace(/(\d)[.,\s](?=\d{3}\b)/g, '$1'));

export function searchMatch(query: string, fields: readonly (string | number | null | undefined)[]): boolean {
  const words = foldSearch(query).split(' ').filter(Boolean);
  if (!words.length) return false;
  const hay = fields.filter(f => f !== null && f !== undefined && f !== '').map(f => foldSearch(String(f))).join(' | ');
  return words.every(w => hay.includes(w));
}

/** Najmanje znakova pre nego što pretraga krene (da prvo slovo ne izbaci sve). */
export const SEARCH_MIN = 2;
