#!/bin/sh
# Cria um usuário e um banco por aplicação. O entrypoint do Postgres só roda
# este script quando o volume pgdata está vazio (primeiro `up`).
set -eu

criar() {
	# A senha entra como variável do psql (:'senha'), que faz o escape —
	# interpolar no SQL quebraria com aspas na senha.
	psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
		-v usuario="$1" -v senha="$2" <<'SQL'
CREATE ROLE :"usuario" LOGIN PASSWORD :'senha';
CREATE DATABASE :"usuario" OWNER :"usuario";
SQL
}

criar lidimus "$LIDIMUS_DB_PASSWORD"
criar n8n "$N8N_DB_PASSWORD"
criar evolution "$EVOLUTION_DB_PASSWORD"
