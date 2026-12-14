import './style.css';
import { SceneEngine } from './engine/SceneEngine.js';
import { getSemanticColor } from './engine/palette.js';
import { BUILTIN_PAPERS } from './papers/index.js';
import { parsePaperFile, cleanPaperText } from './services/documentParser.js';
import {
  PROVIDER_PRESETS,
  loadApiConfig,
  saveApiConfig,
  loadCustomPapers,
  saveCustomPapers,
  extractJsonFromModelText,
  validateAndNormalizeSpec,
  testApiConnection,
  generatePaperVisualization
} from './services/paperGenerator.js';
import promptRawText from '../prompts/paper-to-3d-prompt.md?raw';

// 合并内置 3 篇经典论文 + 浏览器持久化的自定义生成论文
let customPapers = loadCustomPapers();
let papers = [...BUILTIN_PAPERS, ...customPapers];
let activePaperIndex = 0;
let activeStageIndex = 0;
let isPlaying = true;
let labelsVisible = true;
let apiConfig = loadApiConfig();

// DOM 引用
const canvasHost = document.getElementById('canvasHost');
const labelHost = document.getElementById('labelHost');
const paperSwitcher = document.getElementById('paperSwitcher');
const paperMetaCard = document.getElementById('paperMetaCard');
const stageBadge = document.getElementById('stageBadge');
const stageTitle = document.getElementById('stageTitle');
const stageSummary = document.getElementById('stageSummary');
const stagePoints = document.getElementById('stagePoints');
const metricsBlock = document.getElementById('metricsBlock');
const legendItems = document.getElementById('legendItems');
const stepperTrack = document.getElementById('stepperTrack');
const btnPrevStep = document.getElementById('btnPrevStep');
const btnNextStep = document.getElementById('btnNextStep');
const btnTogglePlay = document.getElementById('btnTogglePlay');
const btnResetCamera = document.getElementById('btnResetCamera');
const btnToggleLabels = document.getElementById('btnToggleLabels');

// 顶部操作与模态框
const btnApiConfig = document.getElementById('btnApiConfig');
const apiStatusDot = document.getElementById('apiStatusDot');
const btnPromptJson = document.getElementById('btnPromptJson');
const btnImportPaper = document.getElementById('btnImportPaper');

const apiModal = document.getElementById('apiModal');
const paperModal = document.getElementById('paperModal');
const promptJsonModal = document.getElementById('promptJsonModal');

// API 配置表单元素
const presetChips = document.getElementById('presetChips');
const apiProvider = document.getElementById('apiProvider');
const apiBaseUrl = document.getElementById('apiBaseUrl');
const apiModel = document.getElementById('apiModel');
const apiKey = document.getElementById('apiKey');
const btnToggleKeyVis = document.getElementById('btnToggleKeyVis');
const apiTestBanner = document.getElementById('apiTestBanner');
const btnTestApi = document.getElementById('btnTestApi');
const btnSaveApi = document.getElementById('btnSaveApi');

// 导入论文生成元素
const paperDropzone = document.getElementById('paperDropzone');
const paperFileInput = document.getElementById('paperFileInput');
const fileInfoBar = document.getElementById('fileInfoBar');
const fileInfoText = document.getElementById('fileInfoText');
const btnClearFile = document.getElementById('btnClearFile');
const chkStripRefs = document.getElementById('chkStripRefs');
const paperTextInput = document.getElementById('paperTextInput');
const paperFocusInput = document.getElementById('paperFocusInput');
const genProgress = document.getElementById('genProgress');
const genProgressTitle = document.getElementById('genProgressTitle');
const genProgressSub = document.getElementById('genProgressSub');
const genError = document.getElementById('genError');
const activeApiSummary = document.getElementById('activeApiSummary');
const btnJumpApiConfig = document.getElementById('btnJumpApiConfig');
const btnGenerate3D = document.getElementById('btnGenerate3D');

// Prompt & JSON 面板元素
const promptContent = document.getElementById('promptContent');
const btnCopyPrompt = document.getElementById('btnCopyPrompt');
const copyHint = document.getElementById('copyHint');
const jsonInput = document.getElementById('jsonInput');
const importError = document.getElementById('importError');
const btnLoadTemplate = document.getElementById('btnLoadTemplate');
const btnDownloadJson = document.getElementById('btnDownloadJson');
const btnApplyJson = document.getElementById('btnApplyJson');
const promptTabFooter = document.getElementById('promptTabFooter');
const jsonTabFooter = document.getElementById('jsonTabFooter');

