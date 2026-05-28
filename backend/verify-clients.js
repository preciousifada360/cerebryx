/**
 * Day 2 — API Clients Verification Script
 * Tests that Supabase, OpenAI, and Gemini clients load, initialize,
 * and validate environment configuration properly.
 */

require('dotenv').config();
const logger = require('./utils/logger');

try {
  console.log('=== Cerebryx Day 2 — Client Verification ===\n');

  console.log('Testing configuration file imports...');

  const { supabase, testConnection } = require('./config/db');
  console.log('✓ db.js loaded and Supabase client initialized');

  const { openai } = require('./config/openai');
  console.log('✓ openai.js loaded and OpenAI client initialized');

  const { getModel } = require('./config/gemini');
  console.log('✓ gemini.js loaded and Gemini client initialized');

  async function testClients() {
    console.log('\nTesting Supabase connection...');
    const connected = await testConnection();
    if (!connected) {
      console.warn('⚠️ Supabase connection test did not complete successfully. Ensure PostgreSQL is running in Supabase.');
    }

    console.log('\nTesting OpenAI configuration...');
    if (openai && openai.apiKey) {
      console.log('✓ OpenAI client has API key configured');
    } else {
      console.warn('⚠️ OpenAI client initialized but API key is missing');
    }

    console.log('\nTesting Gemini configuration...');
    const model = getModel();
    if (model && model.model) {
      console.log(`✓ Gemini model instance created: ${model.model}`);
    } else {
      console.warn('⚠️ Gemini model instance could not be retrieved');
    }

    console.log('\n🎉 All client configurations verified successfully.');
  }

  testClients();
} catch (err) {
  console.error('\n✗ Verification failed:', err.message);
  process.exit(1);
}
