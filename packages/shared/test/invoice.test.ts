import { describe, expect, it } from 'vitest';
import { formatBankAccount, invoiceDueDate, invoiceInVat, invoiceTotals, PAUSAL_NOTE, placeFromAddress } from '../src/invoice';

describe('faktura', () => {
  it('paušal: bez PDV-a, sa napomenom', () => {
    expect(invoiceTotals(117200, 'pausal')).toEqual({ base: 117200, vat: 0, total: 117200, vatRate: 0, note: PAUSAL_NOTE });
    expect(invoiceTotals(5000.4, 'van_pdv').total).toBe(5000);
  });
  it('u PDV-u: osnovica i PDV daju ukupno', () => {
    const t = invoiceTotals(120000, 'pdv');
    expect(t).toMatchObject({ base: 100000, vat: 20000, total: 120000, vatRate: 20, note: null });
    const u = invoiceTotals(99999, 'doo');
    expect(u.base + u.vat).toBe(99999);
    expect(invoiceInVat('doo')).toBe(true);
    expect(invoiceInVat('pausal')).toBe(false);
  });
  it('mesto iz adrese', () => {
    expect(placeFromAddress('Bulevar 12, 11000 Beograd')).toBe('Beograd');
    expect(placeFromAddress('Novi Sad')).toBe('Novi Sad');
    expect(placeFromAddress(null)).toBe('');
  });
  it('rok plaćanja', () => {
    expect(invoiceDueDate('2026-12-28')).toBe('2027-01-05');
    expect(invoiceDueDate('2026-12-21', 15)).toBe('2027-01-05');
  });
  it('broj računa', () => {
    expect(formatBankAccount('160000000012345678')).toBe('160-0000000123456-78');
    expect(formatBankAccount('160-123-45')).toBe('160-123-45');
    expect(formatBankAccount(null)).toBe('');
  });
});