function extractPureSystemPrompt(md) {
  const match = md.match(/```text\r?\n([\s\S]*?)```/);
  return match ? match[1].trim() : md.trim();
}

const purePromptText = extractPureSystemPrompt(promptRawText);
promptContent.textContent = purePromptText;

const engine = new SceneEngine(canvasHost, labelHost);

// ==================== API 状态同步 ====================
function isApiConfigured(cfg) {
  if (!cfg || !cfg.baseUrl || !cfg.model) return false;
  // 本地 Ollama 允许不填 API Key，其余服务商需填 Key
  if (cfg.baseUrl.includes('127.0.0.1') || cfg.baseUrl.includes('localhost')) return true;
  return Boolean(cfg.apiKey && cfg.apiKey.trim().length > 4);
}

function refreshApiStatusUI() {
  const ready = isApiConfigured(apiConfig);
  apiStatusDot.classList.toggle('ready', ready);
  activeApiSummary.textContent = ready
    ? `${apiConfig.model} (${apiConfig.provider === 'anthropic' ? 'Anthropic' : 'OpenAI 兼容'})`
    : '未配置 API Key';
}

function syncApiFormFromConfig() {
  apiProvider.value = apiConfig.provider || 'openai';
  apiBaseUrl.value = apiConfig.baseUrl || '';
  apiModel.value = apiConfig.model || '';
  apiKey.value = apiConfig.apiKey || '';
}

function readApiForm() {
  return {
    provider: apiProvider.value,
    baseUrl: apiBaseUrl.value.trim(),
    model: apiModel.value.trim(),
    apiKey: apiKey.value.trim()
  };
}

function showApiBanner(tone, msg) {
  apiTestBanner.className = `status-banner ${tone}`;
  apiTestBanner.textContent = msg;
}

// 渲染常用服务商快捷预设
for (const preset of PROVIDER_PRESETS) {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'preset-chip';
  chip.textContent = preset.name;
  chip.addEventListener('click', () => {
    apiProvider.value = preset.provider;
    apiBaseUrl.value = preset.baseUrl;
    apiModel.value = preset.model;
    apiTestBanner.className = 'status-banner hidden';
  });
  presetChips.appendChild(chip);
}

btnToggleKeyVis.addEventListener('click', () => {
  const isPwd = apiKey.type === 'password';
  apiKey.type = isPwd ? 'text' : 'password';
  btnToggleKeyVis.textContent = isPwd ? '隐藏' : '显示';
});

btnApiConfig.addEventListener('click', () => {
  syncApiFormFromConfig();
  apiTestBanner.className = 'status-banner hidden';
  apiModal.classList.remove('hidden');
});

btnTestApi.addEventListener('click', async () => {
  const draft = readApiForm();
  btnTestApi.disabled = true;
  showApiBanner('info', '正在发送测试请求验证接口连通性...');
  try {
    const res = await testApiConnection(draft);
    showApiBanner('ok', `连接成功！模型响应：${res.reply || 'OK'}`);
  } catch (err) {
    showApiBanner('err', err.message || '连接失败');
  } finally {
    btnTestApi.disabled = false;
  }
});

btnSaveApi.addEventListener('click', () => {
  apiConfig = readApiForm();
  saveApiConfig(apiConfig);
  refreshApiStatusUI();
  apiModal.classList.add('hidden');
});

// ==================== 论文管理与渲染 ====================
function addOrUpdateCustomPaper(spec) {
  spec._custom = true;
  const idxInCustom = customPapers.findIndex((p) => p.id === spec.id);
  if (idxInCustom >= 0) customPapers[idxInCustom] = spec;
  else customPapers.push(spec);
  saveCustomPapers(customPapers);

  papers = [...BUILTIN_PAPERS, ...customPapers];
  const newIdx = papers.findIndex((p) => p.id === spec.id);
  selectPaper(newIdx >= 0 ? newIdx : papers.length - 1);
}

function removeCustomPaper(id) {
  customPapers = customPapers.filter((p) => p.id !== id);
  saveCustomPapers(customPapers);
  papers = [...BUILTIN_PAPERS, ...customPapers];
  if (activePaperIndex >= papers.length) activePaperIndex = papers.length - 1;
  selectPaper(Math.max(0, activePaperIndex));
}

