-- Fakture (zahtev vlasnika 21. dec 2026.): PDF fakture za stavku posla preko firme dok posao čeka uplatu.
-- Faktura pamti podatke izdavaoca i kupca iz trenutka izdavanja (snimak), pa se kasnije otvara ista i kad se firma
-- ili klijent promene. Broj ostaje isti zauvek (invoice_counters, assign_invoice_no); ponovno izdavanje osvežava
-- iznos, opis, datume i mesto (npr. posle „Izmeni iznose“), ali ne i broj ni datum izdavanja.

-- Tekući račun firme ide na fakturu
alter table public.companies add column bank_account text check (bank_account is null or length(bank_account) <= 40);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null unique,
  company_id uuid not null references public.companies (id),
  client_id uuid references public.clients (id),
  job_id uuid references public.jobs (id),
  issue_date date not null default current_date,
  service_date date not null,
  due_date date,
  place text,
  description text not null,
  amount numeric(14,2) not null check (amount > 0), -- RSD, ukupno za plaćanje
  seller jsonb not null,  -- {name, legal_name, address, pib, mb, activity, bank_account, form}
  buyer jsonb not null,   -- {name, kind, address, city, pib, mb}
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  deleted_at timestamptz,
  client_at timestamptz
);
create index on public.invoices (company_id, issue_date desc);
create index on public.invoices (job_id);

alter table public.invoices enable row level security;
-- Čitaju oba vlasnika; upis samo kroz issue_invoice (security definer)
create policy invoices_read on public.invoices for select to authenticated using (public.is_admin());
create trigger touch before update on public.invoices for each row execute function public.touch_row();
create trigger audit after insert or update or delete on public.invoices for each row execute function public.audit_row_change();

-- Izdaje (ili ponovo izdaje) fakturu za prihod (p_kind 'transaction') ili očekivanu stavku posla ('pending').
create or replace function public.issue_invoice(p_kind text, p_id uuid, p_service_date date, p_due_date date, p_place text)
returns public.invoices language plpgsql security definer set search_path = public as $$
declare
  no text; comp uuid; cl uuid; jb uuid; amt numeric; descr text; s jsonb; b jsonb; r public.invoices;
begin
  if not public.is_admin() then raise exception 'Nema pristupa' using errcode = '42501'; end if;
  if p_due_date is not null and p_service_date is not null and p_due_date < p_service_date then
    raise exception 'Rok plaćanja ne može biti pre datuma prometa' using errcode = 'P0001';
  end if;
  no := public.assign_invoice_no(p_kind, p_id);
  if p_kind = 'transaction' then
    select company_id, client_id, job_id, amount, coalesce(nullif(description, ''), category)
      into comp, cl, jb, amt, descr from public.transactions where id = p_id;
  else
    select i.company_id, j.client_id, j.id, i.amount, coalesce(nullif(i.description, ''), l.name, 'Usluga')
      into comp, cl, jb, amt, descr
      from public.job_pending_items i join public.jobs j on j.id = i.job_id left join public.labels l on l.id = j.label_id
      where i.id = p_id;
  end if;
  select jsonb_build_object('name', name, 'legal_name', legal_name, 'address', address, 'pib', pib, 'mb', mb,
         'activity', activity, 'bank_account', bank_account, 'form', form)
    into s from public.companies where id = comp;
  select jsonb_build_object('name', name, 'kind', kind, 'address', address, 'city', city, 'pib', pib, 'mb', mb)
    into b from public.clients where id = cl;
  insert into public.invoices (invoice_no, company_id, client_id, job_id, service_date, due_date, place, description, amount, seller, buyer)
  values (no, comp, cl, jb, coalesce(p_service_date, current_date), p_due_date, nullif(trim(p_place), ''), descr, amt, s, coalesce(b, '{}'::jsonb))
  on conflict (invoice_no) do update set
    client_id = excluded.client_id, job_id = excluded.job_id, service_date = excluded.service_date, due_date = excluded.due_date,
    place = excluded.place, description = excluded.description, amount = excluded.amount, seller = excluded.seller, buyer = excluded.buyer,
    deleted_at = null
  returning * into r;
  return r;
end $$;
grant execute on function public.issue_invoice(text, uuid, date, date, text) to authenticated;
