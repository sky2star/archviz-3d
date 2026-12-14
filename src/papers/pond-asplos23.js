// ASPLOS 2023: Pond: CXL-Based Memory Pooling Systems for Cloud Platforms (Microsoft Azure)
export const pondPaper = {
  id: 'pond-cxl-asplos23',
  meta: {
    title: 'Pond (CXL 内存池化体系结构)',
    fullTitle: 'Pond: CXL-Based Memory Pooling Systems for Cloud Platforms',
    venue: 'ASPLOS 2023',
    category: '体系结构互连 × 云机架内存池化',
    scale: '多机服务器机架与 CXL 总线级',
    insight: '通过 CXL.mem 硬件一致性交换机实现百纳秒跨机内存池化，配合 ML 预测与 zNUMA 把热页留本地、冷页入共享池，根治 DRAM 搁浅。'
  },
  legend: [
    { color: 'blue', label: '宿主 CPU / 本地热页 (~80ns)' },
    { color: 'red', label: '搁浅 DRAM / 软件高延迟陷阱' },
    { color: 'indigo', label: 'CXL 3.0 硬件通道 (~170ns) / 冷页' },
    { color: 'emerald', label: 'ML+zNUMA 调度 / 已回收复用内存' }
  ],
  entities: [
    {
      id: 'rack_base',
      label: '云数据中心机架背板',
      sublabel: 'Multi-Host Server Rack',
      kind: 'chassis',
      pos: [0, 0, 0],
      size: [16.6, 0.24, 9.8],
      color: 'neutral'
    },
    // 左栏上：Host 1（CPU + 本地 DRAM 6 格）
    {
      id: 'host1_cpu',
      label: '宿主服务器 1 · CPU',
      topText: 'Host 1 CPU',
      sublabel: 'vCPU 100% 售罄',
      kind: 'compute',
      pos: [-6.1, 0.24, -2.3],
      size: [2.5, 0.88, 2.5],
      color: 'blue'
    },
    {
      id: 'host1_dram',
      label: 'Host 1 本地 DDR5',
      sublabel: 'Local DRAM (~80ns, 2×3)',
      kind: 'memory_grid',
      pos: [-2.4, 0.24, -2.3],
      size: [3.9, 0.62, 2.5],
      color: 'teal',
      grid: { rows: 2, cols: 3 }
    },
    // 左栏下：Host 2（CPU + 本地 DRAM 6 格）
    {
      id: 'host2_cpu',
      label: '宿主服务器 2 · CPU',
      topText: 'Host 2 CPU',
      sublabel: 'vCPU 100% 售罄',
      kind: 'compute',
      pos: [-6.1, 0.24, 2.3],
      size: [2.5, 0.88, 2.5],
      color: 'blue'
    },
    {
      id: 'host2_dram',
      label: 'Host 2 本地 DDR5',
      sublabel: 'Local DRAM (~80ns, 2×3)',
      kind: 'memory_grid',
      pos: [-2.4, 0.24, 2.3],
      size: [3.9, 0.62, 2.5],
      color: 'teal',
      grid: { rows: 2, cols: 3 }
    },
    // 中栏（Stage 2 专用）：传统软件远端内存高开销路径
    {
      id: 'sw_rdma',
      label: '传统软件远端内存',
      topText: 'OS缺页 + RDMA',
      sublabel: '4KB 整页搬运 · ~5000ns',
      kind: 'module',
      pos: [2.4, 0.24, 0.0],
      size: [3.6, 0.94, 4.6],
      color: 'red',
      visibleInStages: [2]
    },
    // 中栏（Stage 3 & 4 专用）：ML+zNUMA 控制器 与 CXL 3.0 交换芯片，上下整齐排列零遮挡
    {
      id: 'ml_znuma',
      label: 'ML 预测与 zNUMA',
      topText: 'ML + zNUMA',
      sublabel: '热页留本地 · 冷页入池',
      kind: 'module',
      pos: [1.8, 0.24, -2.5],
      size: [2.8, 0.84, 2.1],
      color: 'emerald',
      visibleInStages: [3, 4]
    },
    {
      id: 'cxl_switch',
      label: 'CXL 3.0 硬件交换芯片',
      topText: 'CXL 3.0 Switch',
      sublabel: '64B Load/Store · ~170ns',
      kind: 'switch',
      pos: [1.8, 0.24, 1.1],
      size: [2.8, 0.86, 4.0],
      color: 'indigo',
      visibleInStages: [3, 4]
    },
    // 右栏（Stage 3 & 4 专用）：共享 CXL DRAM 池（3×3 = 9 格清晰丝印）
    {
      id: 'cxl_pool',
      label: '跨机共享 CXL 内存池（多主机动态按需切片）',
      sublabel: 'Pooled CXL DRAM Blades (3×3)',
      kind: 'memory_grid',
      pos: [5.7, 0.24, 0.0],
      size: [4.2, 0.66, 5.8],
      color: 'indigo',
      grid: { rows: 3, cols: 3 },
      visibleInStages: [3, 4]
    }
  ],
  links: [
    { id: 'h1_loc', from: 'host1_cpu', to: 'host1_dram', style: 'bus', color: 'blue', visibleInStages: [0, 1, 2, 3, 4] },
    { id: 'h2_loc', from: 'host2_cpu', to: 'host2_dram', style: 'bus', color: 'blue', visibleInStages: [0, 1, 2, 3, 4] },
    { id: 'h1_sw', from: 'host1_dram', to: 'sw_rdma', style: 'arc', color: 'red', arcHeight: 2.0, arrow: true, visibleInStages: [2] },
    { id: 'h2_sw', from: 'host2_dram', to: 'sw_rdma', style: 'arc', color: 'red', arcHeight: 2.0, arrow: true, visibleInStages: [2] },
    { id: 'h1_cxl', from: 'host1_dram', to: 'cxl_switch', style: 'bus', color: 'indigo', visibleInStages: [3, 4] },
    { id: 'h2_cxl', from: 'host2_dram', to: 'cxl_switch', style: 'bus', color: 'indigo', visibleInStages: [3, 4] },
    { id: 'cxl_pool_bus', from: 'cxl_switch', to: 'cxl_pool', style: 'bus', color: 'indigo', visibleInStages: [3, 4] },
    { id: 'ml_cxl', from: 'ml_znuma', to: 'cxl_switch', style: 'dashed', color: 'emerald', arrow: true, visibleInStages: [3, 4] }
  ],
  stages: [
    {
      step: 0,
      shortLabel: '底层部件',
      tag: '00 · 底层硬件部件',
      title: '云机架独立服务器：CPU 与本地 DDR5 物理绑定',
      summary: '传统云机架内，Host 1 和 Host 2 各自拥有焊死在主板上的本地 DDR5 内存通道（每台约占整机 BOM 成本的 50%）。两台机器物理隔绝，彼此之间不能借用空闲内存。',
      keyPoints: [
        '本地 DDR5 访问极快（~80ns），但容量上限在采购装机时即被写死。',
        '虚拟机（VM）只能消费其所在宿主机的本地 DRAM，跨机无硬件级访存总线。',
        '当大量租户 VM 混合调度进机架时，各台服务器的 CPU 与内存很难同时刚好用完。'
      ],
      camera: { pos: [-1.8, 14.2, 14.2], target: [-2.4, 0.4, 0.1] },
      highlights: { host1_cpu: 'focus', host1_dram: 'focus', host2_cpu: 'focus', host2_dram: 'focus' },
      gridCells: {
        host1_dram: [
          { state: 'used', text: 'VM1', sub: '使用中' }, { state: 'used', text: 'VM1', sub: '使用中' },
          { state: 'used', text: 'VM2', sub: '使用中' }, { state: 'used', text: 'VM2', sub: '使用中' },
          { state: 'free', text: '空闲', sub: '可分配' }, { state: 'free', text: '空闲', sub: '可分配' }
        ],
        host2_dram: [
          { state: 'used', text: 'VM3', sub: '使用中' }, { state: 'used', text: 'VM3', sub: '使用中' },
          { state: 'used', text: 'VM4', sub: '使用中' }, { state: 'used', text: 'VM4', sub: '使用中' },
          { state: 'free', text: '空闲', sub: '可分配' }, { state: 'free', text: '空闲', sub: '可分配' }
        ]
      },
      callouts: [],
      flows: [
        { from: 'host1_cpu', to: 'host1_dram', color: 'blue', label: '本地 DDR5 (~80ns)', rate: 0.8, speed: 0.45, size: 0.2, arcHeight: 0.5, packetShape: 'sphere' }
      ],
      metrics: [
        { label: 'DRAM 占单台云服务器 BOM 成本', value: '~50%', percent: 50, tone: 'blue' },
        { label: '本地 DDR5 访问延迟', value: '~80 ns', percent: 16, tone: 'emerald' }
      ]
    },
    {
      step: 1,
      shortLabel: '核心问题',
      tag: '01 · 核心问题',
      title: 'CPU 售罄后，25% 昂贵本地 DRAM 被困死搁浅',
      summary: '看左侧两台服务器：Host 1 与 Host 2 的 vCPU 核心都已经 100% 分配完毕，无法再接新 VM；结果各自剩下来的 2 格本地 DRAM（红块“搁浅空置”）永远租不出去，造成云厂商巨额硬件浪费。',
      keyPoints: [
        '内存搁浅（Memory Stranding）：CPU 核先耗尽，剩余本地内存因为跨不出主板边界而彻底闲置。',
        'Azure 真实集群测量：全数据中心平均高达 ~25% 的物理 DRAM 处于搁浅状态。',
        '此外不少租户 VM 申请了大容量内存却长期不碰触，进一步加剧物理内存闲置。'
      ],
      camera: { pos: [-1.8, 13.8, 13.8], target: [-2.4, 0.4, 0.1] },
      highlights: { host1_dram: 'alert', host2_dram: 'alert', host1_cpu: 'focus', host2_cpu: 'focus' },
      gridCells: {
        host1_dram: [
          { state: 'used', text: 'VM1', sub: '在用' }, { state: 'used', text: 'VM1', sub: '在用' },
          { state: 'used', text: 'VM2', sub: '在用' }, { state: 'used', text: 'VM2', sub: '在用' },
          { state: 'wasted', text: '搁浅!', sub: '无法出租' }, { state: 'wasted', text: '搁浅!', sub: '无法出租' }
        ],
        host2_dram: [
          { state: 'used', text: 'VM3', sub: '在用' }, { state: 'used', text: 'VM3', sub: '在用' },
          { state: 'used', text: 'VM4', sub: '在用' }, { state: 'used', text: 'VM4', sub: '在用' },
          { state: 'wasted', text: '搁浅!', sub: '无法出租' }, { state: 'wasted', text: '搁浅!', sub: '无法出租' }
        ]
      },
      callouts: [
        { pos: [-2.4, 2.0, 0.0], text: 'CPU 已满无法再开 VM → 红色 DRAM 彻底困死在机箱内', tone: 'red' }
      ],
      flows: [],
      metrics: [
        { label: '全集群搁浅 DRAM 浪费比例', value: '~25%（巨额成本沉没）', percent: 75, tone: 'red' },
        { label: 'Host CPU 核心分配率', value: '100%（已满额）', percent: 100, tone: 'amber' }
      ]
    },
    {
      step: 2,
      shortLabel: '现有局限',
      tag: '02 · 现有方法的局限性',
      title: '传统软件远端内存（RDMA）延迟暴增 50 倍以上',
      summary: '在 CXL 硬件出现前，跨机共享内存只能靠 OS 缺页异常 + RDMA 网卡软件换页。每次远端访存都要陷入内核、整页搬运 4KB，延迟从 80ns 恶化到 ~5000ns，完全无法满足公有云严苛的性能 SLA。',
      keyPoints: [
        '微秒级软件泥潭：触发 OS Page Fault 与网络协议栈，访问延迟比本地慢 50~100 倍。',
        '粗粒度读写放大：CPU 哪怕只读 64B 缓存行，也要经网络来回倒腾整块 4KB 内存页。',
        '黑盒 VM 性能崩塌：公有云无法修改租户应用代码，高尾延迟直接导致 SLA 违约。'
      ],
      camera: { pos: [-0.2, 14.8, 14.8], target: [-0.6, 0.4, 0.1] },
      highlights: { sw_rdma: 'alert', host1_dram: 'dim', host2_dram: 'dim' },
      gridCells: {
        host1_dram: [
          { state: 'used', text: 'VM1', sub: '本地' }, { state: 'used', text: 'VM1', sub: '本地' },
          { state: 'used', text: 'VM2', sub: '本地' }, { state: 'fragment', text: '缺页!', sub: '等RDMA' },
          { state: 'free', text: '削减', sub: '空' }, { state: 'free', text: '削减', sub: '空' }
        ],
        host2_dram: [
          { state: 'used', text: 'VM3', sub: '本地' }, { state: 'used', text: 'VM3', sub: '本地' },
          { state: 'used', text: 'VM4', sub: '本地' }, { state: 'fragment', text: '缺页!', sub: '等RDMA' },
          { state: 'free', text: '削减', sub: '空' }, { state: 'free', text: '削减', sub: '空' }
        ]
      },
      callouts: [
        { pos: [2.4, 2.5, -2.9], text: '软件陷入内核 + 4KB 整页拷贝，延迟高达 ~5000ns', tone: 'red' }
      ],
      flows: [
        { from: 'host1_dram', to: 'sw_rdma', color: 'red', label: 'OS 缺页阻塞 (~5000ns)', rate: 1.0, speed: 0.28, size: 0.26, arcHeight: 2.0, packetShape: 'box', congested: true },
        { from: 'host2_dram', to: 'sw_rdma', color: 'red', rate: 1.0, speed: 0.28, size: 0.26, arcHeight: 2.0, packetShape: 'box', congested: true }
      ],
      metrics: [
        { label: '软件 RDMA 远端访问延迟', value: '~5,000 ns (50×+ 退化)', percent: 95, tone: 'red' },
        { label: '租户 VM 性能无损达标率', value: '仅 28%（无法上生产）', percent: 28, tone: 'amber' }
      ]
    },
    {
      step: 3,
      shortLabel: '本文方案',
      tag: '03 · 本文设计方案（Pond CXL 内存池化）',
      title: 'CXL 3.0 硬件百纳秒直通 + ML & zNUMA 冷热隔离',
      summary: 'Pond 削减单机多余本地内存，集中汇聚到右侧跨机共享的 CXL DRAM 池：中央 CXL 3.0 交换芯片直接用硬件 Load/Store 按 64B 缓存行直通访问（~170ns）；上方 ML 预测器与零核心虚拟 NUMA（zNUMA）把热页锁在本地、冷页精准切片放进 CXL 池。',
      keyPoints: [
        '纯硬件 Load/Store：彻底绕过 OS 缺页异常，延迟压至与跨 Socket NUMA 同级（~170ns）。',
        '冷热分离（看精准箭头）：Host 1 和 Host 2 本地 100% 装满热页，各自冷页切片按需映射到右侧共享 CXL 池。',
        '消除单机搁浅：右侧共享池由多台宿主机弹性按需瓜分，单机不再需要为最坏配比多买冗余内存。'
      ],
      camera: { pos: [1.2, 17.6, 18.2], target: [1.2, 0.4, 0.2] },
      highlights: { ml_znuma: 'new', cxl_switch: 'new', cxl_pool: 'focus', host1_dram: 'focus', host2_dram: 'focus' },
      gridCells: {
        host1_dram: [
          { state: 'hot', text: 'VM1热', sub: '本地80ns' }, { state: 'hot', text: 'VM1热', sub: '本地80ns' },
          { state: 'hot', text: 'VM2热', sub: '本地80ns' }, { state: 'hot', text: 'VM2热', sub: '本地80ns' },
          { state: 'hot', text: '热页满', sub: '无搁浅' }, { state: 'cold', text: '冷溢出', sub: '→CXL池' }
        ],
        host2_dram: [
          { state: 'hot', text: 'VM3热', sub: '本地80ns' }, { state: 'hot', text: 'VM3热', sub: '本地80ns' },
          { state: 'hot', text: 'VM4热', sub: '本地80ns' }, { state: 'hot', text: 'VM4热', sub: '本地80ns' },
          { state: 'hot', text: '热页满', sub: '无搁浅' }, { state: 'cold', text: '冷溢出', sub: '→CXL池' }
        ],
        cxl_pool: [
          { state: 'cold', text: 'S0', sub: 'H1冷页' }, { state: 'cold', text: 'S1', sub: 'H1冷页' }, { state: 'shared', text: 'S2', sub: '动态池' },
          { state: 'cold', text: 'S3', sub: 'H1冷页' }, { state: 'cold', text: 'S4', sub: 'H2冷页' }, { state: 'shared', text: 'S5', sub: '动态池' },
          { state: 'cold', text: 'S6', sub: 'H2冷页' }, { state: 'cold', text: 'S7', sub: 'H2冷页' }, { state: 'free', text: 'S8', sub: '共享空闲' }
        ]
      },
      cellLinks: [
        { fromEntity: 'host1_dram', fromCell: 5, toEntity: 'cxl_pool', toCell: 0, color: 'indigo', arcHeight: 2.3, label: 'H1 冷页切片 → CXL' },
        { fromEntity: 'host2_dram', fromCell: 5, toEntity: 'cxl_pool', toCell: 6, color: 'indigo', arcHeight: 2.1, label: 'H2 冷页切片 → CXL' }
      ],
      callouts: [],
      flows: [],
      metrics: [
        { label: 'CXL.mem 硬件池化访问延迟', value: '~170 ns（比 RDMA 快 30×）', percent: 24, tone: 'emerald' },
        { label: '全集群总 DRAM 采购量节省', value: '-7% ~ -10%（数亿美元级）', percent: 86, tone: 'indigo' }
      ]
    },
    {
      step: 4,
      shortLabel: '动态运行',
      tag: '04 · 系统动态运行状况',
      title: '双速分级访存：① 本地热页 (~80ns) 与 ② 跨机 CXL 64B 直通 (~170ns)',
      summary: '在线生产运行中，90%+ 的热数据访问（蓝包）全部在本地 DDR5 80ns 极速消化；少量冷页与弹性溢出请求（靛蓝包）经由中央 CXL 3.0 交换芯片按 64B 缓存行粒度直达共享池并即时返回，池内切片在多机间动态回收复用。',
      keyPoints: [
        '① 本地热通道（蓝）：热工作集命中本地 DDR5，性能零损失。',
        '② 硬件冷通道（靛蓝）：CXL.mem 直接读写远端共享池，免软件换页、免 4KB 放大。',
        '生产实测收益：>99% 租户 VM 满足 Same-NUMA 严苛性能约束，集群搁浅内存降至 6% 以下。'
      ],
      camera: { pos: [1.2, 17.8, 18.4], target: [1.2, 0.4, 0.2] },
      highlights: { host1_cpu: 'focus', host2_cpu: 'focus', cxl_switch: 'new', cxl_pool: 'focus' },
      gridCells: {
        host1_dram: [
          { state: 'hot', text: 'VM1热', sub: '命中92%' }, { state: 'hot', text: 'VM1热', sub: '命中92%' },
          { state: 'hot', text: 'VM2热', sub: '命中92%' }, { state: 'hot', text: 'VM2热', sub: '命中92%' },
          { state: 'hot', text: '热工作集', sub: '80ns直达' }, { state: 'cold', text: '冷通道', sub: 'CXL直通' }
        ],
        host2_dram: [
          { state: 'hot', text: 'VM3热', sub: '命中91%' }, { state: 'hot', text: 'VM3热', sub: '命中91%' },
          { state: 'hot', text: 'VM4热', sub: '命中91%' }, { state: 'hot', text: 'VM4热', sub: '命中91%' },
          { state: 'hot', text: '热工作集', sub: '80ns直达' }, { state: 'cold', text: '冷通道', sub: 'CXL直通' }
        ],
        cxl_pool: [
          { state: 'cold', text: 'S0', sub: 'H1冷页' }, { state: 'cold', text: 'S1', sub: 'H1冷页' }, { state: 'shared', text: 'S2', sub: '已回收复用' },
          { state: 'cold', text: 'S3', sub: 'H1冷页' }, { state: 'cold', text: 'S4', sub: 'H2冷页' }, { state: 'shared', text: 'S5', sub: '已回收复用' },
          { state: 'cold', text: 'S6', sub: 'H2冷页' }, { state: 'cold', text: 'S7', sub: 'H2冷页' }, { state: 'free', text: 'S8', sub: '共享缓冲' }
        ]
      },
      callouts: [],
      flows: [
        { from: 'host1_cpu', to: 'host1_dram', color: 'blue', label: '① 热页本地直达 (~80ns)', rate: 1.2, speed: 0.52, size: 0.2, arcHeight: 0.7, packetShape: 'sphere' },
        { from: 'host2_cpu', to: 'host2_dram', color: 'blue', rate: 1.2, speed: 0.52, size: 0.2, arcHeight: 0.7, packetShape: 'sphere' },
        { from: 'host1_dram', to: 'cxl_switch', color: 'indigo', label: '② 冷页 CXL.mem 64B (~170ns)', rate: 1.0, speed: 0.44, size: 0.2, arcHeight: 1.1, packetShape: 'pill' },
        { from: 'cxl_switch', to: 'cxl_pool', color: 'indigo', rate: 1.2, speed: 0.46, size: 0.21, arcHeight: 0.9, packetShape: 'box' },
        { from: 'cxl_pool', to: 'cxl_switch', color: 'emerald', label: '③ 缓存行返回与切片回收', rate: 1.0, speed: 0.46, size: 0.19, arcHeight: 1.6, packetShape: 'pill' }
      ],
      metrics: [
        { label: 'VM 满足 Same-NUMA 性能达标率', value: '> 99%', percent: 99, tone: 'emerald' },
        { label: '搁浅 DRAM 削减成效', value: '25% → < 6%', percent: 88, tone: 'indigo' },
        { label: '本地 DDR5 热页命中率', value: '> 90%', percent: 91, tone: 'blue' }
      ]
    }
  ]
};
