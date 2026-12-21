/**
 * Offline rad (zahtev 21. dec 2026.): izmene bez mreže idu u red na uređaju i šalju se kad se mreža vrati.
 *
 * - Obuhvata unos, izmenu i brisanje: klijenti, saradnici, poslovi, zadaci, promet (i dvostruki unos),
 *   ulozi vlasnika, prenosi, i komentare. Ostalo (naplata posla, faktura, slike, dokumenti, podešavanja) traži mrežu.
 * - Nov zapis dobija id na uređaju, pa red i lista na ekranu koriste isti id; ponovno slanje istog unosa
 *   (duplikat) se računa kao poslato.
 * - Vreme nastanka izmene (`clientAt`) ide u audit, ne vreme slanja.
 * - Redosled se čuva; izmena koju baza odbije (pravila, dozvole) ostaje u listi neuspelih sa porukom.
 */
import type { PoznanApi } from './api';

export const OFFLINE_NS = ['clients', 'suppliers', 'jobs', 'tasks', 'transactions', 'ownerContributions', 'transfers'] as const;
export type OfflineNs = (typeof OFFLINE_NS)[number];
type Op = 'create' | 'update' | 'remove' | 'createMany' | 'comment';

export interface OutboxItem {
  key: string; ns: OfflineNs | 'comments'; op: Op; entityId: string;
  payload?: Record<string, unknown> | Record<string, unknown>[];
  /** Komentar: na šta se odnosi. */
  args?: unknown[];
  at: string; error?: string;
}
export interface OutboxStore { load(): Promise<OutboxItem[]>; save(items: OutboxItem[]): Promise<void> }
export interface OfflineOptions {
  store: OutboxStore;
  /** Da li uređaj misli da ima mrežu (NetInfo). */
  isOnline: () => boolean;
  /** Red se promenio (broj na čekanju, neuspele). */
  onChange?: (items: OutboxItem[]) => void;
  /** Izmena je urađena lokalno: ekran treba odmah da je prikaže (keš). */
  onLocal?: (ns: OfflineNs | 'comments', op: 'create' | 'update' | 'remove', entity: Record<string, unknown>) => void;
  /** Server nije dostupan (greška mreže). */
  onNetworkError?: () => void;
  userId?: () => string | null;
}

/** Greška mreže (nema interneta, server nedostupan), za razliku od greške baze. */
export const isNetworkError = (e: unknown) =>
  /network request failed|failed to fetch|fetch failed|network ?error|load failed|timed? ?out|aborted|nema interneta/i.test(e instanceof Error ? e.message : String(e ?? ''));
/** Poruka za radnju koja traži internet (naplata, faktura, slike…), umesto tehničke greške. */
export const OFFLINE_MESSAGE = 'Nema interneta: ova radnja traži internet. Pokušaj kad se mreža vrati.';
/** Duplikat ključa: zapis je već stigao (ponovno slanje istog unosa). */
const isDuplicate = (e: unknown) => /23505|duplicate key/i.test(`${(e as { code?: string })?.code ?? ''} ${e instanceof Error ? e.message : ''}`);

const newId = () => (globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
  const r = (Math.random() * 16) | 0;
  return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
}));

export interface OfflineApi { api: PoznanApi; flush(): Promise<{ sent: number; failed: number }>; items(): OutboxItem[]; ready: Promise<void>; discard(key: string): Promise<void> }

