/** Poslovi: status, početak, naplata, „Čeka uplatu“, podsetnici. */
import type { JobStatus } from './constants';

export interface JobLike {
  id: string;
  status: JobStatus;
  startDate: string | null;
  startTime: string | null; // HH:MM, opciono
}

/** Podrazumevani status novog posla: budući početak je „Na čekanju“, inače „U procesu“. */
export const defaultJobStatus = (startDate: string | null, todayIso: string): JobStatus =>
  startDate && startDate > todayIso ? 'cekanje' : 'proces';

/** Posao je počeo kad prođe datum početka; ako je upisano vreme, tek kad dođe to vreme tog dana. */
export function hasStarted(job: Pick<JobLike, 'startDate' | 'startTime'>, todayIso: string, nowHHMM: string): boolean {
  if (!job.startDate || job.startDate > todayIso) return false;
  if (job.startDate < todayIso || !job.startTime) return true;
  return nowHHMM >= job.startTime;
}

/** Ključ za „već pitan“: menja se ako se promeni datum ili vreme početka, pa se pita ponovo. */
export const startPromptKey = (job: Pick<JobLike, 'startDate' | 'startTime'>) => `${job.startDate ?? ''}${job.startTime ?? ''}`;

/**
 * Posao za koji treba pitati „Posao je počeo, prebaci u U procesu?“.
 * `asked` je mapa jobId → startPromptKey za korisnika (pita se jednom po nalogu).
 */
export function nextStartPrompt<J extends JobLike>(jobs: J[], asked: Record<string, string>, todayIso: string, nowHHMM: string): J | undefined {
  return jobs
    .filter(j => j.status === 'cekanje' && hasStarted(j, todayIso, nowHHMM) && asked[j.id] !== startPromptKey(j))
    .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''))[0];
}

/** Redosled liste poslova: u procesu, na čekanju, čeka uplatu, pa završeni; unutar grupe po početku. */
const ORDER: Record<JobStatus, number> = { proces: 0, cekanje: 1, uplata: 2, zavrseno: 3 };
export function sortJobs<J extends JobLike>(jobs: J[]): J[] {
  return [...jobs].sort((a, b) => ORDER[a.status] - ORDER[b.status] || (a.startDate ?? '9999').localeCompare(b.startDate ?? '9999'));
}

/** Stavka naplate: keš (companyId = null) ili firma, sa iznosom i opisom. */
export interface PaymentLine {
  companyId: string | null;
  amount: number;
  description: string;
}

export type PaymentError = { kind: 'empty' } | { kind: 'amount'; companyId: string | null } | { kind: 'duplicate'; companyId: string | null };

/** Proverava naplatu: bar jedna stavka, svaki iznos > 0, svaka firma (ili keš) najviše jednom. */
export function validatePayment(lines: PaymentLine[]): PaymentError | null {
  if (!lines.length) return { kind: 'empty' };
  const seen = new Set<string>();
  for (const l of lines) {
    if (!(l.amount > 0)) return { kind: 'amount', companyId: l.companyId };
    const k = l.companyId ?? 'kes';
    if (seen.has(k)) return { kind: 'duplicate', companyId: l.companyId };
    seen.add(k);
  }
  return null;
}

export const paymentTotal = (lines: Pick<PaymentLine, 'amount'>[]) => lines.reduce((s, l) => s + l.amount, 0);

/** Opis naplate na kartici: „Drill 100.000 · Trans 10.000 · keš 200.000“. */
export function paymentSummary(lines: PaymentLine[], companyShortName: (id: string) => string, fmt: (n: number) => string): string {
  return lines.map(l => `${l.companyId ? companyShortName(l.companyId) : 'keš'} ${fmt(l.amount)}`).join(' · ');
}

/** Dozvoljeni prelazi statusa posla. „Završeno“ uvek ide preko naplate (ili „bez naplate“). */
export function canMoveJob(from: JobStatus, to: JobStatus): boolean {
  if (from === to) return false;
  if (from === 'zavrseno') return to === 'proces' || to === 'cekanje'; // vraćanje iz arhive
  return true;
}

export interface Reminder {
  at: string; // ISO datum i vreme
  to: 'me' | 'both';
  note: string;
  firedAt: string | null;
}

