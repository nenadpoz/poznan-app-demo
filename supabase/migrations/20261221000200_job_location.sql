-- Lokacija posla za mapu aktivnih poslova (zahtev 21. dec 2026.): geografska širina i dužina (WGS84).
-- Popunjava se iz aplikacije (pretraga adrese, „Moja lokacija“); izmena ide kroz postojeći audit trigger na jobs.
alter table public.jobs
  add column lat double precision check (lat between -90 and 90),
  add column lng double precision check (lng between -180 and 180),
  add constraint jobs_lat_lng_both check ((lat is null) = (lng is null));
