// Layer 2: 网络排障流程 mock 数据 — AI 回复卡片步骤流(7 阶段 / 20 步骤)
// 思考步骤(think): 标题"思考中"→"已完成", 内容逐字打印, 完成后可折叠
// 执行步骤(exec): 标题"执行「...」工具", 内容 + 图标卡片/数字卡片
// 子步骤(subs): 步骤 14/15/16 各含 2 个子步骤(优化方案推荐 / 执行结果)
// 图标卡片: 高 24px, 间距 8px, 宽随内容; 两段文案间隔, 后段颜色淡

export const TS_STEPS = [
  // ---- 阶段 1: 定位主体与基础信息 ----
  {
    id: 1,
    kind: "think",
    lines: [
      "技能已加载。现在按照应用体验排障工作流执行",
      "首先，开启阶段1：定位主体与基础信息，执行查询用户信息工具",
    ],
  },
  {
    id: 2,
    kind: "exec",
    title: "执行「查询用户基本信息」工具",
    content:
      "已成功执行，用户“智能办公电脑”通过SSID-Live连接至实验室的AP-1，IP是10.26.120.249，时延 >100ms，丢包较高",
    cards: [
      { kind: "icon", icon: "user", parts: ["用户详情"] },
      { kind: "num", text: "+2" },
    ],
  },
  // ---- 阶段 2: 提取完整网络 ----
  {
    id: 3,
    kind: "think",
    lines: [
      "已获取用户信息，用户存在明显质量问题",
      "现在进入阶段二：提取完整网络，执行查询路径信息工具",
    ],
  },
  {
    id: 4,
    kind: "exec",
    title: "执行「查询路径信息」工具",
    content:
      "已成功执行 查询路径信息工具，已获取用户端到应用服务端的完整网络节点拓扑链路信息，完整路径Client（10.26.120.249）-> AP（AP-1）->ACC（ACC-1）->AGG(AGG-1)->Core(Core)->FW（Fw）-> 应用",
    cards: [
      { kind: "icon", icon: "route", parts: ["关联关系", "路径信息"] },
      { kind: "num", text: "+1" },
    ],
  },
  // ---- 阶段 3: 异常定界 ----
  {
    id: 5,
    kind: "think",
    lines: [
      "已获取完整网络拓扑",
      "现在进入阶段三：异常定界，执行应用质量定界工具，查询用户使用数采公有云应用的时延和丢包情况",
    ],
  },
  {
    id: 6,
    kind: "exec",
    title: "执行「应用质量定界」工具",
    content:
      "已成功执行“应用质量定界”工具，已获取用户接入网络全链路的时延和丢包指标数据，无线侧AP-1丢包30.0%，时延70ms、接入ACC-1-汇聚AGG-1侧丢包20.0% ，时延1ms、广域侧丢包20.0% ，时延30ms",
    cards: [
      { kind: "icon", icon: "map", parts: ["数字地图", "应用质量还原"] },
      { kind: "num", text: "+2" },
    ],
  },
  // ---- 阶段 4: 无线网络排障 ----
  {
    id: 7,
    kind: "think",
    lines: [
      "无线侧、接入-汇聚侧、广域侧均存在较高丢包需要进一步诊断",
      "现在进入阶段四：无线网络网络排障，先排查无线侧问题AP-1",
    ],
  },
  {
    id: 8,
    kind: "exec",
    title: "执行「AP故障查询」工具",
    content: "已成功执行“AP故障查询”工具，发现空口利用率偏高（95%）",
    cards: [
      { kind: "icon", icon: "map", parts: ["数字地图", "AP故障定位"], tint: "warn" },
    ],
  },
  {
    id: 9,
    kind: "exec",
    title: "执行「无线异常流量分析」工具",
    content:
      "已成功执行“无线异常流量分析”工具，经过“异常流识别算法”，发现AP-1下存在高流量客户“王博”，正在进行大文件上传",
    cards: [
      { kind: "icon", icon: "map", parts: ["数字地图", "无线故障定位"], tint: "warn" },
    ],
  },
  {
    id: 10,
    kind: "exec",
    title: "执行「有线类问题排障」工具",
    content:
      "已成功执行“有线类问题排障”工具，经过“光模块异常分析算法”发现光链路亚健康，收光功率持续劣化（ACC-1侧约-40.0dBm,严重劣化），疑似光纤损伤",
    cards: [
      { kind: "icon", icon: "map", parts: ["数字地图", "有线故障定位"], tint: "warn" },
      { kind: "num", text: "+4" },
    ],
  },
  {
    id: 11,
    kind: "exec",
    title: "执行「广域类问题排障」工具",
    content: "已成功执行“广域类问题排障”工具，发现出口带宽利用率100%",
    cards: [
      { kind: "icon", icon: "gauge", parts: ["广域带宽利用率"], tint: "warn" },
    ],
  },
  {
    id: 12,
    kind: "exec",
    title: "执行「广域异常流分析」工具",
    content:
      "已成功执行“广域异常流分析”工具，基于历史流量建模，实时异常流量检测。发现同样由于存在高流量客户“王博”，正在进行大文件上传",
    cards: [
      { kind: "icon", icon: "chart-column", parts: ["应用流量分析"], tint: "warn" },
    ],
  },
  // ---- 阶段 5: 故障修复 ----
  {
    id: 13,
    kind: "think",
    lines: [
      "综合诊断故障根因为“本身有线口光纤存在损伤，多人连接在同一个AP上，同时存在大文件上传，导致AP空口利用率偏高、WAN侧带宽不足，引发体验问题”",
      "现在进入阶段五：故障修复，综合故障根因，我们将进行从无线、有线、广域的全面保障",
    ],
  },
  {
    id: 14,
    kind: "exec",
    title: "执行「无线优化方案下发」工具",
    subs: [
      {
        title: "优化方案推荐",
        content: "空口侧对大流量用户进行限速处理，释放空口资源",
        cards: [{ kind: "icon", icon: "map", parts: ["数字地图", "方案推荐"] }],
      },
      {
        title: "执行结果",
        content: "将王博的电脑由100Mbps限速至20Mbps，空口利用率降低至30%",
        cards: [{ kind: "icon", icon: "map", parts: ["数字地图", "执行结果"] }],
      },
    ],
  },
  {
    id: 15,
    kind: "exec",
    title: "执行「广域优化方案下发」工具",
    subs: [
      {
        title: "优化方案推荐",
        content: "结合广域优化算法，自动生成基于应用的广域选路策略与大流量抑制策略",
        cards: [{ kind: "icon", icon: "map", parts: ["数字地图", "方案推荐"] }],
      },
      {
        title: "执行结果",
        content: "实现将大文件下载流切换至联通专线",
        cards: [{ kind: "icon", icon: "map", parts: ["数字地图", "执行结果"] }],
      },
    ],
  },
  {
    id: 16,
    kind: "exec",
    title: "执行「有线优化方案下发」工具",
    confirm: true,
    subs: [
      {
        title: "优化方案推荐",
        content: "将有线链路切换至备用链路，优先保证有线业务正常",
        cards: [{ kind: "icon", icon: "map", parts: ["数字地图", "方案推荐"] }],
      },
      {
        title: "执行结果",
        content: "已将通过汇聚交换机2的路线切换至汇聚交换机1，业务正常",
        cards: [{ kind: "icon", icon: "map", parts: ["数字地图", "执行结果"] }],
      },
    ],
  },
  // ---- 阶段 6: 仿真测试 ----
  {
    id: 17,
    kind: "think",
    lines: [
      "现在进入阶段六：基于高清网络数字地图和AI仿真算法，对业务进行仿真测试",
    ],
  },
  {
    id: 18,
    kind: "exec",
    title: "执行「iFlow仿真」工具",
    content:
      "已成功执行“Flow仿真”工具，按照WIFI分布，自动选择STA模式AP进行覆盖测试，对AP进行模式切换，并发起仿真验证",
    cards: [
      { kind: "icon", icon: "map", parts: ["数字地图", "仿真测试"], rainbow: true },
    ],
  },
  // ---- 阶段 7: 复查指标 ----
  {
    id: 19,
    kind: "think",
    lines: [
      "现在进入阶段七：检查用户使用数采公有云应用的最新的时延和丢包情况",
    ],
  },
  {
    id: 20,
    kind: "exec",
    title: "执行「应用质量定界」工具",
    content:
      "已成功执行“应用质量定界”工具，已获取用户接入网络全链路的时延和丢包指标数据，无线侧AP-1丢包0.1%，时延10ms、接入ACC-1-汇聚AGG-1侧丢包0.0% ，时延0.2ms、广域侧丢包1.0% ，时延1ms",
    cards: [
      { kind: "icon", icon: "map", parts: ["数字地图", "执行结果"], rainbow: true },
      { kind: "num", text: "+2" },
    ],
  },
];

