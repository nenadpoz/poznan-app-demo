import { describe, expect, it } from 'vitest';
import { foldSearch, searchMatch } from '../src/search';

describe('globalna pretraga', () => {
  it('bez kvačica i velikih slova', () => {
    expect(searchMatch('ilic', ['Marko Ilić'])).toBe(true);
    expect(searchMatch('ĐORĐE', ['Djordje Pavlović'])).toBe(true);
    expect(searchMatch('sabac', [null, 'Šabac'])).toBe(true);
  });
  it('sve reči moraju da postoje, u bilo kom polju', () => {
    expect(searchMatch('marko sabac', ['Marko Ilić', 'Šabac'])).toBe(true);
    expect(searchMatch('marko beograd', ['Marko Ilić', 'Šabac'])).toBe(false);
  });
  it('iznos sa tačkama i bez', () => {
    expect(searchMatch('117.200', [117200])).toBe(true);
    expect(searchMatch('117200', ['117.200 RSD'])).toBe(true);
    expect(searchMatch('1.234.567', [1234567])).toBe(true);
    expect(foldSearch('Bunar 40 m')).toBe('bunar 40 m');
  });
  it('prazan upit ne vraća ništa', () => {
    expect(searchMatch('  ', ['bilo šta'])).toBe(false);
    expect(searchMatch('x', [null, undefined, ''])).toBe(false);
  });
  it('broj fakture i telefon', () => {
    expect(searchMatch('dr-2026-001', ['DR-2026-001'])).toBe(true);
    expect(searchMatch('064 123', ['0641234567'])).toBe(true); // telefon i sa razmacima
    expect(searchMatch('0641234', ['064 1234 567'.replace(/\s/g, '')])).toBe(true);
  });
});