/** Podsetnici za uplatu koji su dospeli, a nisu poslati. */
export const dueReminders = <R extends Reminder>(list: R[], nowIso: string) => list.filter(r => !r.firedAt && r.at <= nowIso);

/**
 * Novac posla (zahtev 21. nov 2026.): dogovorena cena po metru × metri = ukupna cena; uplaćeno su prihodi vezani
 * za posao (kapara i ostale uplate), preračunati u valutu cene (unos u toj valuti tačno kako je unet, ostalo po kursu);
 * dug = ukupna cena − uplaćeno. Bez cene ili metara ukupna cena i dug nisu poznati (null).
 */
export interface JobPrice { pricePerMeter: number | null; meters: number | null; priceCurrency: 'RSD' | 'EUR' | 'USD' }
export function jobMoney(
  j: JobPrice,
  payments: { type?: string; amount: number; currency: 'RSD' | 'EUR' | 'USD'; amountOriginal: number }[],
  rate: (c: 'RSD' | 'EUR' | 'USD') => number | undefined,
) {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const cur = j.priceCurrency;
  const rc = rate(cur) ?? (cur === 'RSD' ? 1 : undefined);
  const paid = r2(payments.filter(p => !p.type || p.type === 'prihod')
    .reduce((s, p) => s + (p.currency === cur ? p.amountOriginal : rc ? p.amount / rc : 0), 0));
  const total = j.pricePerMeter != null && j.meters != null ? r2(j.pricePerMeter * j.meters) : null;
  return { currency: cur, perMeter: j.pricePerMeter, meters: j.meters, total, paid, left: total === null ? null : r2(total - paid) };
}

/** Filter liste poslova po statusu: aktivni (sve osim završenih) ili jedan status. */
export const JOB_FILTERS = [['aktivni', 'Aktivni'], ['cekanje', 'Na čekanju'], ['proces', 'U procesu'], ['uplata', 'Čeka uplatu'], ['zavrseno', 'Završeno']] as const;
export type JobFilter = (typeof JOB_FILTERS)[number][0];
export const jobInFilter = (status: string, f: JobFilter) => (f === 'aktivni' ? status !== 'zavrseno' : status === f);

/** Broj dana između dva ISO datuma (`to` − `from`), po kalendaru. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to.slice(0, 10)}T12:00:00Z`) - Date.parse(`${from.slice(0, 10)}T12:00:00Z`)) / 86_400_000);

export interface DebtJob { jobId: string; amount: number; since: string; days: number; invoiceNos: string[] }
export interface Debtor { clientId: string; total: number; days: number; jobs: DebtJob[] }

/**
 * „Ko nam duguje“: poslovi koji čekaju uplatu, po klijentu. Dug posla je zbir očekivanih stavki (RSD), a čeka se od
 * dana kad je prva stavka upisana. Klijenti su poređani po tome koliko dugo čekamo, pa po iznosu.
 */
export function debtors(
  jobs: { id: string; clientId: string; status: string }[],
  pending: { jobId: string; amount: number; createdAt: string; invoiceNo: string | null }[],
  today: string,
): Debtor[] {
  const byClient = new Map<string, Debtor>();
  for (const j of jobs) {
    if (j.status !== 'uplata') continue;
    const items = pending.filter(p => p.jobId === j.id);
    if (!items.length) continue;
    const since = items.map(p => p.createdAt.slice(0, 10)).sort()[0]!;
    const dj: DebtJob = {
      jobId: j.id, amount: items.reduce((s, p) => s + p.amount, 0), since, days: Math.max(0, daysBetween(since, today)),
      invoiceNos: items.map(p => p.invoiceNo).filter((n): n is string => !!n),
    };
    const d = byClient.get(j.clientId) ?? { clientId: j.clientId, total: 0, days: 0, jobs: [] };
    d.total += dj.amount; d.days = Math.max(d.days, dj.days); d.jobs.push(dj);
    byClient.set(j.clientId, d);
  }
  for (const d of byClient.values()) d.jobs.sort((a, b) => b.days - a.days || b.amount - a.amount);
  return [...byClient.values()].sort((a, b) => b.days - a.days || b.total - a.total);
}
