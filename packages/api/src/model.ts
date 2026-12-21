/** Redovi kako ih vide ekrani (camelCase). Adapter prevodi iz/u kolone baze. */
import type {
  Assignee, BusinessForm, ClientKind, PhotoTarget, CommentTarget, CompanyIcon, CompanyPhase, HistoryKind, JobStatus, TaskStatus, TxType, UserId,
} from '@poznan/shared';
import type { AccountKind, Currency, NotificationPrefs } from '@poznan/shared';

interface Base {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Company extends Base {
  name: string; legalName: string | null; shortName: string | null; form: BusinessForm; phase: CompanyPhase; address: string | null; pib: string | null; mb: string | null;
  activity: string | null; founded: string | null; monthlyFee: number | null; notes: string | null; icon: CompanyIcon; logoPath: string | null;
  /** Tekući račun za fakturu. */
  bankAccount: string | null;
}
export interface CompanyHistoryItem extends Base {
  companyId: string; kind: HistoryKind; fromValue: string | null; toValue: string | null;
  changes: { field: string; from: string; to: string }[] | null; effectiveDate: string; note: string | null;
}
export interface Client extends Base {
  kind: ClientKind; name: string; pib: string | null; mb: string | null; contactPerson: string | null;
  city: string | null; address: string | null; phone: string | null; email: string | null; note: string | null;
  /** Saradnik (od njega kupujemo ili radi uslugu); `service` je šta radi ili prodaje. */
  supplier: boolean; service: string | null;
}
/** Saradnik (dobavljač, majstor, prevoznik…); `service` je šta radi ili prodaje. */
export interface Supplier extends Base {
  kind: ClientKind; name: string; service: string | null; pib: string | null; mb: string | null; contactPerson: string | null;
  city: string | null; address: string | null; phone: string | null; email: string | null; note: string | null;
}
/** Slika uz klijenta, saradnika, posao ili zadatak. `url` je privremeni potpisani link (važi sat vremena). */
export interface Photo { id: string; target: PhotoTarget; targetId: string; storagePath: string; url: string; createdAt: string; createdBy: string | null }
export interface Label extends Base { name: string; color: number }
/** Kategorija prometa; unos čuva naziv. */
export interface TxCategory extends Base { type: TxType; name: string; sort: number }
export interface Job extends Base {
  clientId: string; labelId: string | null; assignee: Assignee; startDate: string | null; startTime: string | null;
  /** Kalendar prikazuje poslove; vreme kraja je opciono. */
  endTime: string | null;
  status: JobStatus; endDate: string | null; description: string | null; workAddress: string | null; workCity: string | null;
  paymentComment: string | null;
  /** Dogovorena cena po metru, metri (iskopano) i valuta cene; ukupna cena = cena × metri. */
  pricePerMeter: number | null; meters: number | null; priceCurrency: Currency;
  /** Lokacija na mapi (WGS84), ako je postavljena. */
  lat: number | null; lng: number | null;
}
/** Podsetnik za naplatu posla (baza šalje obaveštenje u izabrano vreme; `audience` me = samo meni, both = obojici). */
export interface JobReminder extends Base { jobId: string; remindAt: string; audience: 'me' | 'both'; note: string | null; firedAt: string | null; createdBy: string }
export interface PendingItem extends Base { jobId: string; companyId: string | null; amount: number; description: string | null; invoiceNo: string | null }
export interface Task extends Base {
  title: string; assignee: Assignee; dueDate: string | null; status: TaskStatus; doneAt: string | null; doneBy: string | null;
  jobId: string | null; note: string | null;
  /** Dokument čiji istek zadatak prati (podsetnik iz Dokumentacije). */
  documentId: string | null;
  /** Podsetnici (ISO); na dan roka u 06:00 stiže i podrazumevani. */
  reminders: string[];
  /** Vreme podsetnika na dan roka (HH:MM); null = po ličnom podešavanju (podrazumevano 06:00). */
  dueTime: string | null;
}
export interface Comment extends Base { target: CommentTarget; targetId: string; parentId: string | null; userId: string; text: string }
export interface Transaction extends Base {
  type: TxType; amount: number; date: string; companyId: string | null; clientId: string | null; jobId: string | null;
  category: string; vat: number; description: string | null; earnedBy: UserId | null; invoiceNo: string | null;
  /** Račun firme ili keš (null kad je trošak platio vlasnik); `amount` je u dinarima, `amountOriginal` u valuti unosa. */
  accountId: string | null; currency: Currency; amountOriginal: number; fxRate: number; createdBy: string | null;
  /** Isplata plate vlasniku (trošak, kategorija „Plata“). */
  salaryTo: UserId | null;
  /** Saradnik kod koga je trošak. */
  supplierId: string | null;
  /** Trošak plaćen iz novčanika vlasnika (uz njega postoji ulog) i id plaćanja iz više izvora. */
  paidBy: UserId | null; splitId: string | null;
  /** Čeka da se doda klijent („Podseti me kasnije“). */
  pendingClient: boolean;
}
/** Ulog vlasnika: sopstveni novac na račun firme ili u keš. `amount` je u dinarima.
 * Ulog uz trošak koji je vlasnik platio nema račun (stanje se ne menja). */
export interface OwnerContribution extends Base {
  owner: UserId; accountId: string | null; amount: number; currency: Currency; amountOriginal: number; fxRate: number;
  date: string; note: string | null; createdBy: string | null;
  /** Ulog nastao uz trošak koji je vlasnik platio (menja se kroz taj trošak). */
  transactionId: string | null;
}
/** Početno stanje po valuti: `openingBalance` u dinarima, `openingEur` i `openingUsd`. */
export interface Account extends Base { kind: AccountKind; companyId: string | null; name: string; openingBalance: number; openingEur: number; openingUsd: number; openingDate: string | null }
/** Stanje po valutama (`rsd`, `eur`, `usd`, kako je uneto); `balance` je sve to u dinarima po današnjem kursu. */
export interface AccountBalance {
  accountId: string; kind: AccountKind; companyId: string | null; name: string; openingBalance: number; balance: number; changedAt: string | null;
  rsd: number; eur: number; usd: number; openingEur: number; openingUsd: number;
}
/** Prenos ili zamena valute: dato `amountOriginal` u `currency`, primljeno `toAmountOriginal` u `toCurrency`. */
export interface Transfer extends Base {
  fromAccountId: string; toAccountId: string; amount: number; currency: Currency; amountOriginal: number; fxRate: number;
  toCurrency: Currency; toAmountOriginal: number;
  date: string; note: string | null; createdBy: string | null;
}
export interface FxRateRow { date: string; eur: number; usd: number | null }
export interface Notification {
  id: string; createdAt: string; fromUser: string | null; type: string;
  /** Na šta se odnosi (dodir otvara tu stavku); `transaction` = prihod ili trošak, `transfer` = prenos, `contribution` = ulog. */
  target: CommentTarget | null; targetId: string | null;
  commentId: string | null; text: string | null; readAt: string | null;
}
export interface Profile { userId: string; slug: UserId; name: string; theme: 'light' | 'dark' | 'system'; barColors: Record<string, number>; notif: NotificationPrefs; currency: Currency; /** Dugme glasovne komande na ekranu (lično, podrazumevano da). */ voiceButton: boolean }
export interface Settings { pausalLimit: number; pdvThreshold: number; warnPct: number; critPct: number; backupEveryDays: number; /** Granice plana (MB) za traku zauzeća. */ dbLimitMb: number; storageLimitMb: number }
/** Trenutno zauzeće: veličina baze i zbir fajlova u skladištu (bajtovi). */
/** Strana na fakturi, kako je bila u trenutku izdavanja. */
export interface InvoiceParty {
  name: string; legal_name?: string | null; kind?: string | null; address: string | null; city?: string | null; pib: string | null; mb: string | null;
  activity?: string | null; bank_account?: string | null; form?: string;
}
/** Izdata faktura (snimak podataka izdavaoca i kupca); `amount` je ukupno za plaćanje u RSD. */
export interface Invoice extends Base {
  invoiceNo: string; companyId: string; clientId: string | null; jobId: string | null; issueDate: string; serviceDate: string; dueDate: string | null;
  place: string | null; description: string; amount: number; seller: InvoiceParty; buyer: InvoiceParty; createdBy: string | null;
}
export interface StorageUsage { dbBytes: number; storageBytes: number; files: number }
export interface AuditEntry { id: number; userId: string | null; table: string; rowId: string | null; action: 'insert' | 'update' | 'delete'; old: unknown; new: unknown; at: string; clientAt: string | null }

/** Dokument iz Dokumentacije; fajlovi su u `DocumentFile`. */
export interface DocumentItem extends Base { name: string; description: string | null; expiresOn: string | null; createdBy: string | null }
/** Fajl dokumenta (PDF, PNG, JPG) u privatnom bucketu „documents“; dokument može imati više fajlova. */
export interface DocumentFile extends Base { documentId: string; name: string; storagePath: string; contentType: string; sizeBytes: number | null; createdBy: string | null }

/** Kolekcija (folder) u Podešavanjima. */
export interface Collection extends Base { name: string; description: string | null; createdBy: string | null }
/** Stavka kolekcije: fajl (PDF, PNG, JPG u bucketu „documents“) ili link (`url`). */
export interface CollectionFile extends Base { collectionId: string; name: string; storagePath: string | null; contentType: string | null; url: string | null; sizeBytes: number | null; createdBy: string | null }