export function createOfflineApi(base: PoznanApi, o: OfflineOptions): OfflineApi {
  let queue: OutboxItem[] = [];
  let flushing: Promise<{ sent: number; failed: number }> | null = null;
  const ready = o.store.load().then(q => { queue = q; o.onChange?.(queue); }).catch(() => undefined);
  const persist = async () => { o.onChange?.(queue); await o.store.save(queue); };
  const pending = () => queue.filter(i => !i.error);

  const enqueue = async (item: Omit<OutboxItem, 'key' | 'at'> & { at?: string }) => {
    await ready;
    queue = [...queue, { ...item, key: newId(), at: item.at ?? new Date().toISOString() }];
    await persist();
  };
  /** Online i bez reda na čekanju: šalje odmah; bez mreže (ili kad mreža pukne) ide u red. Dok ima reda, sve ide u red da se sačuva redosled. */
  const run = async <T>(direct: () => Promise<T>, offline: () => Promise<T>): Promise<T> => {
    await ready;
    if (o.isOnline() && !pending().length) {
      try { return await direct(); } catch (e) { if (!isNetworkError(e)) throw e; o.onNetworkError?.(); }
    }
    return offline();
  };
  const stamp = (input: Record<string, unknown>, id: string, at: string) => ({
    createdAt: at, updatedAt: at, deletedAt: null, createdBy: o.userId?.() ?? null, updatedBy: o.userId?.() ?? null, ...input, id,
  });

  const b = base as unknown as Record<string, Record<string, (...a: unknown[]) => Promise<unknown>>>;
  // Sve ostale radnje: greška mreže dobija razumljivu poruku i javlja da server nije dostupan
  const api = Object.fromEntries(Object.entries(b).map(([ns, fns]) => [ns, typeof fns === 'object' && fns
    ? Object.fromEntries(Object.entries(fns).map(([k, f]) => [k, typeof f === 'function' && !(ns === 'auth' && k === 'onChange') // onChange vraća odjavu odmah, nije Promise
      ? (...args: unknown[]) => Promise.resolve().then(() => f(...args)).catch((e: unknown) => {
        if (isNetworkError(e)) { o.onNetworkError?.(); throw Object.assign(new Error(OFFLINE_MESSAGE), { code: 'offline', cause: e }); }
        throw e;
      })
      : f]))
    : fns])) as unknown as PoznanApi;
  const w = api as unknown as Record<string, Record<string, unknown>>;
  for (const ns of OFFLINE_NS) {
    const orig = b[ns]!;
    w[ns] = {
      ...orig,
      create: (input: Record<string, unknown>) => {
        const id = (input.id as string | undefined) ?? newId(), at = new Date().toISOString();
        const withId = { ...input, id };
        return run(() => orig.create!(withId), async () => {
          await enqueue({ ns, op: 'create', entityId: id, payload: { ...withId, clientAt: at }, at });
          const e = stamp(withId, id, at); o.onLocal?.(ns, 'create', e); return e;
        });
      },
      update: (id: string, patch: Record<string, unknown>) => run(() => orig.update!(id, patch), async () => {
        const at = new Date().toISOString();
        await enqueue({ ns, op: 'update', entityId: id, payload: { ...patch, clientAt: at }, at });
        const e = { ...patch, id, updatedAt: at }; o.onLocal?.(ns, 'update', e); return e;
      }),
      remove: (id: string) => run(() => orig.remove!(id), async () => {
        await enqueue({ ns, op: 'remove', entityId: id });
        o.onLocal?.(ns, 'remove', { id });
      }),
      ...(ns === 'transactions' ? {
        createMany: (inputs: Record<string, unknown>[]) => {
          const at = new Date().toISOString();
          const rows = inputs.map(i => ({ ...i, id: (i.id as string | undefined) ?? newId() }));
          return run(() => orig.createMany!(rows), async () => {
            await enqueue({ ns, op: 'createMany', entityId: rows[0]?.id ?? '', payload: rows.map(r => ({ ...r, clientAt: at })), at });
            return rows.map(r => { const e = stamp(r, r.id, at); o.onLocal?.(ns, 'create', e); return e; });
          });
        },
      } : {}),
    };
  }
  const comments = b.comments!;
  w.comments = {
    ...comments,
    add: (target: string, targetId: string, text: string, parentId?: string | null) => {
      const id = newId(), at = new Date().toISOString();
      return run(() => comments.add!(target, targetId, text, parentId, { id }), async () => {
        await enqueue({ ns: 'comments', op: 'comment', entityId: id, args: [target, targetId, text, parentId ?? null], at });
        const e = stamp({ target, targetId, text, parentId: parentId ?? null, editedAt: null }, id, at);
        o.onLocal?.('comments', 'create', e); return e;
      });
    },
  };

  /** Šalje red po redu; staje na prvoj grešci mreže (ostatak čeka sledeći pokušaj). */
  const flush = () => (flushing ??= (async () => {
    await ready;
    let sent = 0, failed = 0;
    try {
      for (const item of pending()) {
        if (!o.isOnline()) break;
        try {
          const ns = b[item.ns]!;
          if (item.op === 'create') await ns.create!(item.payload);
          else if (item.op === 'update') await ns.update!(item.entityId, item.payload);
          else if (item.op === 'remove') await ns.remove!(item.entityId);
          else if (item.op === 'createMany') await ns.createMany!(item.payload);
          else if (item.op === 'comment') await ns.add!(...(item.args ?? []), { id: item.entityId, clientAt: item.at });
          sent++;
          queue = queue.filter(i => i.key !== item.key);
        } catch (e) {
          if (isNetworkError(e)) { o.onNetworkError?.(); break; }
          if (isDuplicate(e)) { sent++; queue = queue.filter(i => i.key !== item.key); }
          else { failed++; queue = queue.map(i => (i.key === item.key ? { ...i, error: e instanceof Error ? e.message : 'Greška' } : i)); }
        }
        await persist();
      }
    } finally { flushing = null; }
    return { sent, failed };
  })());

  const discard = async (key: string) => { queue = queue.filter(i => i.key !== key); await persist(); };
  return { api, flush, items: () => queue, ready, discard };
}
