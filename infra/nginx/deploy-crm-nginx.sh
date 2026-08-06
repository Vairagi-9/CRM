#!/usr/bin/env bash
# Run on the server (requires sudo). Installs CRM nginx vhost and obtains Let's Encrypt cert.
set -euo pipefail

REPO_NGINX="$(cd "$(dirname "$0")" && pwd)/crm.intellisolar.in.conf"
SITE_AVAIL="/etc/nginx/sites-available/crm"
SITE_EN="/etc/nginx/sites-enabled/crm"

echo "==> Installing nginx site from: $REPO_NGINX"
sudo cp "$REPO_NGINX" "$SITE_AVAIL"
sudo ln -sf "$SITE_AVAIL" "$SITE_EN"

echo "==> Testing nginx configuration"
sudo nginx -t

echo "==> Reloading nginx"
sudo systemctl reload nginx

echo "==> Obtain TLS certificate (interactive: email / ToS on first run)"
echo "    If DNS for crm.intellisolar.in does not point to this host yet, certbot will fail."
sudo certbot --nginx -d crm.intellisolar.in

echo "==> Final nginx test + reload"
sudo nginx -t
sudo systemctl reload nginx

echo "==> Verify certificate matches this host (should show CN=crm.intellisolar.in)"
echo | openssl s_client -connect 127.0.0.1:443 -servername crm.intellisolar.in 2>/dev/null \
  | openssl x509 -noout -subject 2>/dev/null || true

echo "Done. HTTPS: https://crm.intellisolar.in (proxied to 127.0.0.1:5200)"