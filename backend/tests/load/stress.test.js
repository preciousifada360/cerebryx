/**
 * Cerebryx k6 Stress Test
 * Run: k6 run stress.test.js -e API_URL=https://cerebryx.onrender.com
 *
 * Purpose: Find the breaking point. Ramp to 50 VUs.
 * Watch for: p95 response time spiking, 5xx errors appearing, rate limiter triggering.
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const serverErrors = new Counter('server_errors_5xx');
const rateLimitResponses = new Counter('rate_limited_429');

export const options = {
  stages: [
    { duration: '1m',  target: 10 },   // Warm up
    { duration: '2m',  target: 30 },   // Moderate stress
    { duration: '2m',  target: 50 },   // Peak stress
    { duration: '1m',  target: 0 },    // Recovery
  ],
  thresholds: {
    // Health endpoint must stay responsive even under stress
    'http_req_duration{endpoint:health}': ['p(99)<3000'],
    // No unexpected 5xx errors
    server_errors_5xx: ['count<5'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3000';

export default function () {
  // Health — should always respond, even under stress
  const health = http.get(`${BASE_URL}/health`, {
    tags: { endpoint: 'health' },
  });

  if (health.status >= 500) serverErrors.add(1);
  if (health.status === 429) rateLimitResponses.add(1);

  check(health, {
    'health survives stress': (r) => r.status === 200,
  });

  sleep(0.2);

  // Spam unauthenticated chat — verify rate limiter fires before 500s
  const chat = http.post(
    `${BASE_URL}/chat`,
    JSON.stringify({ message: 'stress test message' }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  if (chat.status >= 500) serverErrors.add(1);
  if (chat.status === 429) rateLimitResponses.add(1);

  check(chat, {
    'chat: no 5xx under stress': (r) => r.status < 500,
    'chat: 401 or 429 (correct rejection)': (r) => r.status === 401 || r.status === 429,
  });

  sleep(0.3);
}