function renderPaperSwitcher() {
  paperSwitcher.textContent = '';
  papers.forEach((paper, idx) => {
    const btn = document.createElement('button');
    btn.className = `paper-tab ${idx === activePaperIndex ? 'active' : ''}`;

    const titleSpan = document.createElement('span');
    titleSpan.textContent = paper.meta.title || 'Untitled';
    btn.appendChild(titleSpan);

    const venueSpan = document.createElement('span');
    venueSpan.className = 'venue-chip';
    venueSpan.textContent = paper.meta.venue || '';
    btn.appendChild(venueSpan);

    if (paper._custom) {
      const rm = document.createElement('span');
      rm.className = 'tab-remove';
      rm.title = '移除此自定义论文';
      rm.textContent = '×';
      rm.addEventListener('click', (e) => {
        e.stopPropagation();
        removeCustomPaper(paper.id);
      });
      btn.appendChild(rm);
    }
    btn.addEventListener('click', () => selectPaper(idx));
    paperSwitcher.appendChild(btn);
  });
}

function renderPaperMeta(paper) {
  const m = paper.meta;
  paperMetaCard.textContent = '';

  const badges = document.createElement('div');
  badges.className = 'meta-badges';

  const b1 = document.createElement('span');
  b1.className = 'meta-badge';
  b1.textContent = m.venue || '';
  badges.appendChild(b1);

  const b2 = document.createElement('span');
  b2.className = 'meta-badge secondary';
  b2.textContent = m.scale || m.category || '3D 解构';
  badges.appendChild(b2);
  paperMetaCard.appendChild(badges);

  const titleEl = document.createElement('div');
  titleEl.className = 'meta-title';
  titleEl.textContent = m.title || '';
  paperMetaCard.appendChild(titleEl);

  if (m.fullTitle) {
    const fullEl = document.createElement('div');
    fullEl.className = 'meta-fulltitle';
    fullEl.textContent = m.fullTitle;
    paperMetaCard.appendChild(fullEl);
  }

  const insightEl = document.createElement('div');
  insightEl.className = 'meta-insight';
  insightEl.textContent = m.insight || '';
  paperMetaCard.appendChild(insightEl);
}

function renderLegend(paper) {
  legendItems.textContent = '';
  for (const item of paper.legend || []) {
    const col = getSemanticColor(item.color);
    const div = document.createElement('div');
    div.className = 'legend-item';

    const swatch = document.createElement('span');
    swatch.className = 'legend-swatch';
    swatch.style.backgroundColor = col.css;
    div.appendChild(swatch);

    const lbl = document.createElement('span');
    lbl.textContent = item.label || '';
    div.appendChild(lbl);

    legendItems.appendChild(div);
  }
}

function renderStepper(paper) {
  stepperTrack.textContent = '';
  paper.stages.forEach((st, idx) => {
    const btn = document.createElement('button');
    btn.className = `step-pill ${idx === activeStageIndex ? 'active' : ''}`;

    const num = document.createElement('span');
    num.className = 'step-num';
    num.textContent = `0${idx}`;
    btn.appendChild(num);

    const lbl = document.createElement('span');
    lbl.textContent = st.shortLabel || '';
    btn.appendChild(lbl);

    btn.addEventListener('click', () => selectStage(idx));
    stepperTrack.appendChild(btn);
  });
  btnPrevStep.disabled = activeStageIndex === 0;
  btnNextStep.disabled = activeStageIndex >= paper.stages.length - 1;
}

const VALID_METRIC_TONES = new Set(['emerald', 'blue', 'indigo', 'amber', 'red']);

function renderStagePanel(stage) {
  stageBadge.textContent = stage.tag || '';
  stageBadge.className = 'stage-badge';
  if (stage.step === 1) stageBadge.classList.add('tone-amber');
  else if (stage.step === 2) stageBadge.classList.add('tone-red');
  else if (stage.step === 4) stageBadge.classList.add('tone-emerald');

  stageTitle.textContent = stage.title || '';
  stageSummary.textContent = stage.summary || '';

  stagePoints.textContent = '';
  for (const pt of stage.keyPoints || []) {
    const li = document.createElement('li');
    li.textContent = pt;
    stagePoints.appendChild(li);
  }

  metricsBlock.textContent = '';
  const metrics = stage.metrics || [];
  metricsBlock.style.display = metrics.length ? 'flex' : 'none';
  for (const m of metrics) {
    const row = document.createElement('div');
    row.className = 'metric-row';
    const pct = Math.max(0, Math.min(100, Number(m.percent) || 0));
    const tone = VALID_METRIC_TONES.has(m.tone) ? m.tone : 'blue';

    const head = document.createElement('div');
    head.className = 'metric-head';

    const lbl = document.createElement('span');
    lbl.className = 'metric-label';
    lbl.textContent = m.label || '';
    head.appendChild(lbl);

    const val = document.createElement('span');
    val.className = 'metric-val';
    val.textContent = m.value || '';
    head.appendChild(val);

    const barBg = document.createElement('div');
    barBg.className = 'metric-bar-bg';

    const barFill = document.createElement('div');
    barFill.className = `metric-bar-fill tone-${tone}`;
    barFill.style.width = `${pct}%`;
    barBg.appendChild(barFill);

    row.appendChild(head);
    row.appendChild(barBg);
    metricsBlock.appendChild(row);
  }
}

