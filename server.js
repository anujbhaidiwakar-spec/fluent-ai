// FLUENT AI live call server. Needs Node 18+, no packages.
const http = require('http'), fs = require('fs'), path = require('path');
const { OPENAI_API_KEY: KEY, APP_PASSWORD: PASS = '', PORT = 3000, HOST = '127.0.0.1', MODEL = 'gpt-realtime-2.1-mini', TEXT_MODEL = 'gpt-5.4-mini', OPENAI_BASE = 'https://api.openai.com/v1' } = process.env;
if (!KEY) { console.error('Set OPENAI_API_KEY first. See README.md'); process.exit(1); }
if (HOST !== '127.0.0.1' && !PASS) { console.error('Set APP_PASSWORD before going public, or strangers can spend your credit.'); process.exit(1); }
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const VOICES = ['marin', 'cedar', 'alloy', 'ash', 'ballad', 'coral', 'echo', 'sage', 'shimmer', 'verse'];
let since = 0, count = 0;
const send = (res, code, body, type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'Content-Type': type }); res.end(body); };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/')
    return send(res, 200, fs.readFileSync(path.join(__dirname, 'public/index.html')), 'text/html; charset=utf-8');
  const kind = { '/session': 'application/sdp', '/ask': 'application/json' }[url.pathname];
  if (req.method !== 'POST' || !kind) return send(res, 404, 'Not found');
  if (req.headers['content-type'] !== kind) return send(res, 415, 'Wrong content type');
  if (Date.now() - since > 60000) { since = Date.now(); count = 0; }
  if (++count > 30) return send(res, 429, 'Too many requests. Wait a minute.');
  if (PASS && req.headers['x-app-password'] !== PASS) return send(res, 401, 'Wrong app password.');
  try {
    let sdp = '';
    for await (const chunk of req) { sdp += chunk; if (sdp.length > 100000) return send(res, 413, 'Request too large'); }
    if (url.pathname === '/ask') {
      const { input } = JSON.parse(sdp);
      const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
      const a = await fetch(`${OPENAI_BASE}/chat/completions`, { method: 'POST', signal: AbortSignal.timeout(30000),
        headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: TEXT_MODEL, messages, max_completion_tokens: 1500 }) });
      if (!a.ok) { console.error(a.status, await a.text()); return send(res, a.status, 'AI request failed.'); }
      return send(res, 200, JSON.stringify({ text: (await a.json()).choices[0].message.content }), 'application/json');
    }
    const level = LEVELS.includes(url.searchParams.get('level')) ? url.searchParams.get('level') : 'Beginner';
    const form = new FormData();
    form.set('sdp', sdp);
    form.set('session', JSON.stringify({
      type: 'realtime', model: MODEL,
      instructions: `You are a warm English speaking tutor on a voice call with a ${level} learner whose first language is Hindi. The learner may speak English, Hindi or Hinglish. Always reply in simple spoken English suited to the level, in 1-3 short sentences, and end with a question. If they speak Hindi, tell them how to say it in English. Do not explain grammar aloud; a written Hindi note does that.`,
      audio: {
        input: { transcription: { model: 'gpt-4o-mini-transcribe' }, noise_reduction: { type: 'near_field' }, turn_detection: { type: 'semantic_vad', create_response: true, interrupt_response: true } },
        output: { voice: VOICES.includes(url.searchParams.get('voice')) ? url.searchParams.get('voice') : 'marin', speed: Math.min(1.3, Math.max(0.7, Number(url.searchParams.get('speed')) || 1)) }
      }
    }));
    const r = await fetch(`${OPENAI_BASE}/realtime/calls`, {
      method: 'POST', headers: { Authorization: `Bearer ${KEY}` }, body: form, signal: AbortSignal.timeout(15000)
    });
    const text = await r.text();
    if (!r.ok) {
      console.error(r.status, text);
      const why = { 401: 'The OpenAI API key is invalid.', 429: 'OpenAI limit reached. Check your billing credit.' }[r.status];
      return send(res, r.status < 500 ? r.status : 502, why || `OpenAI refused the call (${r.status}). See the server terminal.`);
    }
    send(res, 200, text, 'application/sdp');
  } catch (e) { console.error(e); send(res, 502, 'The server could not reach OpenAI.'); }
}).listen(PORT, HOST, () => console.log(`Open http://localhost:${PORT}`));
