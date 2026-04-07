#!/bin/bash
# vps-setup.sh
# Full VPS provisioning script for Lattice24 on Ubuntu 22.04 / 24.04
# Run as root (or with sudo) on a fresh VPS.
#
# Usage:
#   sudo bash scripts/vps-setup.sh --domain api.example.com --email admin@example.com
#
# What it does:
#   1. System update & essential packages
#   2. Node.js 20 LTS
#   3. Docker + Docker Compose v2
#   4. Firewall (UFW)
#   5. Dedicated system user (lattice24)
#   6. App directory & environment file
#   7. PostgreSQL + Redis via Docker Compose (production)
#   8. NemoClaw / OpenClaw agent runtime
#   9. NemoClaw agent sandboxes
#  10. Coordination API dependencies & DB migration
#  11. Systemd service
#  12. Nginx + Let's Encrypt SSL
#  13. Health check

set -euo pipefail

# ── Colours ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
info()    { echo -e "${GREEN}[INFO]${NC}  $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error()   { echo -e "${RED}[ERROR]${NC} $*" >&2; exit 1; }

# ── Argument parsing ──────────────────────────────────────────────────────────
DOMAIN=""
EMAIL=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --domain) DOMAIN="$2"; shift 2 ;;
        --email)  EMAIL="$2";  shift 2 ;;
        *) error "Unknown argument: $1" ;;
    esac
done

[[ -z "$DOMAIN" ]] && error "Missing --domain argument"
[[ -z "$EMAIL"  ]] && error "Missing --email argument"

APP_DIR="/opt/lattice24"
APP_USER="lattice24"

# ── Root check ────────────────────────────────────────────────────────────────
[[ "$EUID" -ne 0 ]] && error "Run this script as root or with sudo"

# ─────────────────────────────────────────────────────────────────────────────
# STEP 1 — System update & essential packages
# ─────────────────────────────────────────────────────────────────────────────
info "Step 1 — Updating system packages"
apt-get update -qq
apt-get upgrade -y -qq
apt-get install -y -qq \
    curl wget git ufw nginx certbot python3-certbot-nginx \
    ca-certificates gnupg lsb-release apt-transport-https \
    unzip jq

# ─────────────────────────────────────────────────────────────────────────────
# STEP 2 — Node.js 20 LTS
# ─────────────────────────────────────────────────────────────────────────────
info "Step 2 — Installing Node.js 20 LTS"
if ! command -v node &>/dev/null || [[ "$(node --version | cut -d. -f1)" != "v20" ]]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y -qq nodejs
fi
node --version
npm --version

# ─────────────────────────────────────────────────────────────────────────────
# STEP 3 — Docker & Docker Compose v2
# ─────────────────────────────────────────────────────────────────────────────
info "Step 3 — Installing Docker"
if ! command -v docker &>/dev/null; then
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
        | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    echo \
        "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
        https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" \
        | tee /etc/apt/sources.list.d/docker.list > /dev/null
    apt-get update -qq
    apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
systemctl enable --now docker
docker --version

# ─────────────────────────────────────────────────────────────────────────────
# STEP 4 — Firewall (UFW)
# ─────────────────────────────────────────────────────────────────────────────
info "Step 4 — Configuring UFW firewall"
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
# Block direct access to agent ports and internal services from outside
ufw deny 3001/tcp   # coordination API (nginx proxies)
ufw deny 5432/tcp   # postgres
ufw deny 6379/tcp   # redis
ufw deny 18789:18794/tcp  # agent ports
ufw --force enable
ufw status verbose

# ─────────────────────────────────────────────────────────────────────────────
# STEP 5 — Dedicated system user
# ─────────────────────────────────────────────────────────────────────────────
info "Step 5 — Creating system user: $APP_USER"
if ! id "$APP_USER" &>/dev/null; then
    useradd --system --shell /bin/bash --create-home --home-dir "$APP_DIR" "$APP_USER"
fi
usermod -aG docker "$APP_USER"

# ─────────────────────────────────────────────────────────────────────────────
# STEP 6 — App directory & environment file
# ─────────────────────────────────────────────────────────────────────────────
info "Step 6 — Setting up app directory at $APP_DIR"
mkdir -p "$APP_DIR"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# Copy repo into app directory if not already there
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(dirname "$SCRIPT_DIR")"

if [[ ! -d "$APP_DIR/coordination-api" ]]; then
    info "  Copying repository files to $APP_DIR"
    cp -r "$REPO_DIR/." "$APP_DIR/"
    chown -R "$APP_USER:$APP_USER" "$APP_DIR"
fi

# Prompt for .env if not present
if [[ ! -f "$APP_DIR/.env" ]]; then
    warn "No .env found at $APP_DIR/.env"
    warn "Copy deploy/.env.production.example to $APP_DIR/.env and fill in secrets,"
    warn "then re-run this script OR continue manually from Step 7 onward."
    warn ""
    warn "  cp $APP_DIR/deploy/.env.production.example $APP_DIR/.env"
    warn "  nano $APP_DIR/.env"
    warn ""
    read -rp "Press ENTER once you've created $APP_DIR/.env to continue, or Ctrl-C to abort: "
fi

# Source env to validate critical vars
# shellcheck disable=SC1091
set -a; source "$APP_DIR/.env"; set +a

