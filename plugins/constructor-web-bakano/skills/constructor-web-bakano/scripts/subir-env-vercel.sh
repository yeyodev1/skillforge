#!/usr/bin/env bash
# Sube a Vercel las variables del .env de un proyecto (normalmente el backapp), para que producción use
# exactamente el mismo DB_URI y las mismas credenciales que local. El .env es la fuente de verdad.
#
# Uso:  subir-env-vercel.sh <carpeta-del-proyecto> [entornos...]
#       entornos por defecto: production preview
#
# - El proyecto debe estar enlazado a Vercel (.vercel/project.json); si no, corre `vercel link --yes` antes.
# - Los valores nunca se imprimen ni se pasan como argumento (no quedan en el historial ni en `ps`): van por stdin.
# - Sobrescribe la variable si ya existía (--force). Se saltan PORT y NODE_ENV, que Vercel define solo.
set -euo pipefail

DIR="${1:?Uso: subir-env-vercel.sh <carpeta-del-proyecto> [entornos...]}"
shift || true
ENTORNOS=("$@")
[[ ${#ENTORNOS[@]} -eq 0 ]] && ENTORNOS=(production preview)

cd "$DIR"
[[ -f .env ]] || { echo "❌ No hay .env en $DIR"; exit 1; }
[[ -f .vercel/project.json ]] || { echo "❌ $DIR no está enlazado a Vercel: corre 'vercel link --yes' primero"; exit 1; }
git check-ignore -q .env 2>/dev/null || echo "⚠️  .env no está en .gitignore: revísalo antes de commitear"

SALTAR=" PORT NODE_ENV VERCEL VERCEL_ENV VERCEL_URL "
subidas=0
vacias=()

while IFS= read -r linea || [[ -n "$linea" ]]; do
  linea="${linea%$'\r'}"
  [[ -z "${linea// }" || "${linea#"${linea%%[![:space:]]*}"}" == \#* ]] && continue
  linea="${linea#export }"
  [[ "$linea" != *=* ]] && continue
  clave="${linea%%=*}"
  clave="${clave//[[:space:]]/}"
  valor="${linea#*=}"
  # Quita comillas envolventes.
  if [[ "$valor" =~ ^\"(.*)\"$ || "$valor" =~ ^\'(.*)\'$ ]]; then valor="${BASH_REMATCH[1]}"; fi
  [[ "$SALTAR" == *" $clave "* ]] && continue
  [[ ! "$clave" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] && continue
  if [[ -z "$valor" ]]; then vacias+=("$clave"); continue; fi

  for entorno in "${ENTORNOS[@]}"; do
    if ! printf '%s' "$valor" | vercel env add "$clave" "$entorno" --force --yes >/dev/null 2>&1; then
      echo "❌ No se pudo subir $clave a $entorno"
      exit 1
    fi
  done
  echo "✅ $clave → ${ENTORNOS[*]}"
  subidas=$((subidas + 1))
done < .env

echo "Listo: $subidas variables subidas a ${ENTORNOS[*]}."
[[ ${#vacias[@]} -gt 0 ]] && echo "⚠️  Vacías en .env (no se subieron): ${vacias[*]}"
echo "Recuerda: las variables nuevas aplican en el próximo deploy (vercel --prod --yes)."
