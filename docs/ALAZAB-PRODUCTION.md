# ALAZAB Design Platform — production runbook

## Deployment contract

- Repository: AlazabDev/design, branch `production`.
- Public URL: https://design.alazab.com
- Registered APS Traditional Web App callback: `https://design.alazab.com/api/aps/callback`.
- Application: Next.js standalone, Node 24, one container, persistent SQLite volume.
- Container port 3000; host listener 127.0.0.1:3006 by default.
- The existing Nginx TLS vhost is the public ingress. Do not serve the repository from the webroot.
- This is a Forma portfolio and administration platform, not a model editor.

## First deployment (on authorized production server)

Do not run these commands on another server or overwrite an existing checkout.
Verify hostname, public IP, DNS, HTTPS, and free port 3006 first.

```bash
hostname -s
curl -4 -fsS https://api.ipify.org; echo
dig @8.8.8.8 design.alazab.com A +short
curl -fsS https://design.alazab.com/health
ss -ltn 'sport = :3006'
docker compose version
```

The intended first deployment is az-oci1 / 193.122.90.179. If the name/address differs, stop. If a listener exists, identify it before proceeding. If the source path already exists, inspect its remote and branch rather than cloning over it.

```bash
git clone --branch production --single-branch https://github.com/AlazabDev/design.git /var/www/core/design-app
cd /var/www/core/design-app
umask 077
test ! -e .env && cp .env.example .env
chmod 600 .env
nano .env
```

Enter real values in the private `.env` (never commit it):

```dotenv
APS_CLIENT_ID=
APS_CLIENT_SECRET=
APS_CALLBACK_URL=https://design.alazab.com/api/aps/callback
FORMA_HUB_ID=
FORMA_REGION=
DESIGN_PORT=3006
LENS_MODE=live
```

The Forma account/hub ID and region come from the target Forma account, not the APS developer hub or Autodesk user ID. Provision the APS app as a custom integration in the target account and verify its user permissions/entitlements. The five PAT variables used by other Autodesk services are not credentials this app consumes. Leave optional region blank until verified.

Run the verified GitHub CI checks or reproduce them before starting production: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:server-smoke` with Node 24. CI uses fixtures rather than a real Forma account.

```bash
docker compose -p alazab-design config --quiet
docker compose -p alazab-design up -d --build
docker compose -p alazab-design ps
curl -fsS http://127.0.0.1:3006/api/health
```

The readiness response is generic; HTTP 200 indicates configured database access, not a successful Autodesk login.

## Reverse proxy

Review the active HTTPS server block for design.alazab.com with `nginx -T`. Install `deploy/nginx/design-app.locations.conf` outside sites-enabled (for example /etc/nginx/snippets/alazab-design-app.conf) and include it in the design TLS server block **instead of its existing location /**. Remove only conflicting design-specific location definitions; preserve the existing SSL certificate, HTTP/ACME renewal block, and unrelated vhosts. Do not route APS to the old Express API. The snippet has an OAuth callback location with access logging disabled and a dedicated upload size limit.

```bash
nginx -t && systemctl reload nginx
curl -fsS https://design.alazab.com/api/health
curl -fsS https://alazab.com/health
```

Use a permitted Autodesk account to sign in through the public URL. Confirm redirect URL, actual hub identity, project sync and a small reporting extract with a Hub Admin. Verify that ordinary hub members are denied and Executive Overview cannot perform administration writes. Do not enable mutation features before that review.

## Release updates

Keep the existing compose project name and persistent volume. Never run compose down -v. 
```bash
cd /var/www/core/design-app
git status --short
git switch production
git pull --ff-only origin production
docker compose -p alazab-design config --quiet
docker compose -p alazab-design up -d --build
docker compose -p alazab-design ps
curl -fsS http://127.0.0.1:3006/api/health
curl -fsS https://design.alazab.com/api/health
```

Before a schema-changing release, preserve only non-reconstructible state (sessions where appropriate, review decisions, saved views, recipes, local audits and application settings) through an approved SQLite-consistent backup procedure; do not copy node_modules, build output, or caches that can be reconstructed. The current SQLite volume mixes cache and unique state, so do not delete it. Keep the private data volume and secrets outside the public webroot. Keep only one replica against this volume. If migrating from another compose project, identify its data volume before deploying and migrate deliberately.

## Follow-up architecture

Current access remains Hub Admin / Executive Overview only. Introducing designers, reviewers, and external clients requires explicit project membership authorization and per-project data filtering before broadening access to cached portfolio data. Do not convert project members into global administrators. Additional modules, multi-hub isolation, automated ingestion, encryption at rest/key lifecycle, and audit retention should be implemented as separately tested releases. JWKS for APS secret rotation is optional and should only be registered once a generated public key endpoint and matching private key lifecycle exist.
