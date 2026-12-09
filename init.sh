#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"
ENV_EXAMPLE="$SCRIPT_DIR/.env.example"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"
PROJECT_NAME="${COMPOSE_PROJECT_NAME:-$(basename -- "$SCRIPT_DIR" | tr '[:upper:]' '[:lower:]')}"
DB_VOLUME="${PROJECT_NAME}_postgres_data"

if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
    echo "Docker with the Compose plugin is required." >&2
    exit 1
fi

if [[ ! -f "$COMPOSE_FILE" || ! -f "$ENV_EXAMPLE" ]]; then
    echo "Expected docker-compose.yml and .env.example in $SCRIPT_DIR." >&2
    exit 1
fi

set_env_value() {
    local key=$1
    local value=$2
    if grep -q "^${key}=" "$ENV_FILE"; then
        sed -i "s|^${key}=.*|${key}=\"${value}\"|" "$ENV_FILE"
    else
        printf '%s="%s"\n' "$key" "$value" >> "$ENV_FILE"
    fi
}

get_env_value() {
    local key=$1
    local line value
    line="$(grep -m1 "^${key}=" "$ENV_FILE" || true)"
    value=${line#*=}
    value=${value%%[[:space:]]#*}
    value=${value#\"}
    value=${value%\"}
    printf '%s' "$value"
}

has_db_volume=false
if docker volume inspect "$DB_VOLUME" >/dev/null 2>&1; then
    has_db_volume=true
fi

if [[ ! -f "$ENV_FILE" ]]; then
    if [[ "$has_db_volume" == true ]]; then
        echo "Database volume $DB_VOLUME already exists but .env is missing." >&2
        echo "Restore the .env used to initialize it; a new password would lock the app out of that database." >&2
        exit 1
    fi
    if ! command -v openssl >/dev/null 2>&1; then
        echo "OpenSSL is required to generate local secrets." >&2
        exit 1
    fi

    umask 077
    cp "$ENV_EXAMPLE" "$ENV_FILE"
    set_env_value SESSION_SECRET "$(openssl rand -hex 48)"
    set_env_value TWO_FACTOR_HMAC_SECRET "$(openssl rand -hex 32)"
    set_env_value SEED_PASSWORD "$(openssl rand -hex 16)"
    echo "Created $ENV_FILE from .env.example with generated local secrets."
else
    echo "Keeping existing $ENV_FILE."
    needs_random_secrets=false
    if grep -q '^SESSION_SECRET="long-secret-aleatoire"$' "$ENV_FILE" || \
        grep -q '^TWO_FACTOR_HMAC_SECRET="secret-aleatoire"' "$ENV_FILE" || \
        grep -q '^SEED_PASSWORD="remplacer-avec-un-long-mot-de-passe-seed"' "$ENV_FILE"; then
        needs_random_secrets=true
    fi
    if [[ "$needs_random_secrets" == true ]] && ! command -v openssl >/dev/null 2>&1; then
        echo "OpenSSL is required to replace template secrets in .env." >&2
        exit 1
    fi

    if grep -q '^SESSION_SECRET="long-secret-aleatoire"$' "$ENV_FILE"; then
        set_env_value SESSION_SECRET "$(openssl rand -hex 48)"
    fi
    if grep -q '^TWO_FACTOR_HMAC_SECRET="secret-aleatoire"' "$ENV_FILE"; then
        set_env_value TWO_FACTOR_HMAC_SECRET "$(openssl rand -hex 32)"
    fi
    if grep -q '^SEED_PASSWORD="remplacer-avec-un-long-mot-de-passe-seed"' "$ENV_FILE"; then
        set_env_value SEED_PASSWORD "$(openssl rand -hex 16)"
    fi
fi

for key in POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD; do
    if ! grep -qE "^${key}=.+$" "$ENV_FILE"; then
        if [[ "$has_db_volume" == true ]]; then
            echo "$ENV_FILE is missing $key while $DB_VOLUME already exists." >&2
            echo "Set the original PostgreSQL credentials in .env before continuing." >&2
            exit 1
        fi
    fi
done

if [[ "$has_db_volume" == false ]]; then
    grep -qE '^POSTGRES_DB=.+$' "$ENV_FILE" || set_env_value POSTGRES_DB "ashes_and_steam"
    grep -qE '^POSTGRES_USER=.+$' "$ENV_FILE" || set_env_value POSTGRES_USER "ashes"
    grep -qE '^POSTGRES_PASSWORD=.+$' "$ENV_FILE" || set_env_value POSTGRES_PASSWORD "ashes_dev_password"
fi

grep -qE '^FRONTEND_PORT=.+$' "$ENV_FILE" || set_env_value FRONTEND_PORT "8080"
grep -qE '^PUBLIC_APP_ORIGIN=.+$' "$ENV_FILE" || set_env_value PUBLIC_APP_ORIGIN "http://localhost:8080"

seed_password="$(get_env_value SEED_PASSWORD)"
if [[ ${#seed_password} -lt 12 ]]; then
    echo "SEED_PASSWORD in .env must contain at least 12 characters." >&2
    exit 1
fi
frontend_port="$(get_env_value FRONTEND_PORT)"

chmod 600 "$ENV_FILE"

compose=(docker compose --env-file "$ENV_FILE" --project-directory "$SCRIPT_DIR" -f "$COMPOSE_FILE")
if ! "${compose[@]}" config --quiet; then
    echo "Compose configuration is invalid. Check the values in $ENV_FILE." >&2
    exit 1
fi

echo "Building and starting the app, database, and migrations..."
"${compose[@]}" up --build -d

echo "Seeding development accounts and sample data..."
"${compose[@]}" run --rm --no-deps backend ./node_modules/.bin/prisma db seed --config prisma7.config.ts

cat <<MESSAGE

The app is available at http://localhost:${frontend_port:-8080}.
Seeded account emails: user@seed.ashes-and-steam.local, editor@seed.ashes-and-steam.local, admin@seed.ashes-and-steam.local
Their password is the SEED_PASSWORD value in $ENV_FILE.
Configure SMTP and Stripe values there if you need e-mail or Stripe payments.
MESSAGE
printf 'To view logs: docker compose --env-file "%s" --project-directory "%s" -f "%s" logs -f\n' \
    "$ENV_FILE" "$SCRIPT_DIR" "$COMPOSE_FILE"
printf 'To stop the containers: docker compose --env-file "%s" --project-directory "%s" -f "%s" down\n' \
    "$ENV_FILE" "$SCRIPT_DIR" "$COMPOSE_FILE"
