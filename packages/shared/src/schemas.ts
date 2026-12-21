/** Zod šeme za forme i API. Iste se koriste na mobile i web strani. */
import { z } from 'zod';
import { CURRENCIES } from './currency';
import { BUSINESS_FORMS, CLIENT_KINDS, COMPANY_ICONS, COMPANY_PHASES, JOB_STATUSES, TASK_STATUSES, TX_TYPES, USERS } from './constants';

const keys = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum nije ispravan');
export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Vreme nije ispravno');
const text = (max = 200) => z.string().trim().max(max);
const optText = (max = 200) => text(max).optional().nullable().transform(v => (v ? v : null));
const id = z.string().min(1);

export const userId = z.enum(USERS);
export const assignee = z.enum([...USERS, 'oba']);

export const companySchema = z.object({
  name: text(80).min(1, 'Unesi naziv firme'),
  /** Puno i skraćeno poslovno ime iz APR-a; naziv (name) je kratko ime u aplikaciji. */
  legalName: optText(300),
  shortName: optText(160),
  form: z.enum(keys(BUSINESS_FORMS)),
  founded: isoDate.optional().nullable().or(z.literal('').transform(() => null)),
  /** Mesečni paušal (porez i doprinosi) u RSD, iz rešenja Poreske uprave; menja se kad stigne novo rešenje. */
  monthlyFee: z.number().min(0, 'Iznos ne može biti negativan').max(10_000_000).optional().nullable(),
  pib: optText(9).refine(v => !v || /^\d{9}$/.test(v), 'PIB ima 9 cifara'),
  mb: optText(8).refine(v => !v || /^\d{8}$/.test(v), 'Matični broj ima 8 cifara'),
  activity: optText(120),
  address: optText(160),
  /** Tekući račun (ide na fakturu), npr. 160-0000000123456-78. */
  bankAccount: optText(40),
  icon: z.enum(keys(COMPANY_ICONS)).default('building'),
  logoPath: optText(300),
});
export type CompanyInput = z.infer<typeof companySchema>;

/** Promena faze: uvek sa tačnim datumom i opcionim komentarom. */
export const phaseChangeSchema = z.object({
  companyId: id,
  phase: z.enum(keys(COMPANY_PHASES)),
  date: isoDate,
  comment: optText(500),
});

