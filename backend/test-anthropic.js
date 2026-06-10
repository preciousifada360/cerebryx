require('dotenv').config();
const { anthropic } = require('./config/anthropic');

async function test() {
  console.log('Testing Anthropic client initialization...');
  console.log('Base URL:', process.env.ANTHROPIC_BASE_URL);
  
  try {
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [
        { role: 'user', content: 'Hello Claude! Tell me a fun fact.' }
      ]
    });
    
    console.log('Response from Claude:');
    console.log(response.content[0].text);
  } catch (error) {
    console.error('Error calling Anthropic Claude API:');
    if (error.status) {
      console.error(`HTTP Status: ${error.status}`);
    }
    console.error(error.message);
  }
}

test();
