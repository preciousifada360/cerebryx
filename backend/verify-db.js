/**
 * Day 2 — Database Verification Script
 * Run this AFTER executing schema.sql in Supabase SQL Editor.
 * Tests that all tables, functions, and the DB connection work.
 */

require('dotenv').config();
const { supabase } = require('./config/db');

async function verify() {
  console.log('=== Cerebryx Day 2 — Database Verification ===\n');
  let passed = 0;
  let failed = 0;

  // Test 1: Connection
  try {
    const { data, error } = await supabase.from('users').select('id').limit(1);
    if (error && error.code !== 'PGRST116') throw error;
    console.log('✓ Supabase connection works');
    passed++;
  } catch (err) {
    console.log('✗ Supabase connection FAILED:', err.message);
    failed++;
  }

  // Test 2: Users table exists
  try {
    const { data, error } = await supabase.from('users').select('id').limit(0);
    if (error) throw error;
    console.log('✓ users table exists');
    passed++;
  } catch (err) {
    console.log('✗ users table MISSING:', err.message);
    failed++;
  }

  // Test 3: Sessions table exists
  try {
    const { data, error } = await supabase.from('sessions').select('id').limit(0);
    if (error) throw error;
    console.log('✓ sessions table exists');
    passed++;
  } catch (err) {
    console.log('✗ sessions table MISSING:', err.message);
    failed++;
  }

  // Test 4: Messages table exists
  try {
    const { data, error } = await supabase.from('messages').select('id').limit(0);
    if (error) throw error;
    console.log('✓ messages table exists');
    passed++;
  } catch (err) {
    console.log('✗ messages table MISSING:', err.message);
    failed++;
  }

  // Test 5: Embeddings table exists
  try {
    const { data, error } = await supabase.from('embeddings').select('id').limit(0);
    if (error) throw error;
    console.log('✓ embeddings table exists');
    passed++;
  } catch (err) {
    console.log('✗ embeddings table MISSING:', err.message);
    failed++;
  }

  // Test 6: Embeddings table has correct columns
  try {
    const { data, error } = await supabase
      .from('embeddings')
      .select('id, user_id, message_id, chunk_text, chunk_hash, retrieval_count, source_label, created_at')
      .limit(0);
    if (error) throw error;
    console.log('✓ embeddings table has all required columns');
    passed++;
  } catch (err) {
    console.log('✗ embeddings columns WRONG:', err.message);
    failed++;
  }

  // Test 7: search_memories function exists
  try {
    // Create a dummy 1536-dim vector for the test
    const dummyVector = new Array(1536).fill(0);
    const vectorString = `[${dummyVector.join(',')}]`;

    const { data, error } = await supabase.rpc('search_memories', {
      p_user_id: '00000000-0000-0000-0000-000000000000',
      p_query_vector: vectorString,
      p_limit: 1,
      p_min_similarity: 0.75,
    });

    if (error && error.message.includes('not exist')) throw error;
    console.log('✓ search_memories function exists');
    passed++;
  } catch (err) {
    console.log('✗ search_memories function MISSING:', err.message);
    failed++;
  }

  // Test 8: increment_retrieval_count function exists
  try {
    const { data, error } = await supabase.rpc('increment_retrieval_count', {
      p_ids: [],
    });
    if (error && error.message.includes('not exist')) throw error;
    console.log('✓ increment_retrieval_count function exists');
    passed++;
  } catch (err) {
    console.log('✗ increment_retrieval_count function MISSING:', err.message);
    failed++;
  }

  // Summary
  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);

  if (failed === 0) {
    console.log('\n🎉 All checks passed! Database is ready for Day 3.');
  } else {
    console.log('\n⚠️  Some checks failed. Run schema.sql in Supabase SQL Editor first.');
  }

  process.exit(failed > 0 ? 1 : 0);
}

verify();
