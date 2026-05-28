/**
 * Day 3 — Authentication System Integration & Verification Script
 * Starts a local test instance of the Express server and executes
 * end-to-end verification of registration, login, JWT validation,
 * token rotation, replay protection, and session revocation.
 */

require('dotenv').config();
const app = require('./server');
const { supabase } = require('./config/db');
const authMiddleware = require('./middleware/auth');


async function runTests() {
  console.log('=== Cerebryx Day 3 — Authentication Verification ===\n');

  // Ensure test database state is clean before starting
  console.log('Cleaning up previous test data...');
  await supabase.from('users').delete().eq('email', 'test-auth@cerebryx.ai');
  console.log('✓ Database clean\n');

  // Start the server on a random free port
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const baseUrl = `http://localhost:${port}`;
    console.log(`Test server listening on ${baseUrl}\n`);

    let passed = 0;
    let failed = 0;

    let accessToken = '';
    let refreshToken = '';
    let rotatedAccessToken = '';
    let rotatedRefreshToken = '';

    try {
      // -------------------------------------------------------------
      // Test 1: User Registration
      // -------------------------------------------------------------
      console.log('Test 1: User Registration...');
      const registerRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test-auth@cerebryx.ai',
          password: 'password123',
        }),
      });

      const registerData = await registerRes.json();
      if (
        registerRes.status === 201 &&
        registerData.user?.email === 'test-auth@cerebryx.ai' &&
        registerData.accessToken &&
        registerData.refreshToken
      ) {
        console.log('✓ Registration successful');
        passed++;
      } else {
        console.log('✗ Registration failed:', registerRes.status, registerData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 2: Duplicate Registration Prevention
      // -------------------------------------------------------------
      console.log('\nTest 2: Duplicate Registration Prevention...');
      const dupRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test-auth@cerebryx.ai',
          password: 'password123',
        }),
      });

      const dupData = await dupRes.json();
      if (dupRes.status === 409 && dupData.code === 'EMAIL_EXISTS') {
        console.log('✓ Prevented duplicate registration with 409 Conflict');
        passed++;
      } else {
        console.log('✗ Failed to block duplicate registration:', dupRes.status, dupData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 3: User Login with Incorrect Password
      // -------------------------------------------------------------
      console.log('\nTest 3: Login Validation with Incorrect Credentials...');
      const badLoginRes = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test-auth@cerebryx.ai',
          password: 'wrongpassword',
        }),
      });

      const badLoginData = await badLoginRes.json();
      if (badLoginRes.status === 401 && badLoginData.code === 'INVALID_CREDENTIALS') {
        console.log('✓ Rejected bad credentials with 401 Unauthorized');
        passed++;
      } else {
        console.log('✗ Failed to reject bad credentials:', badLoginRes.status, badLoginData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 4: User Login with Correct Credentials
      // -------------------------------------------------------------
      console.log('\nTest 4: Login with Correct Credentials...');
      const loginRes = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test-auth@cerebryx.ai',
          password: 'password123',
        }),
      });

      const loginData = await loginRes.json();
      if (
        loginRes.status === 200 &&
        loginData.user?.email === 'test-auth@cerebryx.ai' &&
        loginData.accessToken &&
        loginData.refreshToken
      ) {
        console.log('✓ Login successful');
        accessToken = loginData.accessToken;
        refreshToken = loginData.refreshToken;
        passed++;
      } else {
        console.log('✗ Login failed:', loginRes.status, loginData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 5: Verify Auth Middleware (Protected Route Access)
      // -------------------------------------------------------------
      console.log('\nTest 5: Verify Auth Middleware (Valid Token)...');
      const protectedRes = await fetch(`${baseUrl}/auth/test-protected`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const protectedData = await protectedRes.json();
      if (protectedRes.status === 200 && protectedData.success && protectedData.userId) {
        console.log('✓ Access to protected route allowed, userId extracted');
        passed++;
      } else {
        console.log('✗ Access to protected route denied:', protectedRes.status, protectedData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 6: Verify Auth Middleware (Invalid Token)
      // -------------------------------------------------------------
      console.log('\nTest 6: Verify Auth Middleware (Invalid Token)...');
      const badTokenRes = await fetch(`${baseUrl}/auth/test-protected`, {
        headers: { Authorization: `Bearer malformedtoken` },
      });

      const badTokenData = await badTokenRes.json();
      if (badTokenRes.status === 401 && badTokenData.code === 'TOKEN_INVALID') {
        console.log('✓ Access blocked with 401 TOKEN_INVALID');
        passed++;
      } else {
        console.log('✗ Middleware failed to block malformed token:', badTokenRes.status, badTokenData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 7: Token Refresh (Rotation)
      // -------------------------------------------------------------
      console.log('\nTest 7: Token Refresh (Rotation)...');
      const refreshRes = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      const refreshData = await refreshRes.json();
      if (refreshRes.status === 200 && refreshData.accessToken && refreshData.refreshToken) {
        console.log('✓ Tokens rotated successfully');
        rotatedAccessToken = refreshData.accessToken;
        rotatedRefreshToken = refreshData.refreshToken;
        passed++;
      } else {
        console.log('✗ Token refresh failed:', refreshRes.status, refreshData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 8: Replay Attack Protection (Reusing Old Refresh Token)
      // -------------------------------------------------------------
      console.log('\nTest 8: Replay Attack Protection (Token Reused)...');
      const replayRes = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }), // Using old refreshToken
      });

      const replayData = await replayRes.json();
      if (replayRes.status === 401 && replayData.code === 'REFRESH_TOKEN_INVALID') {
        console.log('✓ Replay blocked with 401 REFRESH_TOKEN_INVALID');
        passed++;
      } else {
        console.log('✗ Failed to block replay attack:', replayRes.status, replayData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 9: Logout (Session Revocation)
      // -------------------------------------------------------------
      console.log('\nTest 9: Logout & Session Revocation...');
      const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${rotatedAccessToken}`,
        },
        body: JSON.stringify({ refreshToken: rotatedRefreshToken }),
      });

      const logoutData = await logoutRes.json();
      if (logoutRes.status === 200 && logoutData.message === 'Logged out') {
        console.log('✓ User logged out, refresh token revoked');
        passed++;
      } else {
        console.log('✗ Logout failed:', logoutRes.status, logoutData);
        failed++;
      }

      // -------------------------------------------------------------
      // Test 10: Revoked Token Usage
      // -------------------------------------------------------------
      console.log('\nTest 10: Access with Revoked Refresh Token...');
      const revokedRes = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rotatedRefreshToken }),
      });

      const revokedData = await revokedRes.json();
      if (revokedRes.status === 401 && revokedData.code === 'REFRESH_TOKEN_INVALID') {
        console.log('✓ Access blocked with 401 REFRESH_TOKEN_INVALID');
        passed++;
      } else {
        console.log('✗ Failed to block revoked refresh token:', revokedRes.status, revokedData);
        failed++;
      }

    } catch (err) {
      console.error('Unhandled test execution error:', err);
      failed++;
    } finally {
      // Clean up database test records
      console.log('\nCleaning up database test records...');
      await supabase.from('users').delete().eq('email', 'test-auth@cerebryx.ai');
      console.log('✓ Cleanup complete');

      // Shut down server
      console.log('Shutting down test server...');
      server.close(() => {
        console.log('Server offline');
        console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
        if (failed === 0) {
          console.log('\n🎉 E2E Authentication tests passed successfully!');
        } else {
          console.log('\n⚠️ Integration tests encountered errors.');
        }
        process.exit(failed > 0 ? 1 : 0);
      });
    }
  });
}

runTests().catch((err) => {
  console.error('Failed to run test suite:', err);
  process.exit(1);
});
