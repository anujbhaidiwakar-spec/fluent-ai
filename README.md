# FLUENT AI Live Call

## Setup
1. Install Node.js 18 or newer (nodejs.org).
2. At platform.openai.com, add billing credit and create an API key. This is separate from a ChatGPT subscription.
3. In this folder run:
   - Mac/Linux: `OPENAI_API_KEY=your_key node server.js`
   - Windows PowerShell: `$env:OPENAI_API_KEY="your_key"; node server.js`
4. Open http://localhost:3000 in your browser and open the Call tab and press Start Call.

This folder is the whole FLUENT AI app. Chat, translation and grammar now use your OpenAI key (`TEXT_MODEL`, default gpt-5.4-mini: $0.75 input, $4.50 output per 1M tokens). Saved progress from the claude.ai version does not carry over.

## Use on a phone / put online
Deploy the folder to a Node host that provides HTTPS. Set `OPENAI_API_KEY`, `HOST=0.0.0.0` and a long `APP_PASSWORD`.
Never put the API key in index.html. Set a spending limit or alert in your OpenAI account.
The single shared password is for personal use, not for a public product.

## Cost (estimate)
gpt-realtime-2.1-mini, per 1M audio tokens: $10 input, $20 output. A 10-minute call is roughly US$0.15-0.40,
plus transcription (about $0.003 per minute) and small Hindi-note charges. Longer calls cost more per minute as history grows.
For the higher-quality model set `MODEL=gpt-realtime-2.1` ($32 input, $64 output: about 3x the price).
Check current prices at developers.openai.com/api/docs/pricing. Hosting may cost extra.
