/** Fakture: samo prihod preko firme, sa klijentom. Keš nikad. */

export interface InvoiceableTx {
  type: 'prihod' | 'trosak';
  companyId: string | null;
  clientId: string | null;
}

export const canInvoice = (t: InvoiceableTx) => t.type === 'prihod' && !!t.companyId && !!t.clientId;

/**
 * Faktura posla se nudi samo dok je posao „Čeka uplatu“, i to samo za stavke preko firme.
 * Direktno „Završeno“ ne nudi fakturu.
 */
export const canInvoiceJobLine = (jobStatus: string, line: { companyId: string | null }) => jobStatus === 'uplata' && !!line.companyId;

/** Prefiks broja fakture iz naziva firme, bez reči „Poznan“: „Poznan Drill“ → „DR“. */
export function invoicePrefix(companyName: string): string {
  const word = companyName.split(/\s+/).filter(w => w && !/^poznan$/i.test(w))[0] ?? companyName;
  return word.slice(0, 2).toUpperCase();
}

/** Broj fakture: `DR-2026-007`. `seq` dolazi iz baze (RPC `next_invoice_no`), ovde je samo format. */
export const formatInvoiceNo = (prefix: string, year: number, seq: number) => `${prefix}-${year}-${String(seq).padStart(3, '0')}`;

/** Napomena na fakturi paušalca. */
export const PAUSAL_NOTE = 'Obveznik nije u sistemu PDV-a (čl. 33 Zakona o PDV-u).';

/** Firma koja na fakturi obračunava PDV (preduzetnik u PDV-u i DOO); paušal i preduzetnik van PDV-a imaju napomenu. */
export const invoiceInVat = (form: string) => form === 'pdv' || form === 'doo';

/** Opšta stopa PDV-a u Srbiji. */
export const VAT_RATE = 20;

/**
 * Iznosi na fakturi. `amount` je ukupno za plaćanje (kako je upisano na poslu). Za firmu u PDV-u deli se na
 * osnovicu i PDV (osnovica = ukupno / 1,2, zaokruženo na dinar); inače je osnovica cela suma, bez PDV-a, uz napomenu.
 */
export function invoiceTotals(amount: number, form: string): { base: number; vat: number; total: number; vatRate: number; note: string | null } {
  const total = Math.round(amount);
  if (!invoiceInVat(form)) return { base: total, vat: 0, total, vatRate: 0, note: PAUSAL_NOTE };
  const base = Math.round(total / (1 + VAT_RATE / 100));
  return { base, vat: total - base, total, vatRate: VAT_RATE, note: null };
}

/** Mesto iz adrese firme („Bulevar 12, 11000 Beograd“ → „Beograd“): poslednji deo posle zareza, bez poštanskog broja. */
export function placeFromAddress(address: string | null | undefined): string {
  const last = (address ?? '').split(',').map(s => s.trim()).filter(Boolean).pop() ?? '';
  return last.replace(/^\d{5}\s+/, '');
}

/** Podrazumevani rok plaćanja: datum prometa + `days` dana (ISO datum). */
export function invoiceDueDate(serviceDate: string, days = 8): string {
  const d = new Date(`${serviceDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Broj računa se ispisuje kao „160-0000000123456-78“ ako je upisan bez crtica (18 cifara). */
export function formatBankAccount(acc: string | null | undefined): string {
  const d = (acc ?? '').replace(/\D/g, '');
  return d.length === 18 ? `${d.slice(0, 3)}-${d.slice(3, 16)}-${d.slice(16)}` : (acc ?? '').trim();
}
