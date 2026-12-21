import { describe, expect, it } from 'vitest';
import { chooseLocation, mapOrder, distanceKm, GEO_HOME, geoBounds, geoQuery, geoTarget, nearestTo, parseGeocode, parseNominatim } from '../src/geo';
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
  it('šta se traži: ulica i mesto', () => {
    expect(geoTarget('Futoška 10', 'Novi Sad')).toEqual({ street: 'Futoška 10', place: 'Novi Sad' });
    expect(geoTarget(null, ' Krcedin ')).toEqual({ street: null, place: 'Krcedin' });
    expect(geoTarget('Vojvode Zivojina Misica 3, Rakovac', null)).toEqual({ street: 'Vojvode Zivojina Misica 3', place: 'Rakovac' });
    expect(geoTarget('Bulevar 1, 21000 Novi Sad', 'Novi Sad')).toEqual({ street: 'Bulevar 1', place: 'Novi Sad' });
    expect(geoTarget('Kralja Petra 5', null)).toEqual({ street: 'Kralja Petra 5', place: null });
    expect(geoTarget('21000', 'Novi Sad')).toEqual({ street: null, place: 'Novi Sad' });
    expect(geoTarget(' ', null)).toBeNull();
  });
  it('istoimena mesta: najbliže Novom Sadu', () => {
    const rakovac = parseNominatim([{ lat: '43.211', lon: '20.333' }, { lat: '45.209', lon: '19.768' }, { lat: 'x', lon: '1' }]);
    expect(rakovac).toHaveLength(2);
    expect(nearestTo(rakovac, GEO_HOME)).toEqual({ lat: 45.209, lng: 19.768 });
    expect(nearestTo([], GEO_HOME)).toBeNull();
    expect(parseNominatim({ error: 'x' })).toEqual([]);
  });
  it('ulica ili mesto', () => {
    const place = { lat: 45.209, lng: 19.768 }, near = { lat: 45.203, lng: 19.769 }, far = { lat: 44.75, lng: 19.69 };
    expect(chooseLocation(near, place)).toEqual({ point: near, precise: true });
    expect(chooseLocation(far, place)).toEqual({ point: place, precise: false });
    expect(chooseLocation(null, place)).toEqual({ point: place, precise: false });
    expect(chooseLocation(far, null)).toEqual({ point: far, precise: true });
    expect(chooseLocation(null, null)).toBeNull();
  });
  it('brojevi pinova po datumu početka', () => {
    const r = mapOrder([
      { id: 'a', startDate: null }, { id: 'b', startDate: '2026-12-20', startTime: '10:00' },
      { id: 'c', startDate: '2026-12-20', startTime: '08:00' }, { id: 'd', startDate: '2026-12-01' }, { id: 'e', startDate: '2026-12-20' },
    ]);
    expect(r.map(j => `${j.no}${j.id}`)).toEqual(['1d', '2c', '3b', '4e', '5a']);
    expect(mapOrder([])).toEqual([]);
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
