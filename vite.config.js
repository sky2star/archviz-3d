import { defineConfig } from 'vite';

/**
 * 读取 HTTP 请求体 JSON
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

/**
 * 统一规范化 OpenAI 兼容或 Anthropic 接口地址
 */
function resolveEndpoint(provider, baseUrl) {
  const clean = (baseUrl || '').trim().replace(/\/+$/, '');
  if (provider === 'anthropic') {
    if (clean.endsWith('/messages')) return clean;
    if (clean.endsWith('/v1')) return `${clean}/messages`;
    return `${clean}/v1/messages`;
  }
  // OpenAI 兼容接口（OpenAI / DeepSeek / OpenRouter / Qwen / Ollama / 各类中转）
  if (clean.endsWith('/chat/completions')) return clean;
  if (clean.endsWith('/v1')) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

async function callUpstreamLLM({ provider, baseUrl, apiKey, model, systemPrompt, userPrompt, temperature = 0.2, maxTokens = 6500 }) {
  if (!baseUrl || !model) {
    throw new Error('请先在「API 配置」中填写 Base URL 与 Model 名称');
  }
  const url = resolveEndpoint(provider, baseUrl);

  if (provider === 'anthropic') {
    const headers = {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    };
    if (apiKey) headers['x-api-key'] = apiKey;

    const resp = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      })
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
      throw new Error(`上游 API 返回错误：${msg}`);
    }
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    return { text, usage: data.usage || null };
  }

  // OpenAI 兼容协议
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const body = {
    model,
    temperature,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  };
  if (maxTokens) body.max_tokens = maxTokens;

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    throw new Error(`上游 API 返回错误：${msg}`);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('上游模型未返回有效文本内容，请检查模型名与接口格式');
  }
  return { text: content, usage: data.usage || null };
}

function isLoopbackAddress(addr) {
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function llmProxyPlugin() {
  return {
    name: 'archviz-llm-proxy',
    configureServer(server) {
      // 1. 测试 API 连通性（仅允许本机回环调用）
      server.middlewares.use('/api/llm-test', async (req, res) => {
        if (!isLoopbackAddress(req.socket?.remoteAddress)) {
          return sendJson(res, 403, { ok: false, error: '仅允许本机访问代理接口' });
        }
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method Not Allowed' });
        try {
          const cfg = await readJsonBody(req);
          const result = await callUpstreamLLM({
            provider: cfg.provider || 'openai',
            baseUrl: cfg.baseUrl,
            apiKey: cfg.apiKey,
            model: cfg.model,
            systemPrompt: 'You are a concise connectivity test responder.',
            userPrompt: 'Reply with exactly: OK',
            temperature: 0,
            maxTokens: 20
          });
          sendJson(res, 200, { ok: true, reply: result.text.trim().slice(0, 60) });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err.message || String(err) });
        }
      });

      // 2. 生成论文 3D 场景 JSON（仅允许本机回环调用）
      server.middlewares.use('/api/llm-generate', async (req, res) => {
        if (!isLoopbackAddress(req.socket?.remoteAddress)) {
          return sendJson(res, 403, { ok: false, error: '仅允许本机访问代理接口' });
        }
        if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method Not Allowed' });
        try {
          const payload = await readJsonBody(req);
          const result = await callUpstreamLLM({
            provider: payload.provider || 'openai',
            baseUrl: payload.baseUrl,
            apiKey: payload.apiKey,
            model: payload.model,
            systemPrompt: payload.systemPrompt,
            userPrompt: payload.userPrompt,
            temperature: payload.temperature ?? 0.2,
            maxTokens: payload.maxTokens ?? 7500
          });
          sendJson(res, 200, { ok: true, text: result.text, usage: result.usage });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err.message || String(err) });
        }
      });
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [llmProxyPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    open: false
  }
});
