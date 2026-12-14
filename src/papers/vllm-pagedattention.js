// SOSP 2023: Efficient Memory Management for Large Language Model Serving with PagedAttention (vLLM)
export const vllmPaper = {
  id: 'vllm-pagedattention-sosp23',
  meta: {
    title: 'vLLM / PagedAttention',
    fullTitle: 'Efficient Memory Management for Large Language Model Serving with PagedAttention',
    venue: 'SOSP 2023',
    category: '操作系统虚拟内存 × AI 推理系统',
    scale: '单芯片 GPU 与 HBM 显存级',
    insight: '把操作系统“虚拟内存分页”引入 KV Cache：逻辑上连续、物理上离散按需分配，并通过页表共享相同前缀块。'
  },
  legend: [
    { color: 'blue', label: 'Req A 数据块 / 算力核' },
    { color: 'teal', label: 'Req B 数据块 / 物理 HBM' },
    { color: 'red', label: '预留空置（内部碎片）' },
    { color: 'amber', label: '缝隙不可用（外部碎片）' },
    { color: 'emerald', label: '多请求共享前缀块 (CoW)' },
    { color: 'indigo', label: 'Block Table 页表映射' }
  ],
  entities: [
    {
      id: 'gpu_board',
      label: '单卡 GPU 显存与计算子系统',
      sublabel: 'Single GPU Package',
      kind: 'chassis',
      pos: [0, 0, 0],
      size: [15.8, 0.24, 9.6],
      color: 'neutral'
    },
    // 左侧上：Req A 逻辑连续序列（仅 Stage 3 & 4 出现）
    {
      id: 'logical_a',
      label: '请求 A · 逻辑连续视图',
      sublabel: 'Logical KV Blocks (Req A)',
      kind: 'memory_grid',
      pos: [-5.1, 0.24, -3.0],
      size: [4.2, 0.56, 1.45],
      color: 'blue',
      grid: { rows: 1, cols: 4 },
      visibleInStages: [3, 4]
    },
    // 左侧中：Req B 逻辑连续序列（仅 Stage 3 & 4 出现）
    {
      id: 'logical_b',
      label: '请求 B · 逻辑连续视图',
      sublabel: 'Logical KV Blocks (Req B)',
      kind: 'memory_grid',
      pos: [-5.1, 0.24, -0.2],
      size: [4.2, 0.56, 1.45],
      color: 'teal',
      grid: { rows: 1, cols: 4 },
      visibleInStages: [3, 4]
    },
    // 左侧下：GPU SM 计算核（全阶段规整留在左下）
    {
      id: 'gpu_sm',
      label: 'GPU SM 计算阵列',
      topText: 'GPU SM 算力核',
      sublabel: 'Attention Compute Engine',
      kind: 'compute',
      pos: [-5.1, 0.24, 2.8],
      size: [4.2, 0.88, 1.85],
      color: 'blue'
    },
    // 中间列：Block Table 页表引擎（仅 Stage 3 & 4 出现，绝不遮挡任何部件）
    {
      id: 'block_table',
      label: 'Block Table 页表',
      topText: 'Block Table 页表',
      sublabel: 'A→P0,P3,P7 | B→P0,P5',
      kind: 'module',
      pos: [-0.8, 0.24, -0.4],
      size: [2.5, 0.84, 4.4],
      color: 'indigo',
      visibleInStages: [3, 4]
    },
    // 右侧核心焦点：12 格超大清晰物理 HBM 槽位（P0 ~ P11）
    {
      id: 'hbm_pool',
      label: 'HBM 物理显存池（12 个固定物理块 P0 ~ P11）',
      sublabel: 'Physical KV Cache Slots (3×4)',
      kind: 'memory_grid',
      pos: [4.1, 0.24, 0.1],
      size: [6.4, 0.66, 6.4],
      color: 'teal',
      grid: { rows: 3, cols: 4 }
    }
  ],
  links: [
    {
      id: 'sm_hbm_direct',
      from: 'gpu_sm',
      to: 'hbm_pool',
      style: 'bus',
      color: 'slate',
      visibleInStages: [0, 1, 2]
    },
    {
      id: 'sm_bt_bus',
      from: 'gpu_sm',
      to: 'block_table',
      style: 'dashed',
      color: 'indigo',
      arrow: true,
      visibleInStages: [3, 4]
    }
  ],
  stages: [
    {
      step: 0,
      shortLabel: '底层部件',
      tag: '00 · 底层硬件部件',
      title: 'GPU 算力核心与 12 块物理 HBM 显存槽',
      summary: '在单卡 GPU 推理硬件中，左下是负责 Attention 矩阵计算的 SM 算力核，右侧是存放动态 KV Cache 的物理 HBM 显存（此处抽象为 P0~P11 共 12 个等大物理槽位）。',
      keyPoints: [
        'HBM 扣除静态模型权重后的剩余空间，直接决定系统能同时塞下多少并发用户请求。',
        '每生成一个新 Token，SM 都要从右侧 HBM 读出该请求历史上全部的 KV 块。',
        '注意：此时物理槽位全部空闲，尚未引入任何逻辑页表或虚拟地址映射。'
      ],
      camera: { pos: [0.5, 14.8, 15.2], target: [0.2, 0.4, 0.3] },
      highlights: { gpu_sm: 'focus', hbm_pool: 'focus' },
      gridCells: {
        hbm_pool: [
          { state: 'free', text: 'P0', sub: '空闲' },
          { state: 'free', text: 'P1', sub: '空闲' },
          { state: 'free', text: 'P2', sub: '空闲' },
          { state: 'free', text: 'P3', sub: '空闲' },
          { state: 'free', text: 'P4', sub: '空闲' },
          { state: 'free', text: 'P5', sub: '空闲' },
          { state: 'free', text: 'P6', sub: '空闲' },
          { state: 'free', text: 'P7', sub: '空闲' },
          { state: 'free', text: 'P8', sub: '空闲' },
          { state: 'free', text: 'P9', sub: '空闲' },
          { state: 'free', text: 'P10', sub: '空闲' },
          { state: 'free', text: 'P11', sub: '空闲' }
        ]
      },
      callouts: [
        { pos: [-1.0, 1.8, 2.8], text: '直接按物理连续地址读写 HBM', tone: 'neutral' }
      ],
      flows: [
        { from: 'gpu_sm', to: 'hbm_pool', color: 'blue', label: 'KV 读写通路', rate: 0.6, speed: 0.35, size: 0.22, arcHeight: 1.0, packetShape: 'box' }
      ],
      metrics: [
        { label: '物理 HBM 可用总槽位', value: '12 Blocks', percent: 100, tone: 'blue' },
        { label: '当前并发请求数', value: '0（等待负载）', percent: 0, tone: 'blue' }
      ]
    },
    {
      step: 1,
      shortLabel: '核心问题',
      tag: '01 · 核心问题',
      title: '自回归生成中 KV Cache 不可预测地膨胀',
      summary: '请求 A（蓝）和请求 B（青）开始自回归吐字：每个请求最终会写多少个字在开始时完全未知，KV Cache 随生成步数持续向后增长，很快逼近 HBM 物理容量天花板，导致算力核吃不饱。',
      keyPoints: [
        '动态不可预测：Req A 和 Req B 的末尾都悬着“待继续增长”的未知长度需求。',
        '长期驻留：在整段回答生成完毕前，已写入的 P0~P6 历史 KV 块一块也不能释放。',
        '显存墙锁死吞吐：只要显存容不下更多并发请求，左下昂贵的 GPU SM 算力就只能半闲置。'
      ],
      camera: { pos: [0.8, 14.4, 14.6], target: [0.6, 0.4, 0.3] },
      highlights: { hbm_pool: 'alert', gpu_sm: 'dim' },
      gridCells: {
        hbm_pool: [
          { state: 'used', text: 'P0', sub: 'A·Sys' },
          { state: 'used', text: 'P1', sub: 'A1' },
          { state: 'used', text: 'P2', sub: 'A2' },
          { state: 'fragment', text: 'P3', sub: 'A待长?' },
          { state: 'usedB', text: 'P4', sub: 'B·Sys' },
          { state: 'usedB', text: 'P5', sub: 'B1' },
          { state: 'fragment', text: 'P6', sub: 'B待长?' },
          { state: 'free', text: 'P7', sub: '空闲' },
          { state: 'free', text: 'P8', sub: '空闲' },
          { state: 'free', text: 'P9', sub: '空闲' },
          { state: 'free', text: 'P10', sub: '空闲' },
          { state: 'free', text: 'P11', sub: '空闲' }
        ]
      },
      callouts: [
        { pos: [4.1, 2.2, -3.5], text: '输出长度未知：A 与 B 都在持续抢占后续槽位', tone: 'amber' }
      ],
      flows: [
        { from: 'gpu_sm', to: 'hbm_pool', color: 'amber', label: 'KV 持续写入增长', rate: 1.0, speed: 0.36, size: 0.24, arcHeight: 1.2, packetShape: 'box' }
      ],
      metrics: [
        { label: '核心矛盾', value: '长度不可知 vs 显存有限', percent: 78, tone: 'amber' },
        { label: 'GPU SM 有效算力利用率', value: '受限于小 Batch (35%)', percent: 35, tone: 'red' }
      ]
    },
    {
      step: 2,
      shortLabel: '现有局限',
      tag: '02 · 现有方法的局限性',
      title: '连续预分配导致 3 大浪费：仅 33% 真正有效',
      summary: '既有框架要求每个请求的 KV 必须放在物理连续的整块显存里，因此只能按 max_len 提前圈地。看右侧 12 个物理块：真正存有效数据的只有 4 格，其余 8 格全部死于内部预留浪费（红）、缝隙外部碎片（橙）和相同前缀重复存储！',
      keyPoints: [
        '内部碎片（红块 P2,P3,P6,P7,P10）：按最大长度提前占坑，实际用不到却锁死到结束。',
        '外部碎片（橙块 P4,P11）：请求之间夹出 1 格窄缝，新请求要连续 4 格根本塞不进去。',
        '无法共享前缀（P0 与 P5/P8）：A、B、C 都用同一段 System Prompt，却被迫在 HBM 里重复存多份！'
      ],
      camera: { pos: [2.2, 13.4, 13.0], target: [2.4, 0.4, 0.2] },
      highlights: { hbm_pool: 'alert', gpu_sm: 'dim' },
      gridCells: {
        hbm_pool: [
          { state: 'used', text: 'P0', sub: 'A·Sys' },
          { state: 'used', text: 'P1', sub: 'A1' },
          { state: 'wasted', text: 'P2', sub: 'A预留空' },
          { state: 'wasted', text: 'P3', sub: 'A预留空' },
          { state: 'fragment', text: 'P4', sub: '缝隙碎片' },
          { state: 'usedB', text: 'P5', sub: 'B·Sys重' },
          { state: 'wasted', text: 'P6', sub: 'B预留空' },
          { state: 'wasted', text: 'P7', sub: 'B预留空' },
          { state: 'used', text: 'P8', sub: 'C·Sys重' },
          { state: 'wasted', text: 'P9', sub: 'C预留空' },
          { state: 'wasted', text: 'P10', sub: 'C预留空' },
          { state: 'fragment', text: 'P11', sub: '缝隙碎片' }
        ]
      },
      callouts: [
        { pos: [4.1, 2.3, -3.5], text: '12 格里有 8 格是红/橙碎片，新请求全部卡死在门外', tone: 'red' }
      ],
      flows: [
        { from: 'gpu_sm', to: 'hbm_pool', color: 'red', label: '显存已满 · 新请求排队阻塞', rate: 1.2, speed: 0.34, size: 0.24, arcHeight: 1.2, packetShape: 'box', congested: true }
      ],
      metrics: [
        { label: '有效 KV 槽位占比（仅 4 / 12 格）', value: '33.3%', percent: 33, tone: 'red' },
        { label: '内外部碎片 + 重复存储浪费', value: '66.7%', percent: 67, tone: 'amber' }
      ]
    },
    {
      step: 3,
      shortLabel: '本文方案',
      tag: '03 · 本文设计方案（PagedAttention）',
      title: '逻辑连续 + 物理离散分页 + 绿色共享汇聚',
      summary: '直接看图中的箭头就懂了：左侧 Req A 和 Req B 仍看到连续的逻辑块；中间 Block Table 将它们按需映射到右侧任意离散物理块（如 A1→P3、A2→P7、B1→P5），彻底零预留零碎片！更关键的是，A[0] 与 B[0] 两条绿箭共同指向 P0，实现 System Prompt 零拷贝共享。',
      keyPoints: [
        '逻辑连续、物理离散：A 的 3 个逻辑块分别落在 P0、P3、P7，不要求物理相邻，写满一块再领下一块。',
        'Copy-on-Write 物理共享（绿箭汇聚 P0）：A 和 B 共享同一个物理块 P0 存 System Prompt，绝不重复存两份。',
        '空间瞬间释放：原先塞满 12 格只能跑 3 个请求，现在仅用 4 格就装下 A+B 全部有效 KV，空出整整 8 格迎接更多并发！'
      ],
      camera: { pos: [-0.2, 15.2, 14.8], target: [0.0, 0.5, 0.1] },
      highlights: { logical_a: 'focus', logical_b: 'focus', block_table: 'new', hbm_pool: 'focus' },
      gridCells: {
        logical_a: [
          { state: 'shared', text: 'A[0]', sub: 'Sys' },
          { state: 'used', text: 'A[1]', sub: 'A1' },
          { state: 'used', text: 'A[2]', sub: 'A2' },
          { state: 'free', text: 'A[3]', sub: '按需申请' }
        ],
        logical_b: [
          { state: 'shared', text: 'B[0]', sub: 'Sys' },
          { state: 'usedB', text: 'B[1]', sub: 'B1' },
          { state: 'free', text: 'B[2]', sub: '按需申请' },
          { state: 'free', text: 'B[3]', sub: '空' }
        ],
        hbm_pool: [
          { state: 'shared', text: 'P0', sub: 'Sys共享' },
          { state: 'free', text: 'P1', sub: '可给新请求' },
          { state: 'free', text: 'P2', sub: '可给新请求' },
          { state: 'used', text: 'P3', sub: 'A1' },
          { state: 'free', text: 'P4', sub: '可给新请求' },
          { state: 'usedB', text: 'P5', sub: 'B1' },
          { state: 'free', text: 'P6', sub: '可给新请求' },
          { state: 'used', text: 'P7', sub: 'A2' },
          { state: 'free', text: 'P8', sub: '可给新请求' },
          { state: 'free', text: 'P9', sub: '可给新请求' },
          { state: 'free', text: 'P10', sub: '可给新请求' },
          { state: 'free', text: 'P11', sub: '可给新请求' }
        ]
      },
      cellLinks: [
        { fromEntity: 'logical_a', fromCell: 0, toEntity: 'hbm_pool', toCell: 0, color: 'emerald', arcHeight: 2.3, label: '共享映射 → P0' },
        { fromEntity: 'logical_b', fromCell: 0, toEntity: 'hbm_pool', toCell: 0, color: 'emerald', arcHeight: 1.6 },
        { fromEntity: 'logical_a', fromCell: 1, toEntity: 'hbm_pool', toCell: 3, color: 'blue', arcHeight: 2.6 },
        { fromEntity: 'logical_a', fromCell: 2, toEntity: 'hbm_pool', toCell: 7, color: 'blue', arcHeight: 2.1 },
        { fromEntity: 'logical_b', fromCell: 1, toEntity: 'hbm_pool', toCell: 5, color: 'teal', arcHeight: 1.9 }
      ],
      callouts: [
        { pos: [4.1, 2.5, -3.6], text: '绿箭汇聚 P0：多请求共享同一物理前缀块', tone: 'emerald' }
      ],
      flows: [],
      metrics: [
        { label: '物理槽位有效利用率（无预留浪费）', value: '96.2%', percent: 96, tone: 'emerald' },
        { label: '外部碎片比例', value: '0%（彻底归零）', percent: 2, tone: 'indigo' }
      ]
    },
    {
      step: 4,
      shortLabel: '动态运行',
      tag: '04 · 系统动态运行状况',
      title: 'PagedAttention 在线运行：① 查表 → ② 离散拉取 → ③ 按需扩块',
      summary: '在线高并发服务跑起来后，空出的 8 个物理槽位立即被请求 C、D 填满。顺着 ① → ② → ③ 观察完整闭环：SM 计算新 Token 时先查 Block Table，再从 HBM 离散物理块并行拉取 KV 向量，写满当前尾块才实时申请下一块，请求结束立刻零碎片释放。',
      keyPoints: [
        '① 查表索引：SM 向 Block Table 查询每个并发请求当前的离散物理块列表。',
        '② 离散拉取：定制 PagedAttention 算子直接按页表指针从 HBM 离散块（如 P0, P3, P7）并行读出 KV。',
        '③ 满载高吞吐：12 格 HBM 几乎 100% 装满有效数据（并发 A/B/C/D 同步运行），吞吐较基线提升 2~4×。'
      ],
      camera: { pos: [-0.2, 15.2, 15.2], target: [0.2, 0.5, 0.3] },
      highlights: { gpu_sm: 'focus', block_table: 'new', hbm_pool: 'focus' },
      gridCells: {
        logical_a: [
          { state: 'shared', text: 'A[0]', sub: 'Sys' },
          { state: 'used', text: 'A[1]', sub: 'A1' },
          { state: 'used', text: 'A[2]', sub: 'A2' },
          { state: 'new', text: 'A[3]', sub: '新块!' }
        ],
        logical_b: [
          { state: 'shared', text: 'B[0]', sub: 'Sys' },
          { state: 'usedB', text: 'B[1]', sub: 'B1' },
          { state: 'usedB', text: 'B[2]', sub: 'B2' },
          { state: 'free', text: 'B[3]', sub: '待长' }
        ],
        hbm_pool: [
          { state: 'shared', text: 'P0', sub: 'Sys共享' },
          { state: 'new', text: 'P1', sub: 'C1' },
          { state: 'usedB', text: 'P2', sub: 'B2' },
          { state: 'used', text: 'P3', sub: 'A1' },
          { state: 'new', text: 'P4', sub: 'D1' },
          { state: 'usedB', text: 'P5', sub: 'B1' },
          { state: 'new', text: 'P6', sub: 'A3新!' },
          { state: 'used', text: 'P7', sub: 'A2' },
          { state: 'new', text: 'P8', sub: 'C2' },
          { state: 'new', text: 'P9', sub: 'D2' },
          { state: 'new', text: 'P10', sub: 'C3' },
          { state: 'fragment', text: 'P11', sub: '尾块余量' }
        ]
      },
      cellLinks: [
        { fromEntity: 'logical_a', fromCell: 0, toEntity: 'hbm_pool', toCell: 0, color: 'emerald', arcHeight: 2.2 },
        { fromEntity: 'logical_b', fromCell: 0, toEntity: 'hbm_pool', toCell: 0, color: 'emerald', arcHeight: 1.5 },
        { fromEntity: 'logical_a', fromCell: 3, toEntity: 'hbm_pool', toCell: 6, color: 'indigo', arcHeight: 2.5, label: '按需新分配 A[3]→P6' }
      ],
      callouts: [],
      flows: [
        { from: 'gpu_sm', to: 'block_table', color: 'indigo', label: '① 查页表索引', rate: 0.9, speed: 0.42, size: 0.22, arcHeight: 1.2, packetShape: 'sphere' },
        { from: 'hbm_pool', to: 'gpu_sm', color: 'teal', label: '② 离散拉取 KV 块计算', rate: 1.0, speed: 0.40, size: 0.24, arcHeight: 1.8, packetShape: 'box' }
      ],
      metrics: [
        { label: '物理显存有效利用率', value: '96.5%', percent: 96, tone: 'emerald' },
        { label: '系统并发吞吐提升（vs 基线）', value: '2.2× ~ 3.5×', percent: 90, tone: 'indigo' },
        { label: '共享前缀显存节省（并行采样）', value: '最高 55%', percent: 55, tone: 'blue' }
      ]
    }
  ]
};
