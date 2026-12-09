// Layer 2: 总览域 mock 数据（图表）

// 整体成效评分卡（5 等份，单位:分）
export const SCORE_ITEMS = [
  { key: "score-network", icon: "network", value: "89", unit: "分", label: "基础网络质量" },
  { key: "score-app", icon: "globe", value: "85", unit: "分", label: "基础网络质量" },
  { key: "score-device", icon: "server", value: "96", unit: "分", label: "基础网络质量" },
  { key: "score-security", icon: "shield-check", value: "89", unit: "分", label: "基础网络质量" },
  { key: "score-experience", icon: "sparkles", value: "95", unit: "分", label: "基础网络质量" },
];

// 24小时流量趋势（每2小时采样，单位 Mbps）
export const TRAFFIC_TREND = [
  { "时间": "00:00", "上行流量": 132, "下行流量": 348 },
  { "时间": "02:00", "上行流量": 118, "下行流量": 302 },
  { "时间": "04:00", "上行流量": 126, "下行流量": 315 },
  { "时间": "06:00", "上行流量": 205, "下行流量": 486 },
  { "时间": "08:00", "上行流量": 356, "下行流量": 762 },
  { "时间": "10:00", "上行流量": 412, "下行流量": 798 },
  { "时间": "12:00", "上行流量": 328, "下行流量": 654 },
  { "时间": "14:00", "上行流量": 372, "下行流量": 715 },
  { "时间": "16:00", "上行流量": 405, "下行流量": 744 },
  { "时间": "18:00", "上行流量": 298, "下行流量": 592 },
  { "时间": "20:00", "上行流量": 344, "下行流量": 638 },
  { "时间": "22:00", "上行流量": 216, "下行流量": 452 },
];

// TOP5 设备流量（单位 Gbps）
export const TOP_DEVICE_FLOW = [
  { device: "NE8000-M8", value: 820 },
  { device: "NE40E-X8A-01", value: 645 },
  { device: "S12700E-4", value: 512 },
  { device: "USG6605E-FW1", value: 386 },
  { device: "S12700E-5", value: 340 },
];