function selectPaper(idx) {
  activePaperIndex = idx;
  activeStageIndex = 0;
  const paper = papers[activePaperIndex];
  renderPaperSwitcher();
  renderPaperMeta(paper);
  renderLegend(paper);
  engine.loadPaper(paper);
  renderStepper(paper);
  renderStagePanel(paper.stages[0]);
}

function selectStage(idx) {
  const paper = papers[activePaperIndex];
  if (idx < 0 || idx >= paper.stages.length) return;
  activeStageIndex = idx;
  engine.setStage(idx, false);
  renderStepper(paper);
  renderStagePanel(paper.stages[idx]);
}

// ==================== 导入论文文档 & AI 一键生成 ====================
let lastUploadedFile = null;

async function handleSelectedFile(file) {
  if (!file) return;
  lastUploadedFile = file;
  genError.classList.add('hidden');
  fileInfoBar.classList.remove('hidden');
  fileInfoText.textContent = `正在本地解析 ${file.name} ...`;

  try {
    const parsed = await parsePaperFile(file, { stripReferences: chkStripRefs.checked });
    paperTextInput.value = parsed.cleanedText;
    const parts = [
      `已解析 ${parsed.fileName}`,
      parsed.pageCount ? `${parsed.pageCount} 页` : parsed.fileType,
      `提取 ${parsed.finalLength.toLocaleString()} 字符`
    ];
    if (parsed.referencesTrimmed) parts.push('已自动裁剪 References');
    if (parsed.truncated) parts.push('已按 36K 上限截断尾部');
    fileInfoText.textContent = parts.join(' · ');
  } catch (err) {
    fileInfoBar.classList.add('hidden');
    genError.textContent = `文档解析失败：${err.message}`;
    genError.classList.remove('hidden');
  }
}

btnImportPaper.addEventListener('click', () => {
  refreshApiStatusUI();
  genError.classList.add('hidden');
  genProgress.classList.add('hidden');
  paperModal.classList.remove('hidden');
});

btnJumpApiConfig.addEventListener('click', () => {
  paperModal.classList.add('hidden');
  syncApiFormFromConfig();
  apiTestBanner.className = 'status-banner hidden';
  apiModal.classList.remove('hidden');
});

paperDropzone.addEventListener('click', () => paperFileInput.click());
paperFileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) handleSelectedFile(e.target.files[0]);
});

paperDropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  paperDropzone.classList.add('dragover');
});
paperDropzone.addEventListener('dragleave', () => paperDropzone.classList.remove('dragover'));
paperDropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  paperDropzone.classList.remove('dragover');
  if (e.dataTransfer.files && e.dataTransfer.files[0]) handleSelectedFile(e.dataTransfer.files[0]);
});

btnClearFile.addEventListener('click', () => {
  lastUploadedFile = null;
  paperFileInput.value = '';
  paperTextInput.value = '';
  fileInfoBar.classList.add('hidden');
});

chkStripRefs.addEventListener('change', () => {
  if (lastUploadedFile) handleSelectedFile(lastUploadedFile);
});

btnGenerate3D.addEventListener('click', async () => {
  genError.classList.add('hidden');
  const rawText = paperTextInput.value.trim();
  if (rawText.length < 120) {
    genError.textContent = '请先导入论文文档，或粘贴至少 120 字以上的论文核心内容。';
    genError.classList.remove('hidden');
    return;
  }
  if (!isApiConfigured(apiConfig)) {
    genError.textContent = '尚未配置大模型 API 接口，请点击左下角「去配置」填写 Base URL、Model 与 API Key。';
    genError.classList.remove('hidden');
    return;
  }

  const cleaned = cleanPaperText(rawText, { stripReferences: chkStripRefs.checked });
  btnGenerate3D.disabled = true;
  genProgress.classList.remove('hidden');
  genProgressTitle.textContent = `正在通过 ${apiConfig.model} 解构五步硬件/系统机制...`;
  genProgressSub.textContent = `已发送 ${cleaned.finalLength.toLocaleString()} 字符正文，正在生成高可读性 3D 场景协议（约 20~60 秒）`;

  try {
    const { spec } = await generatePaperVisualization({
      config: apiConfig,
      systemPrompt: purePromptText,
      paperText: cleaned.cleanedText,
      focusHint: paperFocusInput.value
    });
    genProgressTitle.textContent = '协议校验通过，正在构建 3D 场景...';
    addOrUpdateCustomPaper(spec);
    paperModal.classList.add('hidden');
  } catch (err) {
    genError.textContent = `生成失败：${err.message}`;
    genError.classList.remove('hidden');
  } finally {
    genProgress.classList.add('hidden');
    btnGenerate3D.disabled = false;
  }
});

