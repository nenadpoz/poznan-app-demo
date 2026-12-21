import { describe, expect, it } from 'vitest';
import { distanceKm, geoBounds, geoQuery, parseGeocode } from '../src/geo';
import { jobSchema } from '../src/schemas';

describe('mapa poslova', () => {
  it('upit za adresu', () => {
    expect(geoQuery('Kralja Petra 5', 'Šabac')).toBe('Kralja Petra 5, Šabac, Srbija');
    expect(geoQuery('Bulevar 1, 11000 Beograd', 'Beograd')).toBe('Bulevar 1, 11000 Beograd, Srbija');
    expect(geoQuery(null, ' Valjevo ')).toBe('Valjevo, Srbija');
    expect(geoQuery(' ', null)).toBeNull();
  });
  it('odgovor pretrage', () => {
    expect(parseGeocode([{ lat: '44.75', lon: '19.69' }])).toEqual({ lat: 44.75, lng: 19.69 });
    expect(parseGeocode({ type: 'FeatureCollection', features: [{ geometry: { coordinates: [19.84, 45.25] } }] })).toEqual({ lat: 45.25, lng: 19.84 });
    expect(parseGeocode({ features: [] })).toBeNull();
    expect(parseGeocode([])).toBeNull();
    expect(parseGeocode({ error: 'x' })).toBeNull();
    expect(parseGeocode([{ lat: 'x', lon: '1' }])).toBeNull();
  });
  it('razdaljina i granice', () => {
    expect(distanceKm({ lat: 44.787, lng: 20.457 }, { lat: 44.755, lng: 19.694 })).toBeCloseTo(60.3, 0);
    expect(geoBounds([])).toBeNull();
    expect(geoBounds([{ lat: 44, lng: 20 }, { lat: 45, lng: 19 }])).toEqual([[43.99, 18.99], [45.01, 20.01]]);
  });
  it('lokacija posla: obe koordinate ili nijedna', () => {
    const base = { clientId: '00000000-0000-4000-8000-000000000001', startDate: null, status: 'proces' as const };
    expect(jobSchema.safeParse({ ...base, lat: 44.7, lng: 19.6 }).success).toBe(true);
    expect(jobSchema.safeParse({ ...base, lat: 44.7, lng: null }).success).toBe(false);
    expect(jobSchema.safeParse({ ...base, lat: 95, lng: 19 }).success).toBe(false);
    expect(jobSchema.safeParse(base).success).toBe(true);
  });
});