// 阶段映射:每个思考步骤对应的执行步骤列表(用于判断思考是否已"已完成")
// 一个思考步骤的"已完成"状态 = 其阶段内所有执行步骤均已越过
export const TS_PHASES = [
  { think: 1, execs: [2] },
  { think: 3, execs: [4] },
  { think: 5, execs: [6] },
  { think: 7, execs: [8, 9, 10, 11, 12] },
  { think: 13, execs: [14, 15, 16] },
  { think: 17, execs: [18] },
  { think: 19, execs: [20] },
];

// 总结区域数据(全部步骤完成后展示)
export const TS_SUMMARY = {
  title: "总结",
  text:
    "智能办公电脑数据传输画面卡顿的问题已解决，现在用户直播机器人可以流畅直播。为解决用户反馈的问题，对广域、无线、有线的全面检测，发现 3 处异常，已自动修复，并检查网络已完全恢复正常。以下是业务恢复总结。您可以按需查看并生成处置报告",
  result: {
    title: "智能办公电脑数据传输画面体验",
    tag: "已处置",
    descPre:
      "通过对无线侧异常大流量、广域带宽不足、交换机间光纤损伤3个异常事件处置。智能办公电脑传输画面体验恢复正常。智能VR终端当前指标：",
    descHighlight: "时延10ms，丢包0.1%",
  },
  hintPre: "如需分析可",
  hintLink: "生成诊断报告",
};
