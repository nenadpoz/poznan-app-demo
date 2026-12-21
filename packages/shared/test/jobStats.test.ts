import { describe, expect, it } from 'vitest';
import { jobStats, type StatJob, type StatTx } from '../src/jobStats';
import { shiftMonth } from '../src/owners';

const job = (p: Partial<StatJob> & { id: string }): StatJob => ({ clientId: 'k1', labelId: 'bunar', status: 'zavrseno', startDate: '2026-12-02', endDate: null, pricePerMeter: 3000, meters: 40, priceCurrency: 'RSD', ...p });
const rate = (c: string) => (c === 'EUR' ? 117 : undefined);

describe('statistika poslova', () => {
  const jobs = [
    job({ id: 'a' }), // 40 m × 3000 = 120.000
    job({ id: 'b', clientId: 'k2', meters: 60, pricePerMeter: 25, priceCurrency: 'EUR', endDate: '2026-12-20', startDate: '2026-11-28' }), // 60 × 25 × 117 = 175.500
    job({ id: 'c', labelId: 'servis', pricePerMeter: null, meters: null }), // bez cene
    job({ id: 'd', status: 'proces' }), // nije izbušen
    job({ id: 'e', startDate: '2026-11-10' }), // drugi mesec
  ];
  const txs: StatTx[] = [
    { type: 'prihod', jobId: 'a', clientId: 'k1', date: '2026-12-05', amount: 100000 },
    { type: 'prihod', jobId: 'e', clientId: 'k1', date: '2026-12-01', amount: 20000 }, // uplata u decembru za novembarski posao
    { type: 'prihod', jobId: 'b', clientId: 'k2', date: '2026-11-30', amount: 50000 }, // kapara u novembru
    { type: 'trosak', jobId: 'a', clientId: null, date: '2026-12-05', amount: 9999 },
    { type: 'prihod', jobId: null, clientId: 'k1', date: '2026-12-05', amount: 7777 },
  ];
  const s = jobStats(jobs, txs, '2026-12', rate);

  it('ukupno za mesec', () => {
    expect(s.jobs).toBe(3);
    expect(s.meters).toBe(100);
    expect(s.agreed).toBe(295500);
    expect(s.perMeter).toBe(2955);
    expect(s.earned).toBe(120000);
  });
  it('po kategoriji', () => {
    const bunar = s.byLabel.find(r => r.labelId === 'bunar')!;
    expect(bunar).toMatchObject({ jobs: 2, meters: 100, earned: 120000, perMeter: 2955 });
    expect(s.byLabel.find(r => r.labelId === 'servis')).toMatchObject({ jobs: 1, meters: 0, perMeter: null, earned: 0 });
  });
  it('najbolji klijenti po naplaćenom', () => {
    expect(s.topClients.map(c => c.clientId)).toEqual(['k1', 'k2']);
    expect(s.topClients[1]).toMatchObject({ earned: 0, agreed: 175500 });
  });
  it('cela godina i pomeranje meseca', () => {
    expect(jobStats(jobs, txs, '2026', rate).earned).toBe(170000);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
});
