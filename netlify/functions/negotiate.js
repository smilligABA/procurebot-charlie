const fs = require('fs');
const path = require('path');

const PROMPT_CACHE = {};

function loadPrompt(mode) {
  if (PROMPT_CACHE[mode]) return PROMPT_CACHE[mode];
  const filename = mode + '.txt';
  const candidates = [
    path.join(__dirname, '..', '..', 'prompts', filename),
    path.join(process.cwd(), 'prompts', filename),
    path.join(__dirname, 'prompts', filename),
  ];
  let lastErr;
  for (const file of candidates) {
    try {
      const text = fs.readFileSync(file, 'utf8');
      PROMPT_CACHE[mode] = text;
      return text;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Prompt file not found: ' + filename);
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (e) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid JSON body' }),
    };
  }

  const mode = body.mode;
  if (mode !== 'collab' && mode !== 'comp') {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid or missing mode' }),
    };
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'ANTHROPIC_API_KEY not configured' }),
    };
  }

  let systemPrompt;
  try {
    systemPrompt = loadPrompt(mode);
  } catch (e) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to load system prompt: ' + e.message }),
    };
  }

  const payload = {
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: systemPrompt,
    messages: messages.length
      ? messages
      : [{ role: 'user', content: 'Please deliver your opening line now.' }],
  };

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: (data && data.error && data.error.message) || ('Anthropic API error: ' + response.status),
        }),
      };
    }

    const reply =
      Array.isArray(data.content) && data.content.length
        ? data.content.map((c) => c.text || '').join('').trim()
        : '';

    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reply: reply }),
    };
  } catch (e) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: e.message || 'Request failed' }),
    };
  }
};
