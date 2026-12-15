#!/usr/bin/env bash
# Environnement local complet : Kong + microservices GoodFood (infra/docker-compose.yml).
#
#   scripts/stack.sh up      cloner / mettre à jour les dépôts, construire et démarrer
#   scripts/stack.sh seed    remplir les données de développement (scripts/seed-stack.mjs)
#   scripts/stack.sh down    arrêter (les données sont conservées)
#   scripts/stack.sh reset   arrêter et supprimer les données
#   scripts/stack.sh status  état des conteneurs
#   scripts/stack.sh logs    journaux (arguments passés à docker compose logs)
#
# Les dépôts sont clonés dans .services/ (ignoré par git), sur la branche STACK_BRANCH
# (develop par défaut). Les secrets locaux (clé des jetons, mot de passe SQL Server) sont
# générés une fois dans infra/.env.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVICES_DIR="$ROOT/.services"
COMPOSE_FILE="$ROOT/infra/docker-compose.yml"
ENV_FILE="$ROOT/infra/.env"
ORG_URL="${STACK_ORG_URL:-https://github.com/GoodFoodTeam2}"
BRANCH="${STACK_BRANCH:-develop}"
REPOS=(gateway auth catalogue order delivery reporting)

compose() {
  docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

log() {
  printf '\033[1;33m▸ %s\033[0m\n' "$*"
}

random_secret() {
  # 48 caractères alphanumériques
  LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 48
}

ensure_env() {
  if [[ -f "$ENV_FILE" ]]; then
    return
  fi
  log "Création de infra/.env (secrets locaux générés)"
  {
    echo "# Généré par scripts/stack.sh : secrets de développement local, jamais commités."
    echo "JWT_SIGNING_KEY=$(random_secret)"
    echo "SQLSERVER_SA_PASSWORD=Gf-$(random_secret | head -c 20)-1a"
    echo "KONG_EXPOSED_PORT=8000"
    echo "MAILPIT_UI_EXPOSED_PORT=8025"
  } >"$ENV_FILE"
  chmod 600 "$ENV_FILE"
}

sync_repos() {
  mkdir -p "$SERVICES_DIR"
  for repo in "${REPOS[@]}"; do
    local dir="$SERVICES_DIR/$repo"
    if [[ -d "$dir/.git" ]]; then
      log "Mise à jour de $repo ($BRANCH)"
      git -C "$dir" fetch --quiet origin "$BRANCH"
      git -C "$dir" checkout --quiet "$BRANCH"
      git -C "$dir" merge --quiet --ff-only "origin/$BRANCH"
    else
      log "Clonage de $repo ($BRANCH)"
      git clone --quiet --branch "$BRANCH" "$ORG_URL/$repo.git" "$dir"
    fi
  done
}

wait_healthy() {
  local kong="http://localhost:${KONG_EXPOSED_PORT:-8000}"
  local paths=(/auth/v1/health /catalogue/v1/health /order/v1/health /delivery/v1/health /reporting/v1/health)
  log "Attente des microservices derrière Kong (premier démarrage : plusieurs minutes)"
  for path in "${paths[@]}"; do
    local tries=0
    until curl -fs -o /dev/null "$kong$path"; do
      tries=$((tries + 1))
      if ((tries > 120)); then
        echo >&2 "Délai dépassé pour $path : voir scripts/stack.sh logs"
        exit 1
      fi
      sleep 5
    done
    echo "  ✓ $path"
  done
}

main() {
  local command="${1:-up}"
  shift || true
  ensure_env
  # shellcheck disable=SC1090
  source "$ENV_FILE"

  case "$command" in
    up)
      sync_repos
      log "Construction et démarrage des conteneurs"
      compose up -d --build "$@"
      wait_healthy
      log "Prêt : Kong sur http://localhost:${KONG_EXPOSED_PORT:-8000}, e-mails sur http://localhost:${MAILPIT_UI_EXPOSED_PORT:-8025}"
      echo "  Première fois : npm run stack:seed (données et comptes de démonstration)"
      ;;
    seed) node "$ROOT/scripts/seed-stack.mjs" "$@" ;;
    down) compose down "$@" ;;
    reset) compose down --volumes "$@" ;;
    status) compose ps "$@" ;;
    logs) compose logs "$@" ;;
    *)
      echo >&2 "Commande inconnue : $command (up, seed, down, reset, status, logs)"
      exit 1
      ;;
  esac
}

main "$@"