export const clientSchema = z
  .object({
    kind: z.enum(keys(CLIENT_KINDS)),
    name: text(120).min(1, 'Unesi ime ili naziv'),
    phone: optText(40),
    email: optText(120).refine(v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Email nije ispravan'),
    address: optText(160),
    city: optText(80),
    pib: optText(9),
    mb: optText(8),
    contactPerson: optText(120),
    note: optText(1000),
    /** Saradnik: od njega kupujemo ili radi uslugu za nas (fizičko ili pravno lice). */
    supplier: z.boolean().default(false),
    /** Šta radi ili prodaje (za saradnika), npr. „PVC cevi“, „Iskop bagerom“. */
    service: optText(120),
  })
  .refine(c => c.kind === 'pravno' || (!c.pib && !c.mb), { message: 'PIB i MB su samo za pravna lica', path: ['pib'] });
export type ClientInput = z.infer<typeof clientSchema>;

/** Saradnik: od koga kupujemo materijal ili tražimo uslugu. Nezavisan od klijenata; bira se pri unosu troška. */
export const supplierSchema = z
  .object({
    kind: z.enum(keys(CLIENT_KINDS)),
    name: text(120).min(1, 'Unesi ime ili naziv'),
    /** Šta radi ili prodaje, npr. „PVC cevi“, „Iskop bagerom“. */
    service: optText(120),
    phone: optText(40),
    email: optText(120).refine(v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Email nije ispravan'),
    address: optText(160),
    city: optText(80),
    pib: optText(9),
    mb: optText(8),
    contactPerson: optText(120),
    note: optText(1000),
  })
  .refine(c => c.kind === 'pravno' || (!c.pib && !c.mb), { message: 'PIB i MB su samo za pravna lica', path: ['pib'] });
export type SupplierInput = z.infer<typeof supplierSchema>;

export const jobSchema = z
  .object({
  clientId: id,
  labelId: id.nullable().optional(),
  description: optText(2000),
  workAddress: optText(200), // adresa posla (za navigaciju), može se razlikovati od adrese klijenta
  workCity: optText(100), // mesto posla (naselje), uz adresu posla
  startDate: isoDate.nullable(),
  startTime: hhmm.nullable().optional(),
  endTime: hhmm.nullable().optional(),
  assignee: assignee.default('oba'),
  status: z.enum(keys(JOB_STATUSES)),
  /** Dogovorena cena po metru i broj metara (ukupna cena = cena × metri), u valuti `priceCurrency`. */
  pricePerMeter: z.number().nonnegative('Cena ne može biti negativna').nullable().optional(),
  meters: z.number().nonnegative('Metri ne mogu biti negativni').nullable().optional(),
  priceCurrency: z.enum(CURRENCIES).default('RSD'),
  /** Lokacija posla na mapi (WGS84); obe ili nijedna. */
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  })
  .superRefine((j, ctx) => {
    if (j.endTime && j.startTime && j.endTime <= j.startTime) ctx.addIssue({ code: 'custom', message: 'Kraj mora biti posle početka', path: ['endTime'] });
    if ((j.lat == null) !== (j.lng == null)) ctx.addIssue({ code: 'custom', message: 'Lokacija nije potpuna', path: ['lat'] });
  });
export type JobInput = z.infer<typeof jobSchema>;

export const paymentLineSchema = z.object({
  companyId: id.nullable(), // null = keš
  amount: z.number().positive('Unesi iznos'),
  description: text(200),
});

/** Naplata pri završavanju posla ili prelazu u „Čeka uplatu“. */
export const jobPaymentSchema = z
  .object({
    jobId: id,
    lines: z.array(paymentLineSchema).min(1, 'Izaberi bar jedan način naplate'),
    comment: optText(1000),
  })
  .refine(p => new Set(p.lines.map(l => l.companyId ?? 'kes')).size === p.lines.length, { message: 'Svaka firma samo jednom', path: ['lines'] });

export const reminderSchema = z.object({
  jobId: id,
  at: z.string().datetime({ offset: true }),
  to: z.enum(['me', 'both']),
  note: optText(300),
});

/** Zadatak nema klijenta; opciono je vezan za posao. */
export const taskSchema = z.object({
  title: text(200).min(1, 'Unesi naziv zadatka'),
  note: optText(2000),
  dueDate: isoDate.nullable(),
  assignee: assignee.default('oba'),
  jobId: id.nullable().optional(),
  status: z.enum(keys(TASK_STATUSES)).default('cekanje'),
  /** Podsetnici (datum i vreme, ISO); proveru prema roku i današnjem danu radi taskRemindersError i baza. */
  reminders: z.array(z.string().datetime({ offset: true })).max(10, 'Najviše 10 podsetnika.').default([]),
  /** Vreme podsetnika na dan roka samo za ovaj zadatak; null = po podešavanjima. */
  dueTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Vreme upiši kao 08:00.').nullable().default(null),
  /** Dokument čiji istek zadatak prati (podsetnik iz Dokumentacije). */
  documentId: id.nullable().optional(),
});
export type TaskInput = z.infer<typeof taskSchema>;

export const commentSchema = z.object({
  target: z.enum(['task', 'job', 'company', 'transaction', 'transfer', 'contribution', 'document']),
  targetId: id,
  parentId: id.nullable().optional(), // odgovor na komentar
  text: text(2000).min(1, 'Komentar je prazan'),
});

/**
 * Promet. `accountId` je račun firme ili zaliha keša (odakle novac izlazi ili gde ulazi);
 * firma se izvodi iz računa. Trošak koji je platio vlasnik (`paidBy`) nema račun ni firmu. Iznos se unosi u izabranoj valuti, baza računa dinare po kursu tog dana.
 * `description` je u aplikaciji „Komentar“.
 * Isplata plate (`salaryTo`) je trošak bez klijenta, kategorija „Plata“.
 * `pendingClient`: izabrano „Podseti me kasnije“ pri dodavanju novog klijenta.
 */
const transactionBase = z.object({
  type: z.enum(keys(TX_TYPES)),
  amountOriginal: z.number().positive('Iznos mora biti veći od 0'),
  currency: z.enum(CURRENCIES),
  accountId: id.nullable(),
  date: isoDate,
  clientId: id.nullable().optional(),
  /** Saradnik kod koga je trošak (samo trošak). */
  supplierId: id.nullable().optional(),
  jobId: id.nullable().optional(),
  category: text(60).min(1),
  description: optText(300),
  vat: z.number().min(0).max(100).default(0),
  earnedBy: userId.nullable().optional(),
  salaryTo: userId.nullable().optional(),
  pendingClient: z.boolean().optional(),
  /** Trošak plaćen iz novčanika vlasnika (baza pravi i njegov ulog). */
  paidBy: userId.nullable().optional(),
  /** Zajednički id redova jednog plaćanja iz više izvora. */
  splitId: id.nullable().optional(),
});
export const transactionSchema = transactionBase
  .refine(t => !t.salaryTo || t.type === 'trosak', { message: 'Plata je trošak', path: ['salaryTo'] })
  .refine(t => !t.salaryTo || !t.clientId, { message: 'Plata nema klijenta', path: ['clientId'] })
  .refine(t => !t.supplierId || (t.type === 'trosak' && !t.salaryTo), { message: 'Saradnik je samo uz trošak', path: ['supplierId'] })
  .refine(t => !t.paidBy || (t.type === 'trosak' && !t.salaryTo), { message: 'Vlasnik može da plati samo trošak', path: ['paidBy'] })
  .refine(t => !!t.accountId !== !!t.paidBy, { message: 'Izaberi odakle je plaćeno', path: ['accountId'] });
export type TransactionInput = z.infer<typeof transactionSchema>;

/** Ulog vlasnika: sopstveni novac na račun firme ili u keš. Nije prihod (ne ulazi u limite ni profit). */
export const ownerContributionSchema = z.object({
  owner: userId,
  accountId: id,
  amountOriginal: z.number().positive('Iznos mora biti veći od 0'),
  currency: z.enum(CURRENCIES),
  date: isoDate,
  note: optText(300),
});
export type OwnerContributionInput = z.infer<typeof ownerContributionSchema>;

/** Kategorija prometa (Podešavanja). */
export const txCategorySchema = z.object({
  type: z.enum(keys(TX_TYPES)),
  name: text(60).min(1, 'Unesi naziv kategorije').refine(v => v.toLowerCase() !== 'plata', 'Plata se postavlja isplatom plate'),
  sort: z.number().int().default(50),
});
export type TxCategoryInput = z.infer<typeof txCategorySchema>;

/** Prenos između računa (podizanje ili polaganje keša) ili zamena valute, i na istom računu. */
export const transferSchema = z
  .object({
    fromAccountId: id,
    toAccountId: id,
    amountOriginal: z.number().positive('Iznos mora biti veći od 0'),
    currency: z.enum(CURRENCIES),
    /** Zamena valute: primljena valuta i iznos (bez zamene isto što je dato). */
    toCurrency: z.enum(CURRENCIES).nullish(),
    toAmountOriginal: z.number().positive('Primljeni iznos mora biti veći od 0').nullish(),
    date: isoDate,
    note: optText(300),
  })
  .refine(t => t.fromAccountId !== t.toAccountId || (!!t.toCurrency && t.toCurrency !== t.currency), { message: 'Izaberi dva različita računa ili drugu valutu', path: ['toAccountId'] })
  .refine(t => !t.toCurrency || t.toCurrency === t.currency || !!t.toAmountOriginal, { message: 'Upiši koliko je primljeno', path: ['toAmountOriginal'] });
export type TransferInput = z.infer<typeof transferSchema>;

export const timeWindowSchema = z.object({ from: hhmm, to: hhmm });
export const notificationPrefsSchema = z.object({
  push: z.boolean(),
  email: z.boolean(),
  pushWin: timeWindowSchema,
  emailWin: timeWindowSchema,
});

export const settingsSchema = z
  .object({
    pausalLimit: z.number().int().positive(),
    pdvThreshold: z.number().int().positive(),
    warnPct: z.number().min(1).max(100),
    critPct: z.number().min(1).max(100),
  })
  .refine(s => s.warnPct < s.critPct, { message: 'Upozorenje mora biti pre kritičnog nivoa', path: ['warnPct'] });

/** Glasovna komanda vraća samo predlog forme; čuvanje uvek ide kroz potvrdu korisnika. */
export const voiceDraftSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('transaction'), draft: transactionBase.partial() }),
  z.object({ kind: z.literal('task'), draft: taskSchema.partial() }),
  z.object({ kind: z.literal('job'), draft: jobSchema.innerType().partial() }),
]);

