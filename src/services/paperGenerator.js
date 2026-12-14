const API_CONFIG_KEY = 'archviz_api_config_v1';
const CUSTOM_PAPERS_KEY = 'archviz_custom_papers_v1';

export const PROVIDER_PRESETS = [
  {
    id: 'openai',
    name: 'OpenAI',
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    provider: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat'
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    provider: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-7-sonnet-20250219'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    provider: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'anthropic/claude-3.7-sonnet'
  },
  {
    id: 'ollama',
    name: '本地 Ollama',
    provider: 'openai',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen2.5:14b'
  }
];

export function loadApiConfig() {
  try {
    const raw = localStorage.getItem(API_CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return {
    provider: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o'
  };
}

export function saveApiConfig(cfg) {
  localStorage.setItem(API_CONFIG_KEY, JSON.stringify(cfg));
}

export function loadCustomPapers() {
  try {
    const raw = localStorage.getItem(CUSTOM_PAPERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveCustomPapers(list) {
  localStorage.setItem(CUSTOM_PAPERS_KEY, JSON.stringify(list));
}

/**
 * 从模型输出中稳健提取 JSON（兼容 <think> 推理块与 ```json 围栏）
 */
export function extractJsonFromModelText(rawText) {
  let cleaned = (rawText || '').trim();
  // 剥离推理模型的 <think>...</think> 思考过程
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // 优先匹配 ```json ... ``` 代码块
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced) {
    cleaned = fenced[1].trim();
  }

  // 若前后仍有自然语言，截取最外层 { ... }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
}

/**
 * 校验并温和自动修复大模型输出的 PaperSceneSpec，防止 minor 字段遗漏导致渲染失败
 */
export function validateAndNormalizeSpec(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('模型输出根节点不是合法 JSON 对象');
  }
  if (!spec.meta || !spec.meta.title) {
    throw new Error('缺少 meta.title 字段');
  }
  if (!Array.isArray(spec.entities) || spec.entities.length === 0) {
    throw new Error('entities 必须为非空数组');
  }
  if (!Array.isArray(spec.stages) || spec.stages.length !== 5) {
    throw new Error(`stages 必须严格包含 5 个阶段 (0~4)，当前为 ${spec.stages?.length ?? 0} 个`);
  }

  spec.id = spec.id || `paper-${Date.now()}`;
  spec.meta.venue = spec.meta.venue || 'AI 解构';
  spec.meta.insight = spec.meta.insight || spec.meta.title;
  spec.legend = Array.isArray(spec.legend) ? spec.legend : [];
  spec.links = Array.isArray(spec.links) ? spec.links : [];

  const gridSizeMap = new Map();
  for (const ent of spec.entities) {
    if (!Array.isArray(ent.pos) || ent.pos.length !== 3) ent.pos = [0, 0.24, 0];
    if (!Array.isArray(ent.size) || ent.size.length !== 3) ent.size = [3, 0.8, 2];
    if (ent.kind === 'memory_grid') {
      const rows = Math.max(1, Math.min(6, Number(ent.grid?.rows) || 2));
      const cols = Math.max(1, Math.min(6, Number(ent.grid?.cols) || 4));
      ent.grid = { rows, cols };
      gridSizeMap.set(ent.id, rows * cols);
    }
  }

  const defaultLabels = ['底层部件', '核心问题', '现有局限', '本文方案', '动态运行'];
  spec.stages.forEach((st, idx) => {
    st.step = idx;
    st.shortLabel = st.shortLabel || defaultLabels[idx];
    st.tag = st.tag || `0${idx} · ${st.shortLabel}`;
    st.title = st.title || st.shortLabel;
    st.summary = st.summary || '';
    st.keyPoints = Array.isArray(st.keyPoints) ? st.keyPoints : [];
    st.camera = st.camera && Array.isArray(st.camera.pos) && Array.isArray(st.camera.target)
      ? st.camera
      : { pos: [0, 15.5, 16], target: [0, 0.4, 0] };

    // 对齐 gridCells 长度，避免模型少写或漏写一格
    if (st.gridCells && typeof st.gridCells === 'object') {
      for (const [entId, arr] of Object.entries(st.gridCells)) {
        const expected = gridSizeMap.get(entId);
        if (!expected || !Array.isArray(arr)) continue;
        while (arr.length < expected) {
          arr.push({ state: 'free', text: '', sub: '' });
        }
        if (arr.length > expected) {
          st.gridCells[entId] = arr.slice(0, expected);
        }
      }
    }
  });

  return spec;
}

function resolveDirectEndpoint(provider, baseUrl) {
  const clean = (baseUrl || '').trim().replace(/\/+$/, '');
  if (provider === 'anthropic') {
    if (clean.endsWith('/messages')) return clean;
    if (clean.endsWith('/v1')) return `${clean}/messages`;
    return `${clean}/v1/messages`;
  }
  if (clean.endsWith('/chat/completions')) return clean;
  if (clean.endsWith('/v1')) return `${clean}/chat/completions`;
  return `${clean}/v1/chat/completions`;
}

/**
 * 纯静态托管环境（如 GitHub Pages）下的浏览器直连调用
 */
async function callDirectFromBrowser({ provider, baseUrl, apiKey, model, systemPrompt, userPrompt, temperature, maxTokens }) {
  if (!baseUrl || !model) {
    throw new Error('请先在「API 配置」中填写 Base URL 与 Model 名称');
  }
  const url = resolveDirectEndpoint(provider, baseUrl);

  let resp;
  try {
    if (provider === 'anthropic') {
      const headers = {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      };
      if (apiKey) headers['x-api-key'] = apiKey;
      resp = await fetch(url, {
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
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      resp = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        })
      });
    }
  } catch {
    throw new Error('在线静态版直连该 API 被浏览器 CORS 拦截。请改用支持 CORS 的接口（如 OpenAI / DeepSeek / OpenRouter），或在本地运行 npm run dev 使用零 CORS 代理。');
  }

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    throw new Error(`上游 API 返回错误：${msg}`);
  }

  if (provider === 'anthropic') {
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    return { text, usage: data.usage || null };
  }
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('上游模型未返回有效文本内容，请检查模型名与接口格式');
  return { text, usage: data.usage || null };
}

