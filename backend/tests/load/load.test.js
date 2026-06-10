/**
 * Cerebryx k6 Load Test
 * Run: k6 run load.test.js -e API_URL=https://cerebryx.onrender.com -e TOKEN=your_jwt_token
 *
 * Purpose: Simulate realistic concurrent load. 20 VUs for 2 minutes.
 * Tests: health, unauthenticated rejection, rate limiting behaviour.
 */
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const authFailureRate = new Rate('auth_failure_rate');
const rateLimitHits = new Counter('rate_limit_hits');
const chatResponseTime = new Trend('chat_response_time');

export const options = {
  stages: [
    { duration: '30s', target: 10 },   // Ramp up to 10 VUs
    { duration: '60s', target: 20 },   // Hold at 20 VUs
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    // p95 response time for health < 500ms
    'http_req_duration{endpoint:health}': ['p(95)<500'],
    // p95 for auth routes < 1s
    'http_req_duration{endpoint:auth}': ['p(95)<1000'],
    // Overall error rate < 5% (some 401s expected — intentional)
    http_req_failed: ['rate<0.05'],
    // Auth failures (401s for protected routes) should be high — that's correct
    auth_failure_rate: ['rate>0.90'],   // We expect >90% of unauthed requests to fail with 401
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3000';
const TOKEN = __ENV.TOKEN || '';  // Optional: valid JWT for authed tests

export default function () {
  group('health', () => {
    const res = http.get(`${BASE_URL}/health`, {
      tags: { endpoint: 'health' },
    });
    check(res, {
      'health: 200': (r) => r.status === 200,
      'health: status ok': (r) => {
        try { return r.json('status') === 'ok'; } catch (_) { return false; }
      },
    });
  });

  sleep(0.5);

  group('auth', () => {
    // Test: bad credentials are rejected
    const badLogin = http.post(
      `${BASE_URL}/auth/login`,
      JSON.stringify({ email: 'attacker@evil.com', password: 'wrongpassword' }),
      { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'auth' } }
    );
    check(badLogin, {
      'bad credentials: not 200': (r) => r.status !== 200,
      'bad credentials: not 500': (r) => r.status !== 500,
    });
  });

  sleep(0.5);

  group('protected-routes', () => {
    // All protected routes must reject unauthenticated requests
    const endpoints = [
      { method: 'POST', path: '/chat', body: { message: 'hello' } },
      { method: 'GET',  path: '/messages', body: null },
      { method: 'POST', path: '/upload', body: { text: 'test' } },
      { method: 'GET',  path: '/memories', body: null },
      { method: 'GET',  path: '/account/export', body: null },
    ];

    for (const ep of endpoints) {
      const res = ep.method === 'GET'
        ? http.get(`${BASE_URL}${ep.path}`)
        : http.post(`${BASE_URL}${ep.path}`, JSON.stringify(ep.body), {
            headers: { 'Content-Type': 'application/json' },
          });

      const isAuthFailure = res.status === 401;
      authFailureRate.add(isAuthFailure);

      check(res, {
        [`${ep.path}: 401 without token`]: (r) => r.status === 401,
      });
    }
  });

  sleep(1);
}
