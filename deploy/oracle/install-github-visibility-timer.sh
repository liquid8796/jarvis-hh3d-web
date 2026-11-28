#!/usr/bin/env bash
# Native API-only timer; repository visibility stays schedulable even while all workflows are private.
set -euo pipefail
if [[ $(id -u) -ne 0 ]]; then echo "Run with sudo/root" >&2; exit 1; fi
install -d -m 0755 /usr/local/libexec
cat > /usr/local/libexec/jarvis-github-visibility.sh <<'RUNNER'
#!/usr/bin/env bash
set -euo pipefail
visibility_port="$(grep -oE '127[.]0[.]0[.]1:[0-9]+' /etc/caddy/upstream.conf | head -n1 | cut -d: -f2)"
visibility_token="$(grep -m1 '^CRON_SECRET=' /opt/jarvis/shared/.env | cut -d= -f2-)"
if [[ ! "$visibility_port" =~ ^300[01]$ || -z "$visibility_token" ]]; then
  echo "Visibility scheduler: invalid active port or missing CRON_SECRET" >&2
  exit 1
fi
# Send the header through stdin so the token is absent from process arguments.
printf 'header = "Authorization: Bearer %s"\n' "$visibility_token" |
  curl --config - --fail-with-body --silent --show-error --max-time 60 \
    "http://127.0.0.1:$visibility_port/api/cron/github-visibility"
RUNNER
chmod 0755 /usr/local/libexec/jarvis-github-visibility.sh
cat > /etc/systemd/system/jarvis-github-visibility.service <<'SERVICE'
[Unit]
Description=Jarvis HH3D workflow repository visibility schedule (API only)
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=jarvis
Group=jarvis
ExecStart=/usr/local/libexec/jarvis-github-visibility.sh
TimeoutStartSec=70
NoNewPrivileges=true
SERVICE
cat > /etc/systemd/system/jarvis-github-visibility.timer <<'TIMER'
[Unit]
Description=Apply workflow repository visibility schedule every minute

[Timer]
OnCalendar=*-*-* *:*:00
AccuracySec=1s
Persistent=true
Unit=jarvis-github-visibility.service

[Install]
WantedBy=timers.target
TIMER
bash -n /usr/local/libexec/jarvis-github-visibility.sh
systemd-analyze verify /etc/systemd/system/jarvis-github-visibility.service /etc/systemd/system/jarvis-github-visibility.timer
systemctl daemon-reload
systemctl enable --now jarvis-github-visibility.timer
systemctl restart jarvis-github-visibility.timer
systemctl list-timers --all jarvis-github-visibility.timer --no-pager