[[ -z "${POSTGRES_PASSWORD:-}" ]] && error "POSTGRES_PASSWORD is not set in .env"
[[ -z "${REDIS_PASSWORD:-}"    ]] && error "REDIS_PASSWORD is not set in .env"
[[ -z "${ANTHROPIC_API_KEY:-}" ]] && error "ANTHROPIC_API_KEY is not set in .env"

# ─────────────────────────────────────────────────────────────────────────────
# STEP 7 — PostgreSQL + Redis via Docker Compose (production)
# ─────────────────────────────────────────────────────────────────────────────
info "Step 7 — Starting PostgreSQL and Redis (Docker Compose)"
cd "$APP_DIR"
# Pass env vars from .env into compose
export POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD REDIS_PASSWORD
docker compose -f deploy/docker-compose.prod.yml up -d --remove-orphans
info "  Waiting for services to be healthy..."
sleep 5

for i in {1..12}; do
    if docker compose -f deploy/docker-compose.prod.yml ps | grep -q "healthy"; then
        info "  Services healthy"
        break
    fi
    [[ "$i" -eq 12 ]] && error "Services did not become healthy in time"
    sleep 5
done

# ─────────────────────────────────────────────────────────────────────────────
# STEP 8 — NemoClaw / OpenClaw agent runtime
# ─────────────────────────────────────────────────────────────────────────────
info "Step 8 — Installing NemoClaw agent runtime"
if ! command -v openclaw &>/dev/null && ! command -v openshell &>/dev/null; then
    warn "NemoClaw/OpenClaw not found. Attempting install..."
    # Install via NVIDIA NemoClaw installer (requires NVIDIA GPU drivers on host)
    curl -fsSL https://www.nvidia.com/nemoclaw.sh | bash || \
        warn "NemoClaw install failed — install manually if NVIDIA GPU is required."
else
    info "  OpenClaw already installed"
fi

# ─────────────────────────────────────────────────────────────────────────────
# STEP 9 — NemoClaw agent sandboxes
# ─────────────────────────────────────────────────────────────────────────────
info "Step 9 — Creating NemoClaw agent sandboxes"
cd "$APP_DIR"
if command -v openshell &>/dev/null; then
    sudo -u "$APP_USER" bash scripts/setup-agents.sh
    sudo -u "$APP_USER" bash scripts/deploy-workspaces.sh
else
    warn "openshell not available — skipping sandbox creation. Run manually after NemoClaw install."
fi

# ─────────────────────────────────────────────────────────────────────────────
# STEP 10 — Coordination API: npm install & DB migration
# ─────────────────────────────────────────────────────────────────────────────
info "Step 10 — Installing Coordination API dependencies and running migrations"
cd "$APP_DIR/coordination-api"
sudo -u "$APP_USER" npm install --omit=dev
sudo -u "$APP_USER" bash -c "source $APP_DIR/.env && npm run db:migrate"

# ─────────────────────────────────────────────────────────────────────────────
# STEP 11 — Systemd service
# ─────────────────────────────────────────────────────────────────────────────
info "Step 11 — Installing systemd service"
# Patch working directory in service file to production path
sed "s|/opt/lattice24|$APP_DIR|g" \
    "$APP_DIR/deploy/lattice24-api.service" \
    > /etc/systemd/system/lattice24-api.service

systemctl daemon-reload
systemctl enable lattice24-api
systemctl restart lattice24-api

sleep 3
if systemctl is-active --quiet lattice24-api; then
    info "  lattice24-api service is running"
else
    warn "  Service may have failed — check: journalctl -u lattice24-api -n 50"
fi

# ─────────────────────────────────────────────────────────────────────────────
# STEP 12 — Nginx + Let's Encrypt SSL
# ─────────────────────────────────────────────────────────────────────────────
info "Step 12 — Configuring Nginx and obtaining SSL certificate"

# Install nginx site config
sed "s/YOUR_DOMAIN/$DOMAIN/g" \
    "$APP_DIR/deploy/nginx.conf" \
    > /etc/nginx/sites-available/lattice24

ln -sf /etc/nginx/sites-available/lattice24 /etc/nginx/sites-enabled/lattice24
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl reload nginx

# Obtain Let's Encrypt certificate
certbot --nginx \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL" \
    -d "$DOMAIN"

# Set up auto-renewal
systemctl enable certbot.timer 2>/dev/null || true
(crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet") | crontab -

# Reload nginx with SSL config
systemctl reload nginx

# ─────────────────────────────────────────────────────────────────────────────
# STEP 13 — Health check
# ─────────────────────────────────────────────────────────────────────────────
info "Step 13 — Running health checks"
cd "$APP_DIR"

# API health
if curl -sf "http://localhost:3001/health" | grep -q '"ok"'; then
    info "  Coordination API: healthy"
else
    warn "  Coordination API: not responding on :3001"
fi

# HTTPS health
if curl -sf "https://$DOMAIN/health" | grep -q '"ok"'; then
    info "  HTTPS endpoint: healthy"
else
    warn "  HTTPS endpoint: not responding — check nginx and SSL"
fi

# Agent sandboxes
bash scripts/health-check.sh || warn "  Some agent sandboxes unhealthy — see above"

# ─────────────────────────────────────────────────────────────────────────────
echo ""
info "======================================================"
info " Lattice24 VPS setup complete!"
info "======================================================"
info " API:    https://$DOMAIN/api/"
info " Health: https://$DOMAIN/health"
info " Logs:   journalctl -u lattice24-api -f"
info " Docker: docker compose -f $APP_DIR/deploy/docker-compose.prod.yml ps"
info "======================================================"
