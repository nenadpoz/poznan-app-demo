/**
 * Statistika poslova po mesecu (zahtev 21. dec 2026.).
 * - Posao pripada mesecu po datumu završetka (ako ga nema, po datumu početka); broje se samo izbušeni poslovi
 *   (status „Čeka uplatu“ ili „Završeno“).
 * - Metri i dogovorena vrednost (cena po metru × metri, preračunato u RSD po kursu) dolaze od tih poslova;
 *   prosečna cena po metru = dogovorena vrednost / metri (samo poslovi sa cenom i metrima).
 * - Zarada (naplaćeno) su prihodi vezani za bilo koji posao, sa datumom u tom mesecu (iznos u RSD).
 * - Po kategoriji posla i najbolji klijenti (po naplaćenom, pa po dogovorenom).
 */
import type { Currency } from './currency';

export interface StatJob { id: string; clientId: string; labelId: string | null; status: string; startDate: string | null; endDate: string | null; pricePerMeter: number | null; meters: number | null; priceCurrency: Currency }
export interface StatTx { type: string; jobId: string | null; clientId: string | null; date: string; amount: number }
export interface StatRow { jobs: number; meters: number; agreed: number; earned: number; perMeter: number | null }
export interface JobStats extends StatRow { byLabel: (StatRow & { labelId: string | null })[]; topClients: (StatRow & { clientId: string })[] }

const DONE = new Set(['uplata', 'zavrseno']);
const r2 = (n: number) => Math.round(n * 100) / 100;
export const jobMonth = (j: Pick<StatJob, 'startDate' | 'endDate'>) => (j.endDate ?? j.startDate)?.slice(0, 7) ?? null;

/** `period` je „2026-12“ (mesec) ili „2026“ (cela godina). `rate(c)` je kurs valute u RSD. */
export function jobStats(jobs: readonly StatJob[], txs: readonly StatTx[], period: string, rate: (c: Currency) => number | undefined): JobStats {
  const inP = (d: string | null | undefined) => !!d && d.startsWith(period);
  const done = jobs.filter(j => DONE.has(j.status) && inP(jobMonth(j)));
  const jobById = new Map(jobs.map(j => [j.id, j]));
  const pay = txs.filter(t => t.type === 'prihod' && t.jobId && jobById.has(t.jobId) && inP(t.date));

  type Acc = { jobs: number; meters: number; agreed: number; pricedMeters: number; earned: number };
  const empty = (): Acc => ({ jobs: 0, meters: 0, agreed: 0, pricedMeters: 0, earned: 0 });
  const total = empty(), byLabel = new Map<string | null, Acc>(), byClient = new Map<string, Acc>();
  const get = <K>(m: Map<K, Acc>, k: K) => m.get(k) ?? (m.set(k, empty()), m.get(k)!);

  for (const j of done) {
    const r = j.priceCurrency === 'RSD' ? 1 : rate(j.priceCurrency);
    const value = j.pricePerMeter != null && j.meters != null && r ? j.pricePerMeter * j.meters * r : null;
    for (const a of [total, get(byLabel, j.labelId), get(byClient, j.clientId)]) {
      a.jobs++; a.meters += j.meters ?? 0;
      if (value !== null) { a.agreed += value; a.pricedMeters += j.meters!; }
    }
  }
  for (const t of pay) {
    const j = jobById.get(t.jobId!)!;
    for (const a of [total, get(byLabel, j.labelId), get(byClient, j.clientId)]) a.earned += t.amount;
  }
  const row = (a: Acc): StatRow => ({ jobs: a.jobs, meters: r2(a.meters), agreed: r2(a.agreed), earned: r2(a.earned), perMeter: a.pricedMeters ? r2(a.agreed / a.pricedMeters) : null });
  return {
    ...row(total),
    byLabel: [...byLabel].map(([labelId, a]) => ({ labelId, ...row(a) })).sort((a, b) => b.earned - a.earned || b.agreed - a.agreed),
    topClients: [...byClient].map(([clientId, a]) => ({ clientId, ...row(a) })).sort((a, b) => b.earned - a.earned || b.agreed - a.agreed).slice(0, 5),
  };
}

