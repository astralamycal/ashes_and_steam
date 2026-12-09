#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"

cd ${SCRIPT_DIR}

cat <<'MESSAGE'
Ce script lance l'environnement de développement pour le projet et creer le fichier.

Il va crée un fichier .env à la racine du projet si il n'existe pas, et va lancer les conteneurs docker définis dans le fichier docker-compose.yml.
MESSAGE

read -r -p "Voulez-vous continuer ? (y/n) " confirm
case "${confirm,,}" in
    y|yes) ;;
    n|no) echo "Setup aborted"; exit 0 ;;
    *) echo "Veuillez repondre par 'y' ou 'n'." >&2; exit 1 ;;
esac

if ! command -v node >/dev/null 2>&1; then
    echo "Node.js est requis pour initialiser le projet. Veuillez installer Node.js et relancer ce script" >&2
    exit 1
fi


if ! docker compose version >/dev/null 2>&1; then
    echo "Docker Compose is required. Install Docker with the Compose plugin and run this script again." >&2
    exit 1
fi
if [[ ! -f "$COMPOSE_FILE" ]]; then
    echo "Could not find $COMPOSE_FILE" >&2
    exit 1
fi

# Percent-encode a string so it is safe inside a URL (needed for the DB password)
urlencode() {
    local s=$1 i c out=
    for (( i=0; i<${#s}; i++ )); do
        c=${s:i:1}
        case $c in
            [A-Za-z0-9._~-]) out+=$c ;;
            *) out+=$(printf '%%%02X' "'$c") ;;
        esac
    done
    printf '%s' "$out"
}

# Ask for a value with a default: ask_default VAR "Label" "default"
ask_default() {
    local __v
    read -r -p "$2 [$3]: " __v
    printf -v "$1" '%s' "${__v:-$3}"
}

# Reject characters that would break a double-quoted .env value
is_env_safe() {
    [[ -n "$1" && "$1" != *[\"\\\$\`]* && "$1" != *$'\n'* ]]
}

random_secret() {
    openssl rand -hex "${1:-32}"
}

write_env_file() {
    local port db_host db_name db_user db_password app_origin
    local smtp_host smtp_port smtp_user smtp_pass contact_email
    local stripe_secret stripe_webhook stripe_currency

    ask_default port "App port" "3000"
    [[ "$port" =~ ^[0-9]+$ ]] || { echo "Port must be a number." >&2; return 1; }

    ask_default db_host "PostgreSQL host (use 'db' with Docker Compose)" "localhost"
    ask_default db_name "PostgreSQL database" "franken_slides"
    ask_default db_user "PostgreSQL username" "slides_user"
    if [[ ! "$db_name" =~ ^[A-Za-z0-9_]+$ || ! "$db_user" =~ ^[A-Za-z0-9_]+$ ]]; then
        echo "Use only letters, numbers, and underscores for the database name and user." >&2
        return 1
    fi

    read -r -s -p "PostgreSQL password (letters/numbers and . _ @ % + = : ! -): " db_password
    printf '\n'
    if [[ ! "$db_password" =~ ^[A-Za-z0-9._@%+=:!-]+$ ]]; then
        echo "Password is empty or contains characters this .env setup does not accept." >&2
        return 1
    fi

    ask_default app_origin "Frontend origin (APP_ORIGIN)" "http://localhost:5173"

    # SMTP
    ask_default smtp_host "SMTP host" "smtp.gmail.com"
    ask_default smtp_port "SMTP port" "587"
    ask_default smtp_user "SMTP user / sender address" "ton-adresse@example.com"
    read -r -s -p "SMTP app password (empty to fill in later): " smtp_pass
    printf '\n'
    smtp_pass=${smtp_pass// /}   # Google shows app passwords with spaces
    smtp_pass=${smtp_pass:-ton-mot-de-passe-d-application}
    ask_default contact_email "Contact email" "$smtp_user"

    # Stripe
    read -r -s -p "Stripe secret key (empty to fill in later): " stripe_secret
    printf '\n'
    stripe_secret=${stripe_secret:-sk_test_replace_me}
    read -r -s -p "Stripe webhook secret (empty to fill in later): " stripe_webhook
    printf '\n'
    stripe_webhook=${stripe_webhook:-whsec_replace_me}
    ask_default stripe_currency "Stripe currency" "eur"

    local v
    for v in "$app_origin" "$smtp_host" "$smtp_port" "$smtp_user" "$smtp_pass" \
             "$contact_email" "$stripe_secret" "$stripe_webhook" "$stripe_currency"; do
        if ! is_env_safe "$v"; then
            echo "A value is empty or contains one of: \" \\ \$ \` or a newline." >&2
            return 1
        fi
    done

    local session_secret seed_password hmac_secret
    session_secret=$(random_secret 48)
    seed_password=$(random_secret 16)
    hmac_secret=$(random_secret 32)

    umask 077
    cat > "$ENV_FILE" <<EOF_ENV
PORT=$port
DATABASE_URL="postgresql://$(urlencode "$db_user"):$(urlencode "$db_password")@$db_host:5432/$db_name?schema=public"
SESSION_SECRET="$session_secret"
SALT_ROUNDS=12
SEED_PASSWORD="$seed_password" #mot de passe pour les faux comptes tests
TWO_FACTOR_HMAC_SECRET="$hmac_secret" #secret pour générer OTP
APP_ORIGIN="$app_origin"

# for mailer
SMTP_HOST=$smtp_host
SMTP_PORT=$smtp_port
SMTP_USER=$smtp_user
SMTP_PASS=$smtp_pass
SMTP_FROM=$smtp_user
CONTACT_EMAIL=$contact_email

# Stripe
STRIPE_SECRET_KEY=$stripe_secret
STRIPE_WEBHOOK_SECRET=$stripe_webhook
STRIPE_CURRENCY=$stripe_currency
EOF_ENV
    chmod 600 "$ENV_FILE"
    echo "Created $ENV_FILE with owner-only permissions."
    echo "Seed account password (also stored in the file): $seed_password"
}

if ! grep -q '^JWT_SECRET=[^[:space:]]' "$ENV_FILE"; then
    if ! command -v openssl >/dev/null 2>&1; then
        echo "OpenSSL is required to generate the JWT signing key." >&2
        exit 1
    fi
    sed -i '/^JWT_SECRET=/d' "$ENV_FILE"
    printf '\nJWT_SECRET=%s\n' "$(openssl rand -base64 32)" >> "$ENV_FILE"
    chmod 600 "$ENV_FILE"
    echo "Generated a JWT signing key in $ENV_FILE."
fi

if [[ -e "$ENV_FILE" ]]; then
    echo "An existing .env file was found; it will not be overwritten automatically."
    read -r -p "Replace it? This can desynchronize credentials from an existing PostgreSQL volume. (y/N) " replace_env
    case "${replace_env,,}" in
        y|yes) write_env_file ;;
        *) echo "Keeping the existing .env file." ;;
    esac
else
    echo "Step 1: creating .env"
    write_env_file
fi

if [[ ! -f "$ENV_FILE" ]]; then
    echo "No .env file is available; cannot start the application." >&2
    exit 1
fi

echo "Step 2: building the Spring Boot JAR"
(
    cd "$SCRIPT_DIR/backend"
    bash ./mvnw clean package -DskipTests
)

echo "Step 3: recreating Docker Compose containers and network"
docker compose --env-file "$ENV_FILE" --project-directory "$SCRIPT_DIR" -f "$COMPOSE_FILE" down --remove-orphans
docker compose --env-file "$ENV_FILE" --project-directory "$SCRIPT_DIR" -f "$COMPOSE_FILE" up --build -d

echo "Frankenslides is starting. Open the frontend on port 5173."
echo "To stop it, run: docker compose --env-file $ENV_FILE --project-directory $SCRIPT_DIR -f $COMPOSE_FILE down"