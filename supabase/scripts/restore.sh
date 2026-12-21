#!/usr/bin/env bash
# Vraća podatke aplikacije (šema public) iz backupa sa Google Drive-a, na istom projektu.
# Pokreće ga GitHub Actions (.github/workflows/restore.yml), posle novog backupa trenutnog stanja.
#
#   SUPABASE_DB_URL=… RCLONE_DRIVE_TOKEN=… supabase/scripts/restore.sh 2026-11-03_0300
#
# U jednoj transakciji: briše sve redove iz tabela u public i učitava public-data.sql iz backupa.
# Šema (migracije) i nalozi (auth) se ne menjaju. Ako bilo šta pukne, baza ostaje kakva je bila.
# Triggeri su isključeni dok traje učitavanje (session_replication_role = replica), pa se ne prave
# lažni logovi i obaveštenja; na kraju se upisuje jedan log „backup vraćen“.
# Posle baze se fajlovi koji nedostaju u Storage-u vraćaju iz kopije „Poznan backup/Fajlovi“ (samo dodavanje, ništa se ne briše).
set -euo pipefail
STAMP=${1:?Navedi backup, npr. 2026-11-03_0300}
: "${SUPABASE_DB_URL:?Postavi SUPABASE_DB_URL}"
: "${RCLONE_DRIVE_TOKEN:?Postavi RCLONE_DRIVE_TOKEN}"
[[ $STAMP =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}(_[a-z-]+)?$ ]] || { echo "Neispravan naziv backupa: $STAMP" >&2; exit 1; }

export RCLONE_CONFIG_GDRIVE_TYPE=drive RCLONE_CONFIG_GDRIVE_SCOPE=drive.file RCLONE_CONFIG_GDRIVE_TOKEN="$RCLONE_DRIVE_TOKEN"
DIR=$(mktemp -d)
rclone copy "gdrive:Poznan backup/$STAMP/public-data.sql.gz" "$DIR"
[[ -s $DIR/public-data.sql.gz ]] || { echo "Backup $STAMP nije pronađen na Drive-u" >&2; exit 1; }
gunzip "$DIR/public-data.sql.gz"

psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 --single-transaction -q -f - <<SQL
set session_replication_role = replica;
do \$\$
declare t text;
begin
  select string_agg(format('%I.%I', schemaname, tablename), ', ') into t from pg_tables where schemaname = 'public';
  execute 'truncate table ' || t || ' restart identity cascade';
end \$\$;
\i $DIR/public-data.sql
set session_replication_role = origin;
insert into public.audit_log (table_name, row_id, action, new)
values ('backup', '$STAMP', 'update', jsonb_build_object('vracen_backup', '$STAMP'));
SQL
echo "Vraćen backup $STAMP"

# Fajlovi: ono što fali u Storage-u vraća se iz kopije na Drive-u
if [[ -n ${SUPABASE_S3_KEY_ID:-} && -n ${SUPABASE_S3_SECRET:-} ]]; then
  export RCLONE_CONFIG_SB_TYPE=s3 RCLONE_CONFIG_SB_PROVIDER=Other RCLONE_CONFIG_SB_FORCE_PATH_STYLE=true
  export RCLONE_CONFIG_SB_ENDPOINT=https://${SUPABASE_PROJECT_REF:-nczptyiamjlvgsryiivk}.storage.supabase.co/storage/v1/s3 RCLONE_CONFIG_SB_REGION=eu-west-1
  SUPABASE_S3_KEY_ID=$(printf %s "$SUPABASE_S3_KEY_ID" | tr -d '[:space:]'); SUPABASE_S3_SECRET=$(printf %s "$SUPABASE_S3_SECRET" | tr -d '[:space:]')
  export RCLONE_CONFIG_SB_ACCESS_KEY_ID=$SUPABASE_S3_KEY_ID RCLONE_CONFIG_SB_SECRET_ACCESS_KEY=$SUPABASE_S3_SECRET
  for b in photos documents; do rclone copy "gdrive:Poznan backup/Fajlovi/$b" "sb:$b" --checksum --stats-one-line -v 2>&1 | tail -1; done
  echo "Fajlovi vraćeni"
else
  echo "Nema S3 ključeva, fajlovi nisu vraćani"
fi
