# ArchViz 3D — 体系结构与操作系统论文科学可视化解读工具

面向计算机体系结构（ISCA / MICRO / HPCA / ASPLOS）与操作系统（SOSP / OSDI / EuroSys）论文的 **高可读性 3D 科学可视化解读工具**。支持配置大模型 API 接口并直接导入 PDF/Markdown/TXT/LaTeX 论文一键生成 5 步 3D 交互解读。

## 核心特性

1. **配置 API + 导入论文一键生成**：
   - 点击右上角 **「API 配置」**，支持 OpenAI 兼容协议（OpenAI / DeepSeek / OpenRouter / 本地 Ollama / 各类中转站）与 Anthropic 原生协议；内置本地 Vite 零 CORS 转发代理，API Key 仅保存在本地浏览器 `localStorage`。
   - 点击 **「+ 导入论文生成」**，拖入 `.pdf` / `.md` / `.txt` / `.tex` 论文文档（纯本地 `pdfjs-dist` 解析，自动裁剪 References 节省 Token）或直接粘贴正文，一键自动解构并渲染 3D 交互场景，生成结果自动持久化保存且支持导出 JSON。
2. **以人类可理解性为核心的 Prompt 协议（`prompts/paper-to-3d-prompt.md`）**：
   - 强制遵循「盲看测试」五条铁律，按 `00 底层部件` → `01 核心问题` → `02 现有局限` → `03 本文方案` → `04 动态运行` 五步递进。
   - 支持 3D 单元格顶面高清等比丝印（`gridCells`）、单元级精准箭头映射（`cellLinks`）与可追踪序号动态流（`① → ② → ③`）。
3. **内置 3 篇经典顶会论文样例**：
   - **vLLM / PagedAttention (SOSP 2023)** — 显存碎片对比 + Block Table 逻辑→物理精准映射与 Copy-on-Write 共享汇聚
   - **Splitwise (ISCA 2024)** — 同构混部抢占阻塞 + PD 分离异构池与 InfiniBand 逐层 RDMA 发包收包流
   - **Pond (ASPLOS 2023)** — 云机架内存搁浅 + CXL 3.0 硬件百纳秒内存池化与冷热分层访存

## 本地启动

```bash
npm install
npm run dev
```

浏览器访问 `http://localhost:5173` 即可使用（鼠标拖拽旋转/缩放，键盘 `← / →` 或 `0~4` 快速切换阶段）。

## 在线演示部署（GitHub Pages）

仓库已内置 `.github/workflows/deploy-pages.yml` 自动部署流：
1. 将代码推送到 GitHub 的 `main` 分支；
2. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 选择为 **GitHub Actions**；
3. 等待 Actions 构建完成（约 1 分钟），即可通过 `https://<你的用户名>.github.io/<仓库名>/` 直接在线交互浏览 3D 论文样例。