/** Nova lozinka: najmanje 8 karaktera, dva ista unosa (postavljanje, promena i reset). */
export const newPasswordSchema = z
  .object({ password: z.string().min(8, 'Lozinka mora imati najmanje 8 karaktera.').max(72, 'Lozinka je predugačka.'), repeat: z.string() })
  .refine(v => v.password === v.repeat, { message: 'Lozinke se ne poklapaju.', path: ['repeat'] });
/** Kod iz emaila za reset lozinke (6 do 8 cifara). */
export const resetCodeSchema = z.string().trim().regex(/^\d{6,8}$/, 'Kod iz emaila ima 6 do 8 cifara.');

/** Dokument iz Dokumentacije (Podešavanja): naziv, opis i datum isteka; fajl se šalje posebno. */
export const documentSchema = z.object({
  name: text(200).min(1, 'Unesi naziv dokumenta'),
  description: optText(2000),
  expiresOn: isoDate.nullable().default(null),
});
export type DocumentInput = z.infer<typeof documentSchema>;

/** Kolekcija (folder) u Podešavanjima: naziv i opis; fajlovi (PDF, PNG, JPG) se dodaju posebno. */
export const collectionSchema = z.object({
  name: text(100).min(1, 'Unesi naziv kolekcije'),
  description: optText(1000),
});
export type CollectionInput = z.infer<typeof collectionSchema>;
