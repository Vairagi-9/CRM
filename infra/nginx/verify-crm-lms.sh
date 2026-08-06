#!/usr/bin/env bash
# Run ON THE SERVER: bash infra/nginx/verify-crm-lms.sh
set -euo pipefail

echo "=== nginx syntax ==="
sudo nginx -t

echo ""
echo "=== listeners (expect 80, 443, 5000 LMS upstream, 5200 CRM upstream) ==="
ss -tlnp 2>/dev/null | grep -E ':(80|443|5000|5200)\s' || true

echo ""
echo "=== direct Node (bypass nginx) ==="
curl -sS -o /dev/null -w "127.0.0.1:5000 -> %{http_code}\n" --connect-timeout 3 http://127.0.0.1:5000/ || echo "5000: UNREACHABLE"
curl -sS -o /dev/null -w "127.0.0.1:5200 -> %{http_code}\n" --connect-timeout 3 http://127.0.0.1:5200/ || echo "5200: UNREACHABLE"

echo ""
echo "=== nginx HTTP :80 (Host routing) ==="
curl -sS -o /dev/null -w "lms :80 -> %{http_code}\n" -H 'Host: lms.intellisolar.in' http://127.0.0.1/ || echo "lms :80 FAIL"
curl -sS -o /dev/null -w "crm :80 -> %{http_code} (expect 301)\n" -H 'Host: crm.intellisolar.in' http://127.0.0.1/ || echo "crm :80 FAIL"

echo ""
echo "=== nginx HTTPS :443 (SNI) ==="
curl -skS -o /dev/null -w "lms HTTPS -> %{http_code}\n" --resolve lms.intellisolar.in:443:127.0.0.1 https://lms.intellisolar.in/ || echo "lms HTTPS FAIL"
curl -skS -o /dev/null -w "crm HTTPS -> %{http_code}\n" --resolve crm.intellisolar.in:443:127.0.0.1 https://crm.intellisolar.in/ || echo "crm HTTPS FAIL"

echo ""
echo "=== TLS certificate subject (must match hostname) ==="
echo | openssl s_client -connect 127.0.0.1:443 -servername lms.intellisolar.in 2>/dev/null | openssl x509 -noout -subject 2>/dev/null || true
echo | openssl s_client -connect 127.0.0.1:443 -servername crm.intellisolar.in 2>/dev/null | openssl x509 -noout -subject 2>/dev/null || true

echo ""
echo "=== public URLs (from this machine, needs DNS + firewall) ==="
curl -sS -o /dev/null -w "https://lms.intellisolar.in -> %{http_code}\n" --connect-timeout 8 https://lms.intellisolar.in/ 2>&1 | tail -1 || true
curl -sS -o /dev/null -w "https://crm.intellisolar.in -> %{http_code}\n" --connect-timeout 8 https://crm.intellisolar.in/ 2>&1 | tail -1 || true

echo ""
echo "Done. Expect: 200 on HTTPS for both; CRM HTTP 301 to HTTPS."