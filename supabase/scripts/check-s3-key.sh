#!/usr/bin/env bash
# Provera Supabase S3 ključa pre upisa u GitHub secrets: ključevi se unose sakriveno, ispisuje se samo dužina i rezultat.
# Upotreba: bash supabase/scripts/check-s3-key.sh
set -u
REF=${REF:-nczptyiamjlvgsryiivk}; REGION=${REGION:-eu-west-1}
read -rsp "Access key ID: " ID; echo " (${#ID} znakova)"
read -rsp "Secret access key: " SECRET; echo " (${#SECRET} znakova)"
ID=$(printf %s "$ID" | tr -d '[:space:]'); SECRET=$(printf %s "$SECRET" | tr -d '[:space:]')
[[ ${#ID} -eq 32 ]] || echo "Upozorenje: Access key ID obično ima 32 znaka."
[[ ${#SECRET} -eq 64 ]] || echo "Upozorenje: Secret access key obično ima 64 znaka."
for EP in "https://$REF.storage.supabase.co/storage/v1/s3" "https://$REF.supabase.co/storage/v1/s3"; do
  code=$(curl -s -o /tmp/s3check.$$ -w '%{http_code}' --aws-sigv4 "aws:amz:$REGION:s3" --user "$ID:$SECRET" "$EP/photos?list-type=2&max-keys=1")
  msg=$(grep -o '<Code>[^<]*</Code>' /tmp/s3check.$$ | head -1)
  echo "$EP → HTTP $code ${msg:-OK}"
done
rm -f /tmp/s3check.$$
echo "Ako je bilo koja adresa „HTTP 200 OK“, ključ je dobar: upiši isti ID i Secret u GitHub (gh secret set …)."
