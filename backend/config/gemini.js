const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  logger.error('Missing GEMINI_API_KEY in environment variables');
  throw new Error('Missing GEMINI_API_KEY in environment variables');
}

const genAI = new GoogleGenerativeAI(apiKey);

/**
 * Returns a generative model instance for gemini-3.1-flash-lite-preview.
 * @returns {GenerativeModel} The model instance.
 */
function getModel() {
  return genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite-preview' });
}

module.exports = { getModel };
