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

# O Lidimus grava em UTC. As colunas são `timestamp without time zone`: o que o
# app grava chega em UTC (o Drizzle manda ISO), mas o `default now()` sai no
# fuso da sessão. O servidor herda America/Sao_Paulo do TZ do container — que é
# o que a Evolution sempre usou, por isso ele fica — e no ensaio de 04/12/2026
# o created_at dos jobs saiu 3 h atrás do completed_at. Na role, e não no banco:
# sobrevive a um DROP/CREATE DATABASE na importação.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
	-c "ALTER ROLE lidimus SET timezone TO 'UTC'"
