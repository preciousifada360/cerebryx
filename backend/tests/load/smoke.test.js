/**
 * Cerebryx k6 Smoke Test
 * Run: k6 run smoke.test.js -e API_URL=https://cerebryx.onrender.com
 *
 * Purpose: Verify the API functions correctly at minimal load before scaling.
 * 1 VU, 30 seconds. All checks must pass at 100%.
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 1,
  duration: '30s',
  thresholds: {
    // p95 response time under 2s (allows for Render cold starts)
    http_req_duration: ['p(95)<2000'],
    // ~80% of requests are intentional 4xx (security checks: 401s, 400s, 404s).
    // Only flag if 5xx errors appear (real server failures).
    // Threshold: allow up to 85% "failures" since 4/5 requests per iter are rejection tests.
    http_req_failed: ['rate<0.85'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3000';

export default function () {
  // 1. Health check
  const health = http.get(`${BASE_URL}/health`);
  check(health, {
    'health: status 200': (r) => r.status === 200,
    'health: has status ok': (r) => r.json('status') === 'ok',
    'health: has timestamp': (r) => !!r.json('timestamp'),
    'health: has uptime': (r) => r.json('uptime') > 0,
  });

  sleep(1);

  // 2. Auth: missing body → 400
  const noBody = http.post(`${BASE_URL}/auth/login`, JSON.stringify({}), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(noBody, {
    'auth/login empty body: not 500': (r) => r.status !== 500,
    'auth/login empty body: 4xx': (r) => r.status >= 400 && r.status < 500,
  });

  sleep(1);

  // 3. Protected route without token → 401
  const noAuth = http.post(`${BASE_URL}/chat`, JSON.stringify({ message: 'hi' }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(noAuth, {
    'chat without token: 401': (r) => r.status === 401,
    'chat without token: json error': (r) => !!r.json('error'),
  });

  sleep(1);

  // 4. Upload without token → 401
  const uploadNoAuth = http.post(`${BASE_URL}/upload`, JSON.stringify({ text: 'test' }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(uploadNoAuth, {
    'upload without token: 401': (r) => r.status === 401,
  });

  sleep(1);

  // 5. 404 handler
  const notFound = http.get(`${BASE_URL}/this-route-does-not-exist`);
  check(notFound, {
    '404 handler: status 404': (r) => r.status === 404,
    '404 handler: json error': (r) => !!r.json('error'),
    '404 handler: not HTML': (r) => !r.body.includes('<html>'),
  });

  sleep(1);
}
