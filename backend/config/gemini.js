const { GoogleGenerativeAI } = require('@google/generative-ai');
const logger = require('../utils/logger');

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  logger.error('Missing GEMINI_API_KEY in environment variables');
  throw new Error('Missing GEMINI_API_KEY in environment variables');
}

const genAI = new GoogleGenerativeAI(apiKey);

/**
 * Returns a generative model instance. Respects GEMINI_MODEL env var or parameter.
 * @param {string} [modelName] - Optional explicit model name.
 * @returns {GenerativeModel} The model instance.
 */
function getModel(modelName) {
  const model = modelName || process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview';
  return genAI.getGenerativeModel({ model });
}

module.exports = { getModel };
