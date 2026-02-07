const express = require('express');
const fetch = require('node-fetch');
const fs = require('fs');
const router = express.Router();

// Helper to load API key from env or local file
function loadApiKey() {
  if (process.env.CHAT_API_KEY) return process.env.CHAT_API_KEY;
  try {
    const key = fs.readFileSync('./chat_api_key.txt', 'utf8').trim();
    if (key) return key;
  } catch (e) {
    // ignore
  }
  return null;
}

router.post('/', async (req, res) => {
  try {
    const { message, userType, context } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, message: 'Missing message' });
    }

    const apiKey = loadApiKey();
    if (!apiKey) {
      return res.status(500).json({ success: false, message: 'Chat API key not configured on server. Set CHAT_API_KEY env var or create chat_api_key.txt' });
    }

    // Build a concise system prompt specialized for the blood donation portal
    const systemPrompt = `You are a concise, helpful assistant specialized in blood donation portals. Answer user questions clearly and briefly. For requests that need personal or database data, instruct the user how to view it in the dashboard. Keep answers short (1-4 sentences) unless asked for more detail.`;

    // Detect API provider based on key prefix (gsk_ = Groq, sk- = OpenAI)
    const isGroq = apiKey.startsWith('gsk_');
    const endpoint = isGroq 
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';
    // Use currently supported Groq models as of Nov 2025
    const model = isGroq ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';

    const payload = {
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      max_tokens: 600,
      temperature: 0.2
    };

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error('Chat API error', resp.status, errText);
      return res.status(502).json({ success: false, message: 'Chat provider error', detail: errText });
    }

    const data = await resp.json();
    const assistantMsg = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || null;

    return res.json({ success: true, reply: assistantMsg });
  } catch (error) {
    console.error('Chat route error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
