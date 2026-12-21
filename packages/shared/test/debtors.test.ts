import { describe, expect, it } from 'vitest';
import { daysBetween, debtors } from '../src/jobs';

describe('ko nam duguje', () => {
  const jobs = [
    { id: 'j1', clientId: 'k1', status: 'uplata' },
    { id: 'j2', clientId: 'k1', status: 'uplata' },
    { id: 'j3', clientId: 'k2', status: 'uplata' },
    { id: 'j4', clientId: 'k3', status: 'zavrseno' },
    { id: 'j5', clientId: 'k4', status: 'uplata' }, // bez stavki
  ];
  const pending = [
    { jobId: 'j1', amount: 100000, createdAt: '2026-12-01T10:00:00Z', invoiceNo: 'DR-2026-001' },
    { jobId: 'j1', amount: 20000, createdAt: '2026-12-05T10:00:00Z', invoiceNo: null },
    { jobId: 'j2', amount: 5000, createdAt: '2026-12-20T10:00:00Z', invoiceNo: null },
    { jobId: 'j3', amount: 300000, createdAt: '2026-12-11T10:00:00Z', invoiceNo: 'TR-2026-004' },
    { jobId: 'j4', amount: 999, createdAt: '2026-01-01T10:00:00Z', invoiceNo: null },
  ];
  it('grupiše po klijentu, samo poslove koji čekaju uplatu', () => {
    const d = debtors(jobs, pending, '2026-12-21');
    expect(d.map(x => x.clientId)).toEqual(['k1', 'k2']);
    expect(d[0]).toMatchObject({ total: 125000, days: 20 });
    expect(d[0]!.jobs[0]).toEqual({ jobId: 'j1', amount: 120000, since: '2026-12-01', days: 20, invoiceNos: ['DR-2026-001'] });
    expect(d[1]).toMatchObject({ total: 300000, days: 10 });
  });
  it('isti broj dana: veći dug prvi', () => {
    const d = debtors([{ id: 'a', clientId: 'x', status: 'uplata' }, { id: 'b', clientId: 'y', status: 'uplata' }],
      [{ jobId: 'a', amount: 1, createdAt: '2026-12-21T08:00:00Z', invoiceNo: null }, { jobId: 'b', amount: 2, createdAt: '2026-12-21T08:00:00Z', invoiceNo: null }], '2026-12-21');
    expect(d.map(x => x.clientId)).toEqual(['y', 'x']);
    expect(d[0]!.days).toBe(0);
  });
  it('dani po kalendaru', () => {
    expect(daysBetween('2026-12-28', '2027-01-04')).toBe(7);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });
});
