#!/usr/bin/env bash
# Backup fajlova (slike, dokumenti, kolekcije) iz Supabase Storage-a na Google Drive. Poziva ga backup.sh posle baze.
#
#   SUPABASE_S3_KEY_ID=… SUPABASE_S3_SECRET=… RCLONE_DRIVE_TOKEN=… supabase/scripts/backup-files.sh [GGGG-MM-DD_HHMM]
#
# Drive „Poznan backup/Fajlovi/<bucket>“ je kopija bucketa: svake noći se šalju samo novi i izmenjeni fajlovi.
# Fajl obrisan u aplikaciji prelazi u „Poznan backup/Fajlovi obrisani/<datum>/<bucket>“ i tamo ostaje KEEP_DAYS dana.
# S3 ključevi: Supabase Dashboard → Storage → S3 Configuration → New access key (samo čitanje je dovoljno).
set -euo pipefail
: "${SUPABASE_S3_KEY_ID:?Postavi SUPABASE_S3_KEY_ID (Supabase → Storage → S3 access key)}"
: "${SUPABASE_S3_SECRET:?Postavi SUPABASE_S3_SECRET}"
STAMP=${1:-$(TZ=Europe/Belgrade date +%Y-%m-%d_%H%M)}
KEEP_DAYS=${KEEP_DAYS:-30}
REF=${SUPABASE_PROJECT_REF:-nczptyiamjlvgsryiivk}
BUCKETS=${BUCKETS:-photos documents}
# Odredište; lokalna proba može da zada npr. BACKUP_ROOT=/tmp/drive
ROOT=${BACKUP_ROOT:-gdrive:Poznan backup}

export RCLONE_CONFIG_SB_TYPE=s3 RCLONE_CONFIG_SB_PROVIDER=Other RCLONE_CONFIG_SB_FORCE_PATH_STYLE=true
export RCLONE_CONFIG_SB_ENDPOINT=${SUPABASE_S3_ENDPOINT:-https://$REF.storage.supabase.co/storage/v1/s3}
export RCLONE_CONFIG_SB_REGION=${SUPABASE_S3_REGION:-eu-west-1}
# Razmaci i novi redovi oko ključa (lepljenje u gh secret set) bi pokvarili potpis
SUPABASE_S3_KEY_ID=$(printf %s "$SUPABASE_S3_KEY_ID" | tr -d '[:space:]'); SUPABASE_S3_SECRET=$(printf %s "$SUPABASE_S3_SECRET" | tr -d '[:space:]')
echo "S3 ključ: ID ${#SUPABASE_S3_KEY_ID} znakova, secret ${#SUPABASE_S3_SECRET} znakova"
export RCLONE_CONFIG_SB_ACCESS_KEY_ID=$SUPABASE_S3_KEY_ID RCLONE_CONFIG_SB_SECRET_ACCESS_KEY=$SUPABASE_S3_SECRET
if [[ $ROOT == gdrive:* ]]; then
  : "${RCLONE_DRIVE_TOKEN:?Postavi RCLONE_DRIVE_TOKEN}"
  export RCLONE_CONFIG_GDRIVE_TYPE=drive RCLONE_CONFIG_GDRIVE_SCOPE=drive.file RCLONE_CONFIG_GDRIVE_TOKEN="$RCLONE_DRIVE_TOKEN"
fi

for b in $BUCKETS; do
  # --checksum: Storage i Drive imaju različita vremena izmene, pa se poredi sadržaj (MD5), ne vreme
  rclone sync "sb:$b" "$ROOT/Fajlovi/$b" --checksum --backup-dir "$ROOT/Fajlovi obrisani/$STAMP/$b" --stats-one-line -v
  echo "$b: $(rclone size "$ROOT/Fajlovi/$b" --json)"
done
# Stari obrisani: po datumu u nazivu foldera (vreme fajla je vreme kad je dodat, ne kad je obrisan)
LIMIT=$(TZ=Europe/Belgrade date -d "-$KEEP_DAYS days" +%Y-%m-%d 2>/dev/null || TZ=Europe/Belgrade date -v-"$KEEP_DAYS"d +%Y-%m-%d)
for d in $(rclone lsf --dirs-only "$ROOT/Fajlovi obrisani" 2>/dev/null); do
  [[ ${d:0:10} < $LIMIT ]] && rclone purge "$ROOT/Fajlovi obrisani/${d%/}" && echo "Uklonjeni stari obrisani: ${d%/}"
done
true
