-- Više fajlova po dokumentu (zahtev vlasnika 14. dec 2026.): npr. prednja i zadnja strana sertifikata.
-- Fajlovi su u tabeli document_files (bucket „documents“, putanja „<id dokumenta>/<uuid>.<pdf|png|jpg>“).
-- Stare kolone u documents (storage_path, file_name, content_type, size_bytes) nova aplikacija ne koristi;
-- ostaju dok svi ne pređu na nju, a fajl poslat iz stare aplikacije trigger prenosi u document_files.

create table public.document_files (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id),
  name text not null check (length(btrim(name)) > 0),
  storage_path text not null unique,
  content_type text not null check (content_type in ('application/pdf', 'image/png', 'image/jpeg')),
  size_bytes integer check (size_bytes >= 0),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  deleted_at timestamptz,
  client_at timestamptz
);
create index on public.document_files (document_id) where deleted_at is null;

-- Postojeći fajlovi (pre audit triggera, da prenos ne pravi zapise u logovima)
insert into public.document_files (document_id, name, storage_path, content_type, size_bytes, created_by, created_at, deleted_at)
select id, coalesce(nullif(btrim(file_name), ''), name), storage_path, content_type, size_bytes, created_by, created_at, deleted_at
from public.documents where storage_path is not null;

create trigger touch before update on public.document_files for each row execute function public.touch_row();
create trigger audit after insert or update or delete on public.document_files for each row execute function public.audit_row_change();
alter table public.document_files enable row level security;
create policy admin_all on public.document_files for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Stara aplikacija: nov fajl upisuje u documents.storage_path i briše prethodni iz bucketa
create or replace function public.document_legacy_file() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.storage_path is null or new.storage_path is not distinct from old.storage_path then return new; end if;
  insert into public.document_files (document_id, name, storage_path, content_type, size_bytes)
  values (new.id, coalesce(nullif(btrim(new.file_name), ''), new.name), new.storage_path, new.content_type, new.size_bytes)
  on conflict (storage_path) do nothing;
  update public.document_files set deleted_at = now() where storage_path = old.storage_path and deleted_at is null;
  return new;
end $$;
create trigger document_legacy_file after update of storage_path on public.documents
  for each row execute function public.document_legacy_file();

-- Brisanje dokumenta briše (meko) nezavršene zadatke i fajlove
create or replace function public.document_soft_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    update public.tasks set deleted_at = now() where document_id = new.id and deleted_at is null and status <> 'zavrseno';
    update public.document_files set deleted_at = now() where document_id = new.id and deleted_at is null;
  end if;
  return new;
end $$;
