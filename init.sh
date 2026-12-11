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
    local escaped tmp_file found=false line
    # .env values must stay on one physical line. Stripe rejects API secrets
    # containing a copied CR/LF at the end of the key.
    value=${value//$'\r'/}
    value=${value//$'\n'/}
    escaped=${value//\\/\\\\}
    escaped=${escaped//\"/\\\"}
    tmp_file="${ENV_FILE}.tmp"
    : > "$tmp_file"
    while IFS= read -r line || [[ -n "$line" ]]; do
        if [[ "$line" == "$key="* ]]; then
            printf '%s="%s"\n' "$key" "$escaped" >> "$tmp_file"
            found=true
        else
            printf '%s\n' "$line" >> "$tmp_file"
        fi
    done < "$ENV_FILE"
    if [[ "$found" == false ]]; then
        printf '%s="%s"\n' "$key" "$escaped" >> "$tmp_file"
    fi
    mv "$tmp_file" "$ENV_FILE"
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

prompt_env_value() {
    local key=$1 label=$2 default=${3-} secret=${4:-false} answer
    if [[ ! -t 0 ]]; then
        return
    fi
    if [[ "$secret" == true ]]; then
        read -r -s -p "$label [leave blank to keep current]: " answer
        printf '\n'
    else
        read -r -p "$label [${default}]: " answer
    fi
    if [[ "$answer" == "-" ]]; then
        set_env_value "$key" ""
    elif [[ -n "$answer" ]]; then
        set_env_value "$key" "$answer"
    elif [[ -n "$default" ]]; then
        set_env_value "$key" "$default"
    fi
}

has_db_volume=false
if docker volume inspect "$DB_VOLUME" >/dev/null 2>&1; then
    has_db_volume=true
fi

# Clear example-only payment credentials in an existing .env as well.
if [[ "$(get_env_value STRIPE_SECRET_KEY)" == "sk_test_replace_me" ]]; then
    set_env_value STRIPE_SECRET_KEY ""
fi
if [[ "$(get_env_value STRIPE_WEBHOOK_SECRET)" == "whsec_replace_me" ]]; then
    set_env_value STRIPE_WEBHOOK_SECRET ""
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
    # Remove example credentials so users can opt in to SMTP and Stripe below.
    for key in SMTP_HOST SMTP_USER SMTP_PASS SMTP_FROM CONTACT_EMAIL STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET; do
        set_env_value "$key" ""
    done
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

if [[ -t 0 ]]; then
    echo
    echo "Configure the values for this local Docker setup. Press Enter to keep the shown value; enter - to clear an optional value."
    if [[ "$has_db_volume" == false ]]; then
        prompt_env_value POSTGRES_DB "PostgreSQL database name" "$(get_env_value POSTGRES_DB)"
        prompt_env_value POSTGRES_USER "PostgreSQL user" "$(get_env_value POSTGRES_USER)"
        prompt_env_value POSTGRES_PASSWORD "PostgreSQL password" "$(get_env_value POSTGRES_PASSWORD)" true
    else
        echo "Keeping PostgreSQL credentials because database volume $DB_VOLUME already exists."
    fi
    prompt_env_value FRONTEND_PORT "App port on this computer" "$(get_env_value FRONTEND_PORT)"
    prompt_env_value PUBLIC_APP_ORIGIN "Public app origin (for example http://localhost:8080)" "$(get_env_value PUBLIC_APP_ORIGIN)"

    echo
    echo "Stripe is optional. Enter Stripe test keys to enable test payments; leave blank to keep the current value."
    prompt_env_value STRIPE_SECRET_KEY "Stripe secret key (sk_test_...)" "$(get_env_value STRIPE_SECRET_KEY)" true
    prompt_env_value STRIPE_WEBHOOK_SECRET "Stripe webhook signing secret (whsec_...)" "$(get_env_value STRIPE_WEBHOOK_SECRET)" true
    prompt_env_value STRIPE_CURRENCY "Stripe currency" "$(get_env_value STRIPE_CURRENCY)"

    echo
    echo "SMTP is optional. Enter your mail server settings to enable e-mail and 2FA delivery."
    prompt_env_value SMTP_HOST "SMTP host" "$(get_env_value SMTP_HOST)"
    prompt_env_value SMTP_PORT "SMTP port" "$(get_env_value SMTP_PORT)"
    prompt_env_value SMTP_USER "SMTP username" "$(get_env_value SMTP_USER)"
    prompt_env_value SMTP_PASS "SMTP password / app password" "$(get_env_value SMTP_PASS)" true
    prompt_env_value SMTP_FROM "Sender e-mail address" "$(get_env_value SMTP_FROM)"
    prompt_env_value CONTACT_EMAIL "Contact form recipient e-mail" "$(get_env_value CONTACT_EMAIL)"
fi

seed_password="$(get_env_value SEED_PASSWORD)"
if [[ ${#seed_password} -lt 12 ]]; then
    if ! command -v openssl >/dev/null 2>&1; then
        echo "OpenSSL is required to generate a valid SEED_PASSWORD." >&2
        exit 1
    fi
    if ! seed_password="$(openssl rand -hex 16)"; then
        echo "Failed to generate SEED_PASSWORD with OpenSSL." >&2
        exit 1
    fi
    if [[ ${#seed_password} -lt 12 ]]; then
        echo "OpenSSL generated an invalid SEED_PASSWORD." >&2
        exit 1
    fi
    set_env_value SEED_PASSWORD "$seed_password"
    echo "SEED_PASSWORD was missing or too short; generated a new development seed password."
fi
# Make the validated .env value win over any stale SEED_PASSWORD exported by the shell.
export SEED_PASSWORD="$seed_password"
frontend_port="$(get_env_value FRONTEND_PORT)"

chmod 600 "$ENV_FILE"

compose=(docker compose --env-file "$ENV_FILE" --project-directory "$SCRIPT_DIR" -f "$COMPOSE_FILE")
if ! "${compose[@]}" config --quiet; then
    echo "Compose configuration is invalid. Check the values in $ENV_FILE." >&2
    exit 1
fi

echo "Building and starting the app, database, and migrations..."
if ! "${compose[@]}" up --build -d; then
    echo "Docker Compose could not start the app. Recent service status and logs follow:" >&2
    "${compose[@]}" ps -a >&2 || true
    "${compose[@]}" logs --no-color --tail 80 db migrate backend >&2 || true
    exit 1
fi

echo "Seeding development accounts and sample data..."
if ! "${compose[@]}" run --rm --no-deps backend ./node_modules/.bin/prisma db seed --config prisma7.config.ts; then
    echo "Seeding failed. Recent database and backend logs follow:" >&2
    "${compose[@]}" logs --no-color --tail 80 db migrate backend >&2 || true
    exit 1
fi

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
