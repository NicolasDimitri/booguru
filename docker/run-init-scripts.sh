#!/bin/sh
# ==============================================================================
# Script orquestrador de inicialização do banco.
# ------------------------------------------------------------------------------
# O entrypoint oficial da imagem do Postgres executa, em ordem alfabética,
# qualquer arquivo *.sh ou *.sql encontrado DIRETAMENTE dentro de
# /docker-entrypoint-initdb.d — ele NÃO entra em subpastas automaticamente.
#
# Como o projeto organiza os SQLs em subpastas (roles, migrations, seed),
# este único script .sh é o que de fato roda, e ele aplica cada subpasta na
# ordem correta manualmente, usando psql.
# ==============================================================================
set -e

echo "[init] Aplicando roles e schemas base..."
for f in /docker-entrypoint-initdb.d/00-roles/*.sql; do
  echo "[init]   -> $f"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f "$f"
done

echo "[init] Aplicando migrations do projeto..."
for f in /docker-entrypoint-initdb.d/01-migrations/*.sql; do
  echo "[init]   -> $f"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f "$f"
done

echo "[init] Aplicando dados de exemplo (seed)..."
for f in /docker-entrypoint-initdb.d/02-seed/*.sql; do
  echo "[init]   -> $f"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f "$f"
done

echo "[init] Banco de dados inicializado com sucesso!"
