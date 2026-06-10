const Anthropic = require('@anthropic-ai/sdk');
const logger = require('../utils/logger');

const apiKey = process.env.ANTHROPIC_API_KEY;
const baseURL = process.env.ANTHROPIC_BASE_URL;

if (!apiKey) {
  logger.error('Missing ANTHROPIC_API_KEY in environment variables');
  throw new Error('Missing ANTHROPIC_API_KEY in environment variables');
}

const config = {
  apiKey,
  timeout: 30000, // 30 seconds default request timeout
};

if (baseURL) {
  config.baseURL = baseURL;
}

const anthropic = new Anthropic(config);

module.exports = { anthropic };