export async function testApiConnection(config) {
  if (!import.meta.env.DEV) {
    const res = await callDirectFromBrowser({
      provider: config.provider || 'openai',
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      systemPrompt: 'You are a concise connectivity test responder.',
      userPrompt: 'Reply with exactly: OK',
      temperature: 0,
      maxTokens: 20
    });
    return { ok: true, reply: res.text.trim().slice(0, 60) };
  }

  const resp = await fetch('/api/llm-test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data.ok) {
    throw new Error(data.error || `测试失败 (HTTP ${resp.status})`);
  }
  return data;
}

export async function generatePaperVisualization({ config, systemPrompt, paperText, focusHint }) {
  const userParts = [];
  if (focusHint && focusHint.trim()) {
    userParts.push(`【读者特别关注点】：${focusHint.trim()}\n`);
  }
  userParts.push('【论文正文如下】：\n');
  userParts.push(paperText);
  userParts.push('\n\n请严格遵循 System Prompt 中的五条可理解性铁律与盲看测试，只输出一个合法的 PaperSceneSpec JSON 代码块。');

  const userPrompt = userParts.join('\n');
  let rawModelText = '';
  let usage = null;

  if (!import.meta.env.DEV) {
    const directRes = await callDirectFromBrowser({
      provider: config.provider || 'openai',
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      systemPrompt,
      userPrompt,
      temperature: 0.2,
      maxTokens: 7800
    });
    rawModelText = directRes.text;
    usage = directRes.usage;
  } else {
    const resp = await fetch('/api/llm-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: config.provider,
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
        model: config.model,
        systemPrompt,
        userPrompt,
        temperature: 0.2,
        maxTokens: 7800
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || `模型生成失败 (HTTP ${resp.status})`);
    }
    rawModelText = data.text;
    usage = data.usage;
  }

  const parsed = extractJsonFromModelText(rawModelText);
  const normalized = validateAndNormalizeSpec(parsed);
  normalized._custom = true;
  normalized._createdAt = Date.now();
  return { spec: normalized, usage };
}