// ==================== Prompt / JSON 双标签模态框 ====================
function switchPromptJsonTab(tabId) {
  document.querySelectorAll('.modal-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === tabId);
  });
  document.getElementById('tabPrompt').classList.toggle('hidden', tabId !== 'tabPrompt');
  document.getElementById('tabJson').classList.toggle('hidden', tabId !== 'tabJson');
  promptTabFooter.classList.toggle('hidden', tabId !== 'tabPrompt');
  jsonTabFooter.classList.toggle('hidden', tabId !== 'tabJson');
}

document.querySelectorAll('.modal-tab').forEach((tab) => {
  tab.addEventListener('click', () => switchPromptJsonTab(tab.dataset.tab));
});

btnPromptJson.addEventListener('click', () => {
  copyHint.textContent = '';
  importError.classList.add('hidden');
  switchPromptJsonTab('tabPrompt');
  promptJsonModal.classList.remove('hidden');
});

btnCopyPrompt.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(purePromptText);
    copyHint.textContent = '已复制到剪贴板，可直接粘贴给任意大模型';
  } catch {
    copyHint.textContent = '复制失败，请手动选中复制';
  }
});

btnLoadTemplate.addEventListener('click', () => {
  jsonInput.value = JSON.stringify(papers[activePaperIndex], null, 2);
  importError.classList.add('hidden');
});

btnDownloadJson.addEventListener('click', () => {
  const cur = papers[activePaperIndex];
  const blob = new Blob([JSON.stringify(cur, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${cur.id || 'paper-scene'}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

btnApplyJson.addEventListener('click', () => {
  const raw = jsonInput.value.trim();
  if (!raw) {
    importError.textContent = '请先粘贴 PaperSceneSpec JSON 内容';
    importError.classList.remove('hidden');
    return;
  }
  try {
    const parsed = extractJsonFromModelText(raw);
    const normalized = validateAndNormalizeSpec(parsed);
    addOrUpdateCustomPaper(normalized);
    promptJsonModal.classList.add('hidden');
  } catch (e) {
    importError.textContent = `导入失败：${e.message}`;
    importError.classList.remove('hidden');
  }
});

// ==================== 步进、键盘与视口工具 ====================
btnPrevStep.addEventListener('click', () => selectStage(activeStageIndex - 1));
btnNextStep.addEventListener('click', () => selectStage(activeStageIndex + 1));

function anyModalOpen() {
  return ![apiModal, paperModal, promptJsonModal].every((m) => m.classList.contains('hidden'));
}

window.addEventListener('keydown', (e) => {
  if (anyModalOpen()) {
    if (e.key === 'Escape') {
      apiModal.classList.add('hidden');
      paperModal.classList.add('hidden');
      promptJsonModal.classList.add('hidden');
    }
    return;
  }
  if (e.key === 'ArrowRight') selectStage(activeStageIndex + 1);
  else if (e.key === 'ArrowLeft') selectStage(activeStageIndex - 1);
  else if (e.key >= '0' && e.key <= '4') selectStage(Number(e.key));
});

btnTogglePlay.addEventListener('click', () => {
  isPlaying = !isPlaying;
  engine.setPlaying(isPlaying);
  btnTogglePlay.textContent = isPlaying ? '暂停动画' : '继续动画';
});

btnResetCamera.addEventListener('click', () => engine.resetCameraToCurrentStage());

btnToggleLabels.addEventListener('click', () => {
  labelsVisible = !labelsVisible;
  engine.setLabelsVisible(labelsVisible);
  btnToggleLabels.textContent = labelsVisible ? '隐藏标注' : '显示标注';
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close)?.classList.add('hidden');
  });
});

[apiModal, paperModal, promptJsonModal].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});

// 启动初始化
refreshApiStatusUI();
selectPaper(0);
