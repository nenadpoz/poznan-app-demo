-- Prenos i zamena valute mogu da se menjaju (zahtev vlasnika 18. dec 2026.).
-- Drugi vlasnik dobija obaveštenje „izmena“ kad se promeni iznos, valuta, primljeno, račun, datum ili komentar;
-- nov i obrisan prenos ostaju kao do sada.
create or replace function public.notify_transfer() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  body text;
  exch boolean := new.to_currency is distinct from new.currency;
begin
  if auth.uid() is null then return null; end if;
  if tg_op = 'INSERT' and new.deleted_at is not null then return null; end if;
  if tg_op = 'UPDATE' then
    if old.deleted_at is not null then return null; end if;
    if new.deleted_at is null and (new.from_account_id, new.to_account_id, new.amount_original, new.currency,
         new.to_amount_original, new.to_currency, new.date, new.note)
       is not distinct from (old.from_account_id, old.to_account_id, old.amount_original, old.currency,
         old.to_amount_original, old.to_currency, old.date, old.note) then
      return null;
    end if;
  end if;
  body := public.fmt_amount(new.amount_original, new.currency)
       || case when exch then ' → ' || public.fmt_amount(new.to_amount_original, new.to_currency) else '' end || ' · '
       || coalesce((select name from public.accounts where id = new.from_account_id), '—') || ' → '
       || coalesce((select name from public.accounts where id = new.to_account_id), '—')
       || coalesce(' · ' || nullif(new.note, ''), '');
  if tg_op = 'INSERT' then
    perform public.notify_others('tx_transfer', 'transfer', new.id, body);
  elsif new.deleted_at is not null then
    perform public.notify_others('tx_delete', null, null, case when exch then 'Zamena valute · ' else 'Prenos · ' end || body);
  else
    perform public.notify_others('tx_edit', 'transfer', new.id, case when exch then 'Zamena valute · ' else 'Prenos · ' end || body);
  end if;
  return null;
end $$;
revoke execute on function public.notify_transfer() from public, authenticated, anon;
drop trigger notify_transfer on public.transfers;
create trigger notify_transfer after insert or update on public.transfers
  for each row execute function public.notify_transfer();
