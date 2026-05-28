const { OpenAI } = require('openai');
const logger = require('../utils/logger');

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  logger.error('Missing OPENAI_API_KEY in environment variables');
  throw new Error('Missing OPENAI_API_KEY in environment variables');
}

const openai = new OpenAI({
  apiKey,
  timeout: 30000, // 30 seconds default request timeout
});

module.exports = { openai };
