const logger = require('./logger');

/**
 * Executes an asynchronous operation with retry logic and exponential backoff.
 *
 * @param {Function} fn - The asynchronous function/operation to execute.
 * @param {string} [contextName='Operation'] - Context name of the operation for logging.
 * @param {number} [maxRetries=3] - Maximum retry attempts.
 * @param {number} [initialBackoffMs=1000] - Initial delay backoff in milliseconds.
 * @returns {Promise<any>} Resolves to the result of the function execution.
 */
async function withRetry(fn, contextName = 'Operation', maxRetries = 3, initialBackoffMs = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      logger.warn(
        { err: error.message, attempt, context: contextName },
        `Retry utility: ${contextName} attempt ${attempt} failed`
      );

      if (attempt === maxRetries) {
        logger.error(
          { err: error.message, context: contextName },
          `Retry utility: ${contextName} failed permanently after ${maxRetries} attempts`
        );
        throw error;
      }

      // Exponential backoff: 1s, 2s, 4s...
      const delay = initialBackoffMs * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

module.exports = { withRetry };
