// Read-only bridge diagnostics. No cloud resources or jobs are created.
import nextEnv from '@next/env';
import { pathToFileURL } from 'node:url';

const APS = 'https://developer.api.autodesk.com';
const SITE = 'https://design.alazab.com';

export async function checkBridge(env, fetcher = fetch, publicOnly = false) {
  const results = [];
  const add = (check, status, detail, required = false) => {
    results.push({ check, status, detail, required });
  };
  async function request(url, options = {}) {
    try {
      const r = await fetcher(url, { ...options, redirect: 'manual', signal: AbortSignal.timeout(15000) });
      const body = await r.json().catch(() => null);
      return { http: r.status, body, headers: r.headers };
    } catch {
      return { http: 0, body: null, headers: new Headers() };
    }
  }
  function report(name, r, valid, required = false) {
    const ok = r.http >= 200 && r.http < 300 && valid;
    const code = r.body?.code;
    const safeCode = typeof code === 'number' || (typeof code === 'string' && /^\d{1,8}$/.test(code)) ? ' / code ' + code : '';
    add(name, ok ? 'PASS' : 'FAIL', 'HTTP ' + r.http + safeCode + (r.http === 200 && !valid ? ' / unexpected response' : ''), required);
  }
  const health = await request(SITE + '/api/health');
  report('Site + database', health, health.body?.status === 'ok' && health.body?.checks?.database === 'ok' && health.body?.checks?.config === 'ok', true);
  const jwks = await request(SITE + '/.well-known/jwks.json');
  const keys = jwks.body?.keys;
  report('Public JWKS', jwks, Array.isArray(keys) && keys.length > 0 && keys.every(k => k.kty && k.kid && !['d','p','q','dp','dq','qi','oth','k'].some(prop => prop in k)), false);
  const login = await request(SITE + '/api/aps/login');
  let redirectOK = false;
  try {
    const url = new URL(login.headers.get('location'));
    redirectOK = url.origin === APS && url.pathname === '/authentication/v2/authorize' &&
      url.searchParams.get('redirect_uri') === SITE + '/api/aps/callback' &&
      !!url.searchParams.get('state') && !!url.searchParams.get('client_id');
  } catch {}
  add('OAuth browser entry', [302,303,307,308].includes(login.http) && redirectOK ? 'PASS' : 'FAIL', 'HTTP ' + login.http, true);
  if (publicOnly) return results;

  for (const [label, idName, secretName, required] of [
    ['APS', 'APS_CLIENT_ID', 'APS_CLIENT_SECRET', true],
    ['AUTODESK SERVER', 'AUTODESK_SERVER_ID', 'AUTODESK_SERVER_SECRET', false],
    ['AUTODESK CLIENT', 'AUTODESK_CLINET_ID', 'AUTODESK_CLINET_SECRET', false],
  ]) {
    const id = env[idName], secret = env[secretName];
    if (!id || !secret) {
      add(label + ' credentials', required ? 'FAIL' : 'SKIP', 'Missing environment configuration', required);
      continue;
    }
    async function token(scope, name, mustPass) {
      const response = await request(APS + '/authentication/v2/token', {
        method: 'POST', headers: {
          Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json'
        }, body: new URLSearchParams({ grant_type: 'client_credentials', scope })
      });
      const value = response.body?.access_token;
      report(label + ' OAuth ' + name, response, typeof value === 'string' && value.length > 0, mustPass);
      return response.http === 200 && typeof value === 'string' && value ? value : null;
    }
    const read = await token('bucket:read data:read', 'Data', required);
    if (read) {
      const r = await request(APS + '/oss/v2/buckets?limit=1', { headers: { Authorization: 'Bearer ' + read } });
      report(label + ' Object Storage', r, Array.isArray(r.body?.items), required);
    }
    const automation = await token('code:all', 'Automation', required);
    if (automation) {
      const r = await request(APS + '/da/us-east/v3/engines', { headers: { Authorization: 'Bearer ' + automation } });
      report(label + ' Automation engines', r, Array.isArray(r.body?.data) && r.body.data.length > 0, required);
    }
    const hub = env.FORMA_HUB_ID?.replace(/^b\./, '');
    if (hub) {
      const account = await token('account:read', 'Forma', false);
      if (account) {
        const r = await request(APS + '/hq/v1/accounts/' + encodeURIComponent(hub) + '/users?limit=1', {headers: { Authorization: 'Bearer ' + account }});
        report(label + ' Forma account access', r, Array.isArray(r.body) || Array.isArray(r.body?.results), false);
      }
    } else add(label + ' Forma account access', 'SKIP', 'Hub not configured');
  }
  for (const name of ['AUTODESK_TOKEN','AUTODESK_CONN','AUTODESK_PROD','AUTODESK_SHOP','AUTODESK_API']) {
    add(name, env[name] ? 'PRESENT' : 'SKIP', 'Presence only; service not validated');
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const publicOnly = process.argv.includes('--public-only');
  if (!publicOnly) nextEnv.loadEnvConfig(process.cwd());
  const results = await checkBridge(process.env, fetch, publicOnly);
  for (const r of results) console.log('[' + r.status + '] ' + r.check + ': ' + r.detail);
  const failed = results.some(r => r.required && r.status !== 'PASS');
  console.log((publicOnly ? 'PUBLIC ROUTES' : 'CORE BRIDGE') + (failed ? ': FAIL' : ': PASS'));
  if (results.some(r => !r.required && r.status === 'FAIL')) console.log('Additional integrations: failures reported separately');
  if (publicOnly) console.log('Public routes only; APS credentials and services were not tested.');
  process.exitCode = failed ? 1 : 0;
}
