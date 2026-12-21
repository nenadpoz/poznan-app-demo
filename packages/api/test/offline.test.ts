import { describe, expect, it } from 'vitest';
import type { PoznanApi } from '../src/api';
import { createOfflineApi, isNetworkError, type OutboxItem } from '../src/offline';

/** Lažni server: klijenti, promet i komentari u memoriji; `down` simulira pad mreže, `reject` grešku baze. */
function fakeServer() {
  const rows: Record<string, Record<string, unknown>[]> = { clients: [], transactions: [], comments: [] };
  const s = { down: false, reject: null as string | null, calls: 0, rows };
  const net = () => { s.calls++; if (s.down) throw new TypeError('Network request failed'); };
  const crud = (t: string) => ({
    list: async () => { net(); return rows[t]!; },
    get: async (id: string) => { net(); return rows[t]!.find(r => r.id === id) ?? null; },
    create: async (i: Record<string, unknown>) => {
      net();
      if (s.reject) throw Object.assign(new Error(s.reject), { code: 'P0001' });
      if (rows[t]!.some(r => r.id === i.id)) throw Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' });
      const r = { ...i }; rows[t]!.push(r); return r;
    },
    update: async (id: string, p: Record<string, unknown>) => { net(); const r = rows[t]!.find(x => x.id === id)!; Object.assign(r, p); return r; },
    remove: async (id: string) => { net(); rows[t] = rows[t]!.filter(r => r.id !== id); },
    createMany: async (is: Record<string, unknown>[]) => { net(); rows[t]!.push(...is); return is; },
  });
  const api = {
    clients: crud('clients'), suppliers: crud('x'), jobs: crud('x'), tasks: crud('x'), transactions: crud('transactions'),
    ownerContributions: crud('x'), transfers: crud('x'),
    comments: { list: async () => rows.comments!, add: async (target: string, targetId: string, text: string, parentId: string | null, extra?: { id?: string; clientAt?: string }) => { net(); const r = { id: extra?.id, target, targetId, text, parentId, clientAt: extra?.clientAt }; rows.comments!.push(r); return r; }, remove: async () => undefined },
  } as unknown as PoznanApi;
  return { s, api };
}
function setup(online = true) {
  const { s, api } = fakeServer();
  let saved: OutboxItem[] = [];
  const net = { online };
  const local: string[] = [];
  const off = createOfflineApi(api, {
    store: { load: async () => saved, save: async q => { saved = q; } },
    isOnline: () => net.online, onLocal: (ns, op, e) => local.push(`${ns}:${op}:${String(e.id)}`), userId: () => 'u1',
  });
  return { s, off, net, local, saved: () => saved };
}

describe('offline red izmena', () => {
  it('online: šalje odmah, id se pravi na uređaju', async () => {
    const { s, off } = setup();
    const c = await off.api.clients.create({ name: 'Pera' } as never);
    expect(c.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(s.rows.clients).toHaveLength(1);
    expect(off.items()).toHaveLength(0);
  });

  it('bez mreže: red na uređaju, prikaz odmah, slanje redom kad se mreža vrati', async () => {
    const { s, off, net, local, saved } = setup(false);
    const c = await off.api.clients.create({ name: 'Mika' } as never);
    await off.api.clients.update(c.id, { phone: '064' } as never);
    await off.api.comments.add('job', c.id, 'Zvati sutra');
    expect(s.calls).toBe(0);
    expect(off.items().map(i => i.op)).toEqual(['create', 'update', 'comment']);
    expect(saved()).toHaveLength(3);
    expect(local).toEqual([`clients:create:${c.id}`, `clients:update:${c.id}`, expect.stringMatching(/^comments:create:/)]);
    expect((c as unknown as { createdBy: string }).createdBy).toBe('u1');

    net.online = true;
    expect(await off.flush()).toEqual({ sent: 3, failed: 0 });
    expect(s.rows.clients).toEqual([expect.objectContaining({ id: c.id, name: 'Mika', phone: '064' })]);
    expect(s.rows.comments![0]).toMatchObject({ targetId: c.id, text: 'Zvati sutra' });
    expect(s.rows.comments![0]!.clientAt).toBeTruthy();
    expect(off.items()).toHaveLength(0);
  });

  it('mreža pukne usred slanja: ostatak čeka, ništa se ne gubi ni ne duplira', async () => {
    const { s, off, net } = setup();
    s.down = true;
    await off.api.transactions.create({ amount: 1 } as never); // pad mreže → red
    expect(off.items()).toHaveLength(1);
    await off.api.transactions.create({ amount: 2 } as never); // ima reda → u red, da se sačuva redosled
    expect(await off.flush()).toEqual({ sent: 0, failed: 0 });
    s.down = false;
    // isti unos poslat dvaput (npr. odgovor se izgubio): računa se kao poslat
    const first = off.items()[0]!;
    s.rows.transactions!.push({ ...(first.payload as Record<string, unknown>) });
    expect(await off.flush()).toEqual({ sent: 2, failed: 0 });
    expect(s.rows.transactions!.map(r => r.amount)).toEqual([1, 2]);
    net.online = true;
  });

  it('greška baze: izmena ostaje u neuspelim sa porukom, ostale idu dalje; može da se odbaci', async () => {
    const { s, off, net } = setup(false);
    await off.api.clients.create({ name: 'Loš' } as never);
    await off.api.transactions.createMany([{ amount: 5 }, { amount: 6 }] as never);
    net.online = true; s.reject = 'Ime je obavezno';
    expect(await off.flush()).toEqual({ sent: 1, failed: 1 });
    expect(off.items()).toEqual([expect.objectContaining({ op: 'create', error: 'Ime je obavezno' })]);
    expect(s.rows.transactions).toHaveLength(2);
    await off.discard(off.items()[0]!.key);
    expect(off.items()).toHaveLength(0);
  });

  it('radnja koja traži internet: razumljiva poruka bez mreže', async () => {
    const { s, api } = fakeServer();
    (api as unknown as Record<string, unknown>).invoices = { issue: async () => { s.calls++; throw new TypeError('Network request failed'); } };
    (api as unknown as Record<string, unknown>).auth = { onChange: () => () => undefined };
    let down = 0;
    const off = createOfflineApi(api, { store: { load: async () => [], save: async () => undefined }, isOnline: () => true, onNetworkError: () => { down++; } });
    await expect(off.api.invoices.issue('job_line' as never, 'x', {} as never)).rejects.toThrow('Nema interneta');
    expect(down).toBe(1);
    expect(typeof off.api.auth.onChange(() => undefined)).toBe('function');
  });

  it('prepoznaje grešku mreže', () => {
    expect(isNetworkError(new TypeError('Network request failed'))).toBe(true);
    expect(isNetworkError(new Error('TypeError: Failed to fetch'))).toBe(true);
    expect(isNetworkError(new Error('new row violates row-level security policy'))).toBe(false);
  });
});
