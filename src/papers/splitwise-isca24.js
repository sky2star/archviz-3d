// ISCA 2024: Splitwise: Efficient Generative LLM Inference Using Phase Splitting
export const splitwisePaper = {
  id: 'splitwise-isca24',
  meta: {
    title: 'Splitwise (PD 分离集群)',
    fullTitle: 'Splitwise: Efficient Generative LLM Inference Using Phase Splitting',
    venue: 'ISCA 2024',
    category: '计算机体系结构 × 数据中心异构集群',
    scale: '跨节点集群与高速互连网络级',
    insight: '将计算密集的 Prompt 与访存密集的 Token 拆到不同硬件池，用高速 InfiniBand 逐层异步传 KV，彻底消除阶段抢占卡顿。'
  },
  legend: [
    { color: 'blue', label: 'Prompt 算力密集型任务 / H100池' },
    { color: 'teal', label: 'Token 带宽密集型任务 / 解码池' },
    { color: 'red', label: '混部抢占阻塞（Token 卡顿）' },
    { color: 'amber', label: 'InfiniBand 逐层 KV 迁移流' },
    { color: 'emerald', label: '平稳低抖动 Token 输出回包' },
    { color: 'indigo', label: 'InfiniBand 400G 交换织网' }
  ],
  entities: [
    {
      id: 'cluster_base',
      label: '数据中心推理集群机房平面',
      sublabel: 'Multi-Node LLM Inference Cluster',
      kind: 'chassis',
      pos: [0, 0, 0],
      size: [16.4, 0.24, 9.8],
      color: 'neutral'
    },
    // 左栏：客户端请求网关（全阶段都在左侧，形成极清晰的 左→中→右 流水线）
    {
      id: 'gateway',
      label: '前端请求网关',
      topText: '客户端请求网关',
      sublabel: 'Ingress & Token Egress',
      kind: 'module',
      pos: [-6.1, 0.24, 0.0],
      size: [2.5, 0.9, 5.4],
      color: 'slate'
    },
    // Stage 0~2：传统同构混部节点（用 2×4 时间片/执行队列格直接画清“大 Prompt 堵死小 Token”！）
    {
      id: 'coloc_node1',
      label: '同构混部节点 #1（时间片与执行队列）',
      sublabel: 'Colocated GPU Node 1 (2×4 Slots)',
      kind: 'memory_grid',
      pos: [1.4, 0.24, -2.1],
      size: [7.6, 0.65, 2.8],
      color: 'blue',
      grid: { rows: 2, cols: 4 },
      visibleInStages: [0, 1, 2]
    },
    {
      id: 'coloc_node2',
      label: '同构混部节点 #2（时间片与执行队列）',
      sublabel: 'Colocated GPU Node 2 (2×4 Slots)',
      kind: 'memory_grid',
      pos: [1.4, 0.24, 2.1],
      size: [7.6, 0.65, 2.8],
      color: 'teal',
      grid: { rows: 2, cols: 4 },
      visibleInStages: [0, 1, 2]
    },
    // Stage 3~4：Splitwise 解耦异构集群（规整上/中/下三段流水）
    {
      id: 'prompt_pool',
      label: 'Prompt 计算专用池',
      topText: 'Prompt 算力池 (H100)',
      sublabel: 'Compute-Bound · 专攻低 TTFT',
      kind: 'compute',
      pos: [-0.8, 0.24, -2.5],
      size: [4.6, 0.96, 2.6],
      color: 'blue',
      visibleInStages: [3, 4]
    },
    {
      id: 'ib_switch',
      label: 'InfiniBand 高速交换网',
      topText: 'InfiniBand 400G',
      sublabel: 'Layer-wise RDMA KV Fabric',
      kind: 'switch',
      pos: [2.2, 0.24, 0.0],
      size: [4.4, 0.82, 1.5],
      color: 'indigo',
      visibleInStages: [3, 4]
    },
    {
      id: 'mixed_pool',
      label: '弹性 Mixed 缓冲池',
      topText: 'Mixed 弹性池',
      sublabel: '动态削峰填谷',
      kind: 'module',
      pos: [5.0, 0.24, -2.5],
      size: [3.6, 0.86, 2.4],
      color: 'amber',
      visibleInStages: [3, 4]
    },
    {
      id: 'token_pool',
      label: 'Token 解码专用池（高性价比带宽节点 · 恒定节拍输出）',
      sublabel: 'Memory-BW-Optimized Pool (2×4)',
      kind: 'memory_grid',
      pos: [2.2, 0.24, 2.7],
      size: [6.8, 0.64, 2.6],
      color: 'teal',
      grid: { rows: 2, cols: 4 },
      visibleInStages: [3, 4]
    }
  ],
  links: [
    { id: 'gw_c1', from: 'gateway', to: 'coloc_node1', style: 'bus', color: 'slate', visibleInStages: [0, 1, 2] },
    { id: 'gw_c2', from: 'gateway', to: 'coloc_node2', style: 'bus', color: 'slate', visibleInStages: [0, 1, 2] },
    { id: 'gw_pp', from: 'gateway', to: 'prompt_pool', style: 'arc', color: 'blue', arcHeight: 1.0, arrow: true, visibleInStages: [3, 4] },
    { id: 'pp_ib', from: 'prompt_pool', to: 'ib_switch', style: 'arc', color: 'amber', arcHeight: 1.1, arrow: true, visibleInStages: [3, 4] },
    { id: 'ib_tp', from: 'ib_switch', to: 'token_pool', style: 'arc', color: 'amber', arcHeight: 1.1, arrow: true, visibleInStages: [3, 4] },
    { id: 'tp_gw', from: 'token_pool', to: 'gateway', style: 'arc', color: 'emerald', arcHeight: 1.2, arrow: true, visibleInStages: [3, 4] },
    { id: 'pp_mix', from: 'prompt_pool', to: 'mixed_pool', style: 'dashed', color: 'amber', arrow: false, visibleInStages: [3, 4] }
  ],
  stages: [
    {
      step: 0,
      shortLabel: '底层部件',
      tag: '00 · 底层硬件部件',
      title: '传统同构 GPU 集群：所有节点各自独立跑全程',
      summary: '在传统推理集群中，前端网关把用户请求均匀发给右侧同构的 GPU 服务器节点；每台节点都必须独立从头到尾跑完 Prompt（首字预填充）和 Token（逐字解码）两个阶段。',
      keyPoints: [
        '每个节点同时配置昂贵的顶级计算核（FLOPS）与高带宽显存（HBM Bandwidth）。',
        '请求被分配到哪台节点，其整个生命周期就锁死在这台机器上执行。',
        '节点间的高速 InfiniBand 网络在传统同构独立推理中几乎完全闲置。'
      ],
      camera: { pos: [0.0, 15.2, 15.4], target: [0.2, 0.4, 0.2] },
      highlights: { gateway: 'focus', coloc_node1: 'focus', coloc_node2: 'focus' },
      gridCells: {
        coloc_node1: [
          { state: 'free', text: 'T1', sub: '待命' }, { state: 'free', text: 'T2', sub: '待命' },
          { state: 'free', text: 'T3', sub: '待命' }, { state: 'free', text: 'T4', sub: '待命' },
          { state: 'free', text: 'T5', sub: '待命' }, { state: 'free', text: 'T6', sub: '待命' },
          { state: 'free', text: 'T7', sub: '待命' }, { state: 'free', text: 'T8', sub: '待命' }
        ],
        coloc_node2: [
          { state: 'free', text: 'T1', sub: '待命' }, { state: 'free', text: 'T2', sub: '待命' },
          { state: 'free', text: 'T3', sub: '待命' }, { state: 'free', text: 'T4', sub: '待命' },
          { state: 'free', text: 'T5', sub: '待命' }, { state: 'free', text: 'T6', sub: '待命' },
          { state: 'free', text: 'T7', sub: '待命' }, { state: 'free', text: 'T8', sub: '待命' }
        ]
      },
      callouts: [],
      flows: [
        { from: 'gateway', to: 'coloc_node1', color: 'blue', label: '常规轮询分发', rate: 0.6, speed: 0.36, size: 0.22, arcHeight: 1.0, packetShape: 'sphere' }
      ],
      metrics: [
        { label: '集群节点角色', value: '同构独立副本', percent: 50, tone: 'blue' },
        { label: '跨机 InfiniBand 利用率', value: '< 5%（近乎闲置）', percent: 5, tone: 'amber' }
      ]
    },
    {
      step: 1,
      shortLabel: '核心问题',
      tag: '01 · 核心问题',
      title: '同一硬件上两阶段特征截然相反（算力 vs 带宽）',
      summary: '看节点 #1 和节点 #2 呈现的硬件矛盾：Prompt 阶段一次并行算完几千字输入，瞬间吃满全部 Tensor Core 算力；而漫长的 Token 阶段每步只算 1 个字，却要反复搬运权重与 KV，导致昂贵算力 80% 都在空转！',
      keyPoints: [
        'Prompt 阶段（蓝色槽）：Compute-Bound，算术强度极高，决定首字延迟 TTFT。',
        'Token 阶段（青色+灰空转槽）：Memory-BW-Bound，显存带宽拉满，但顶级算力核大量闲置。',
        '采购两难：为了保住 Prompt 速度被迫全集群买最贵的 H100，在 Token 期造成巨额算力与功耗浪费。'
      ],
      camera: { pos: [0.0, 15.0, 15.0], target: [0.4, 0.4, 0.2] },
      highlights: { coloc_node1: 'focus', coloc_node2: 'alert' },
      gridCells: {
        coloc_node1: [
          { state: 'used', text: 'Prompt', sub: '算力95%' }, { state: 'used', text: 'Prompt', sub: '算力95%' },
          { state: 'used', text: 'Prompt', sub: '算力95%' }, { state: 'used', text: 'Prompt', sub: '算力95%' },
          { state: 'used', text: '算力满', sub: 'TTFT敏感' }, { state: 'used', text: '算力满', sub: 'TTFT敏感' },
          { state: 'used', text: '算力满', sub: 'TTFT敏感' }, { state: 'used', text: '算力满', sub: 'TTFT敏感' }
        ],
        coloc_node2: [
          { state: 'usedB', text: 'Token', sub: '吃满带宽' }, { state: 'wasted', text: '算力空转', sub: '仅用18%' },
          { state: 'usedB', text: 'Token', sub: '吃满带宽' }, { state: 'wasted', text: '算力空转', sub: '仅用18%' },
          { state: 'usedB', text: 'Token', sub: '吃满带宽' }, { state: 'wasted', text: '算力空转', sub: '仅用18%' },
          { state: 'usedB', text: 'Token', sub: '吃满带宽' }, { state: 'wasted', text: '算力空转', sub: '仅用18%' }
        ]
      },
      callouts: [
        { pos: [1.4, 2.0, -3.7], text: 'Prompt 期：高算力密集（Compute-Bound）', tone: 'blue' },
        { pos: [1.4, 2.0, 3.8], text: 'Token 期：高带宽低算力（昂贵算力空转）', tone: 'red' }
      ],
      flows: [],
      metrics: [
        { label: 'Prompt 阶段 GPU 算力利用率', value: '92%（算力瓶颈）', percent: 92, tone: 'blue' },
        { label: 'Token 阶段 GPU 算力有效利用率', value: '仅 18%（严重空转）', percent: 18, tone: 'red' }
      ]
    },
    {
      step: 2,
      shortLabel: '现有局限',
      tag: '02 · 现有方法的局限性',
      title: '同机混部导致长 Prompt 直接卡死所有 Token 流',
      summary: '在同构混部节点上，只要突然插进来一个 4K 长 Prompt（蓝块霸占整排时间片），同一台机器上原本正在流畅吐字的所有 Token 请求立刻被迫整体冻结停顿（红块），造成用户端肉眼可见的卡顿毛刺！',
      keyPoints: [
        '抢占式卡顿：长 Prompt 一次占用数百毫秒，同机所有正在解码的会话 TBT 延迟飙升 5 倍以上。',
        '吞吐被逼降档：为了不让 TBT 违约，系统只能强行压低并发或牺牲 Prompt 吞吐，顾此失彼。',
        '成本无解：只要两阶段还绑在同一台机器上，就不可能按需混配异构低成本带宽卡。'
      ],
      camera: { pos: [0.0, 14.6, 14.6], target: [0.4, 0.4, 0.2] },
      highlights: { coloc_node1: 'alert', coloc_node2: 'alert' },
      gridCells: {
        coloc_node1: [
          { state: 'used', text: '长Prompt', sub: '抢占中!' }, { state: 'used', text: '长Prompt', sub: '抢占中!' },
          { state: 'used', text: '长Prompt', sub: '抢占中!' }, { state: 'used', text: '长Prompt', sub: '抢占中!' },
          { state: 'wasted', text: 'Token1', sub: '卡顿等待' }, { state: 'wasted', text: 'Token2', sub: '卡顿等待' },
          { state: 'wasted', text: 'Token3', sub: '卡顿等待' }, { state: 'wasted', text: 'Token4', sub: 'TBT违约!' }
        ],
        coloc_node2: [
          { state: 'usedB', text: 'Token5', sub: '正常吐字' }, { state: 'used', text: '突发Prompt', sub: '打断!' },
          { state: 'wasted', text: 'Token5', sub: '冻结卡顿' }, { state: 'wasted', text: 'Token6', sub: '冻结卡顿' },
          { state: 'used', text: '突发Prompt', sub: '打断!' }, { state: 'wasted', text: 'Token7', sub: '延迟毛刺' },
          { state: 'wasted', text: 'Token8', sub: '延迟毛刺' }, { state: 'wasted', text: 'Token9', sub: 'TBT违约!' }
        ]
      },
      callouts: [
        { pos: [1.4, 2.2, -3.7], text: '长 Prompt 一来，同机所有 Token 立刻红灯卡死', tone: 'red' }
      ],
      flows: [
        { from: 'gateway', to: 'coloc_node1', color: 'red', label: '长短混合拥堵', rate: 1.2, speed: 0.34, size: 0.26, arcHeight: 1.2, packetShape: 'box', congested: true },
        { from: 'coloc_node2', to: 'gateway', color: 'amber', label: '断断续续卡顿回包', rate: 0.9, speed: 0.30, size: 0.2, arcHeight: 1.4, packetShape: 'sphere', congested: true }
      ],
      metrics: [
        { label: 'P99 Token 间隔延迟（TBT 毛刺）', value: '飙升 5×（严重违约）', percent: 90, tone: 'red' },
        { label: '同等功耗下的集群有效吞吐', value: '低效（被迫过配）', percent: 38, tone: 'amber' }
      ]
    },
    {
      step: 3,
      shortLabel: '本文方案',
      tag: '03 · 本文设计方案（Splitwise PD 分离）',
      title: '拆分为异构 Prompt 池 + Token 池，由 IB 逐层传 KV',
      summary: 'Splitwise 彻底打破同构混部：上方布置高算力 Prompt 池（H100）专注首字计算；下方布置高性价比带宽 Token 池专注恒定吐字；中间启用原本闲置的 400G InfiniBand 做逐层异步 RDMA 传输 KV Cache，右上方配弹性 Mixed 池吸收流量波峰。',
      keyPoints: [
        '物理零干扰：无论上方 Prompt 池涌入多长的输入，下方 Token 池的 8 个解码槽都保持绝对恒定节拍。',
        '硬件各尽其才：Prompt 池吃满 FLOPS，Token 池用低成本大带宽卡吃满 HBM，采购成本降 20%~40%。',
        '逐层流水掩盖延迟：Prompt 算完第 i 层立即经 InfiniBand 发出该层 KV，与第 i+1 层计算完全重叠！'
      ],
      camera: { pos: [0.2, 15.6, 15.6], target: [0.4, 0.4, 0.2] },
      highlights: { prompt_pool: 'focus', ib_switch: 'new', mixed_pool: 'new', token_pool: 'focus' },
      gridCells: {
        token_pool: [
          { state: 'shared', text: 'Tok 1', sub: '稳态输出' }, { state: 'shared', text: 'Tok 2', sub: '稳态输出' },
          { state: 'shared', text: 'Tok 3', sub: '稳态输出' }, { state: 'shared', text: 'Tok 4', sub: '稳态输出' },
          { state: 'shared', text: 'Tok 5', sub: '零打断' }, { state: 'shared', text: 'Tok 6', sub: '零打断' },
          { state: 'shared', text: 'Tok 7', sub: '零打断' }, { state: 'shared', text: 'Tok 8', sub: 'TBT达标' }
        ]
      },
      callouts: [
        { pos: [2.2, 2.2, 0.0], text: '激活闲置 InfiniBand：算完一层立刻异步发一层 KV', tone: 'indigo' }
      ],
      flows: [
        { from: 'prompt_pool', to: 'ib_switch', color: 'amber', label: 'Layer-wise KV RDMA', rate: 0.9, speed: 0.42, size: 0.22, arcHeight: 1.1, packetShape: 'pill' },
        { from: 'ib_switch', to: 'token_pool', color: 'amber', rate: 0.9, speed: 0.42, size: 0.22, arcHeight: 1.1, packetShape: 'pill' }
      ],
      metrics: [
        { label: 'Prompt 对 Token 的抢占干扰', value: '0%（彻底物理隔离）', percent: 2, tone: 'emerald' },
        { label: '逐层流水线掩盖网络传输开销', value: '~85% 完全重叠', percent: 85, tone: 'indigo' }
      ]
    },
    {
      step: 4,
      shortLabel: '动态运行',
      tag: '04 · 系统动态运行状况',
      title: '完整集群发包收包闭环：① Prompt → ② KV RDMA → ③ 稳态 Token',
      summary: '顺着画面中的 ① → ② → ③ 完整追踪一个请求：蓝色用户 Prompt 包从左侧网关直奔上方算力池 → 每算完一层立刻化作琥珀色 KV 数据包经中央 InfiniBand RDMA 送往下方解码池 → 解码池以稳定节拍把翠绿色 Token 输出包持续发回网关。',
      keyPoints: [
        '① 发包入站（蓝）：网关将新请求路由到高算力 Prompt 池，确保极速首字响应（低 TTFT）。',
        '② 跨机转交（琥珀）：400Gbps InfiniBand 将逐层 KV Cache 流式送达 Token 池，无需等整个 Prompt 结束。',
        '③ 稳态收包（翠绿）：Token 池无任何抢占卡顿，同等功耗预算下整集群吞吐提升 1.4× ~ 2.35×。'
      ],
      camera: { pos: [0.2, 15.8, 15.8], target: [0.4, 0.4, 0.2] },
      highlights: { prompt_pool: 'focus', ib_switch: 'new', token_pool: 'focus' },
      gridCells: {
        token_pool: [
          { state: 'shared', text: 'Req 1', sub: '25ms/tok' }, { state: 'shared', text: 'Req 2', sub: '25ms/tok' },
          { state: 'shared', text: 'Req 3', sub: '25ms/tok' }, { state: 'shared', text: 'Req 4', sub: '25ms/tok' },
          { state: 'shared', text: 'Req 5', sub: '稳态吐字' }, { state: 'shared', text: 'Req 6', sub: '稳态吐字' },
          { state: 'shared', text: 'Req 7', sub: '稳态吐字' }, { state: 'shared', text: 'Req 8', sub: 'P99达标' }
        ]
      },
      callouts: [],
      flows: [
        { from: 'gateway', to: 'prompt_pool', color: 'blue', label: '① Prompt 发包入站', rate: 1.0, speed: 0.42, size: 0.25, arcHeight: 1.1, packetShape: 'box' },
        { from: 'prompt_pool', to: 'ib_switch', color: 'amber', label: '② 逐层 KV RDMA', rate: 1.2, speed: 0.46, size: 0.21, arcHeight: 1.1, packetShape: 'pill' },
        { from: 'ib_switch', to: 'token_pool', color: 'amber', rate: 1.2, speed: 0.46, size: 0.21, arcHeight: 1.1, packetShape: 'pill' },
        { from: 'token_pool', to: 'gateway', color: 'emerald', label: '③ 恒定节拍 Token 回包', rate: 1.4, speed: 0.46, size: 0.20, arcHeight: 1.3, packetShape: 'sphere' }
      ],
      metrics: [
        { label: '同等功耗下集群有效吞吐提升', value: '1.4× ~ 2.35×', percent: 92, tone: 'emerald' },
        { label: '同等吞吐下硬件采购成本节省', value: '-20% ~ -40%', percent: 80, tone: 'indigo' },
        { label: 'P99 Token 延迟（TBT）达标率', value: '99.4%', percent: 99, tone: 'blue' }
      ]
    }
  ]
};
