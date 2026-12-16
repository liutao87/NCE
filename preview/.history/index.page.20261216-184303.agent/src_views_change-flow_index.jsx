import { useState, useRef, useLayoutEffect, useId, useEffect } from "react";
import { Checkbox, Pagination } from "antd";
import { Icon } from "../../../assets/shared/icon.jsx";
import Chart from "../../../assets/shared/chart.jsx";
import { useApp } from "../../context.jsx";
import "./index.css";

// Layer 4: 配置变更流程 — .cf-flow 画布(上下布局,13 个工具执行结果模块)
// 模块 = 首行(执行 XX 工具 + 仅看结论复选框,两端对齐) + 结果卡片纵向堆叠;
// 卡片统一深色底 rgba(42,42,42,0.75),圆角 0.5rem

// 模块首行:左「执行 XX 工具」(plain=true 时直接显示原文)/ 右「仅看结论」复选框
function ModuleHead({ tool, plain = false }) {
  return (
    <div className="cf-module-head">
      <span className="cf-module-tool">
        {plain ? tool : `执行 ${tool} 工具`}
      </span>
      <Checkbox className="cf-module-check">仅看结论</Checkbox>
    </div>
  );
}

// 通用结果卡片:标题行(图标 + 标题 + 可选右侧附加内容) + 内容
// half = 与栅格卡同宽;boxed = 内容区带边框;map = 内容区为点状矩阵地图 + 拓扑流程图;
// mapBg = 仅点状矩阵背景(不渲染流程图,渲染 children);
// mapData = 地图拓扑数据变体(默认全量拓扑);noLink = 标题行最右侧不显示 external-link 图标
function Panel({
  title,
  icon,
  half = false,
  boxed = false,
  map = false,
  mapBg = false,
  mapData,
  titleExtra,
  noLink = false,
  children,
}) {
  // 地图卡默认 titleExtra:下拉选择器(可被显式传入覆盖)
  const defaultMapExtra = (map || mapBg) && !titleExtra ? (
    <span className="cf-panel-title-extra">
      A制造工厂/采集中心
      <Icon name="chevron-down" size="0.875rem" color="#939393" />
    </span>
  ) : null;
  const extra = titleExtra || defaultMapExtra;
  return (
    <div className={`cf-panel ${half ? "cf-panel--half" : ""}`}>
      <div className="cf-panel-title">
        <Icon name={icon} size="0.875rem" />
        <span className="cf-panel-title-text">{title}</span>
        {extra}
        {noLink ? null : (
          <Icon
            name="external-link"
            size="0.875rem"
            color="#939393"
            className="cf-panel-title-link"
          />
        )}
      </div>
      <div
        className={`cf-panel-body ${boxed ? "cf-panel-body--boxed" : ""} ${
          map || mapBg ? "cf-panel-body--map" : ""
        } ${map && !mapData ? "cf-panel-body--map-main" : ""}`}
      >
        {map ? <FlowMap data={mapData} /> : children}
      </div>
    </div>
  );
}

// 占位内容区(趋势图等待呈现)
function Canvas() {
  return <div className="cf-panel-canvas" />;
}

// Catmull-Rom → 三次贝塞尔:过点平滑曲线
function smoothPath(pts) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

// 阈值趋势图(SVG 自绘):y 轴刻度/单位 + x 轴时间 + 红色虚线阈值;
// 曲线按阈值分色(上方红 #E54545,下方 belowColor);areaMode:
//   "area"      = 面积图:曲线到图底,下方/上方两段渐变填充(广域带宽利用率,蓝/红)
//   "threshold" = 曲线到虚线区域做淡红渐变,仅阈值上方可见(时延/丢包趋势,下方绿线)
function ThresholdAreaChart({
  yUnit,
  yTicks,
  xLabels,
  threshold,
  points,
  belowColor,
  areaMode,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const W = 600;
  const H = 220;
  const PL = 44; // y 轴刻度区
  const PR = 12;
  const PT = 18; // 顶部预留(单位标签)
  const PB = 26; // x 轴标签区
  const plotW = W - PL - PR;
  const plotH = H - PT - PB;
  const yMax = Math.max(...yTicks);
  const yMin = Math.min(...yTicks);
  const xAt = (i) => PL + (plotW * i) / (points.length - 1);
  const yAt = (v) => PT + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  const pts = points.map((v, i) => [xAt(i), yAt(v)]);
  const line = smoothPath(pts);
  const yTh = yAt(threshold);
  const baseY = areaMode === "area" ? PT + plotH : yTh;
  const last = pts[pts.length - 1];
  const area = `${line} L ${last[0].toFixed(2)} ${baseY.toFixed(2)} L ${pts[0][0].toFixed(2)} ${baseY.toFixed(2)} Z`;

  return (
    <svg className="cf-chart" viewBox={`0 0 ${W} ${H}`} role="img">
      <defs>
        <clipPath id={`ca-${uid}`}>
          <rect x={PL} y={PT} width={plotW} height={Math.max(0, yTh - PT)} />
        </clipPath>
        <clipPath id={`cb-${uid}`}>
          <rect
            x={PL}
            y={yTh}
            width={plotW}
            height={Math.max(0, PT + plotH - yTh)}
          />
        </clipPath>
        <linearGradient id={`ga-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E54545" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#E54545" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id={`gb-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={belowColor} stopOpacity="0.22" />
          <stop offset="100%" stopColor={belowColor} stopOpacity="0.03" />
        </linearGradient>
      </defs>
      {/* 横向网格线 + y 轴刻度 */}
      {yTicks.map((t) => (
        <g key={`yt-${t}`}>
          <line
            x1={PL}
            y1={yAt(t)}
            x2={W - PR}
            y2={yAt(t)}
            className="cf-chart-grid"
          />
          <text
            x={PL - 6}
            y={yAt(t) + 3.5}
            textAnchor="end"
            className="cf-chart-tick"
          >
            {t}
          </text>
        </g>
      ))}
      {/* y 轴单位 */}
      <text x={PL - 6} y={PT - 6} textAnchor="end" className="cf-chart-tick">
        {yUnit}
      </text>
      {/* x 轴时间标签 */}
      {xLabels.map((lb, i) => (
        <text
          key={`xl-${i}`}
          x={xAt(i)}
          y={H - 8}
          textAnchor="middle"
          className="cf-chart-tick"
        >
          {lb}
        </text>
      ))}
      {/* 坐标轴 */}
      <line x1={PL} y1={PT} x2={PL} y2={PT + plotH} className="cf-chart-axis" />
      <line
        x1={PL}
        y1={PT + plotH}
        x2={W - PR}
        y2={PT + plotH}
        className="cf-chart-axis"
      />
      {/* 阈值红色虚线 */}
      <line
        x1={PL}
        y1={yTh}
        x2={W - PR}
        y2={yTh}
        className="cf-chart-threshold"
      />
      {/* 面积填充(按模式) */}
      {areaMode === "area" ? (
        <g>
          <path d={area} fill={`url(#gb-${uid})`} clipPath={`url(#cb-${uid})`} />
          <path d={area} fill={`url(#ga-${uid})`} clipPath={`url(#ca-${uid})`} />
        </g>
      ) : (
        <path d={area} fill={`url(#ga-${uid})`} clipPath={`url(#ca-${uid})`} />
      )}
      {/* 曲线:阈值上方红、下方指定色 */}
      <path
        d={line}
        fill="none"
        stroke="#E54545"
        strokeWidth="2"
        clipPath={`url(#ca-${uid})`}
      />
      <path
        d={line}
        fill="none"
        stroke={belowColor}
        strokeWidth="2"
        clipPath={`url(#cb-${uid})`}
      />
    </svg>
  );
}

// ----- 应用流量分布(桑基流图:三条链路 → 四类流量带) -----
const FLOW_DIST_CATS = [
  { name: "数据类", color: "#4C8DFF" },
  { name: "企业服装类", color: "#36C18D" },
  { name: "实时类", color: "#AD66FF" },
  { name: "其它", color: "#9A9A9A" },
];

const FLOW_DIST_LINKS = [
  { name: "internet", cap: "容量500M", rec: "70M", flows: [40, 100, 60, 50] },
  { name: "MPLS-联通", cap: "容量300M", rec: "60M", flows: [30, 80, 50, 40] },
  { name: "MPLS-移动", cap: "容量500M", rec: "90M", flows: [50, 120, 70, 60] },
];

// 应用流量分布:左侧三条链路(y 轴,两行标签)各流出四条分类色流量带,
// 带末端标注流量值,最右为推荐值,底部四色图例(x 轴位置)
function FlowDistChart() {
  const links = FLOW_DIST_LINKS;
  const cats = FLOW_DIST_CATS;
  const W = 600;
  const H = 260;
  const PT = 14;
  const PB = 10;
  const plotH = H - PT - PB;
  const ROW_GAP = 28; // 行间距
  const RIBBON_GAP = 2; // 同行流量带间隙
  const totals = links.map((l) => l.flows.reduce((a, b) => a + b, 0));
  const grand = totals.reduce((a, b) => a + b, 0);
  const scale =
    (plotH -
      (links.length - 1) * ROW_GAP -
      links.length * (cats.length - 1) * RIBBON_GAP) /
    grand;

  const LX = 118; // 左节点条 x
  const BAR_W = 8;
  const RX = 480; // 流量带右端

  let y = PT;
  const rows = links.map((l, j) => {
    const node = {
      y,
      h: totals[j] * scale + (cats.length - 1) * RIBBON_GAP,
    };
    y += node.h + ROW_GAP;
    return node;
  });

  return (
    <div className="cf-flowdist">
      <div className="cf-flowdist-head">
        <div className="cf-flowdist-period">
          <span>2021/06/30-2021/07/30</span>
          <span>现状</span>
        </div>
        <span className="cf-flowdist-rec-title">推荐</span>
      </div>
      <svg className="cf-sankey" viewBox={`0 0 ${W} ${H}`} role="img">
        {links.map((l, j) => {
          const node = rows[j];
          const x1 = LX + BAR_W;
          let py = node.y;
          return (
            <g key={`row-${j}`}>
              {/* 左节点条 + 两行标签 */}
              <rect
                x={LX}
                y={node.y}
                width={BAR_W}
                height={node.h}
                rx="2"
                fill="#9A9A9A"
              />
              <text
                x={LX - 8}
                y={node.y + node.h / 2 - 2}
                textAnchor="end"
                className="cf-sankey-label"
              >
                {l.name}
              </text>
              <text
                x={LX - 8}
                y={node.y + node.h / 2 + 10}
                textAnchor="end"
                className="cf-sankey-sub"
              >
                {l.cap}
              </text>
              {/* 四条分类色流量带 + 末端值 */}
              {cats.map((c, ci) => {
                const v = l.flows[ci];
                const th = v * scale;
                const d = `M ${x1} ${py.toFixed(2)} L ${RX} ${py.toFixed(2)} L ${RX} ${(
                  py + th
                ).toFixed(2)} L ${x1} ${(py + th).toFixed(2)} Z`;
                const el = (
                  <g key={`rib-${j}-${ci}`}>
                    <path d={d} fill={c.color} opacity="0.4">
                      <title>{`${l.name} ${c.name} ${v}M`}</title>
                    </path>
                    <text
                      x={RX + 6}
                      y={(py + th / 2 + 3).toFixed(2)}
                      className="cf-sankey-value"
                    >
                      {v}M
                    </text>
                  </g>
                );
                py += th + RIBBON_GAP;
                return el;
              })}
            </g>
          );
        })}
      </svg>
      <div className="cf-flowdist-legend">
        {cats.map((c) => (
          <span className="cf-flowdist-legend-item" key={c.name}>
            <span
              className="cf-flowdist-legend-dot"
              style={{ background: c.color }}
            />
            {c.name}
          </span>
        ))}
      </div>
    </div>
  );
}

// ----- 趋势面积图(平均丢包率 / 平均时延) -----
// 5 个时间点的平滑蓝色曲线 + 蓝色半透明面积填充;
// y 轴固定刻度 + #939393 刻度值,图例隐藏,标题白色
const TREND_TIMES = ["08:00", "08:30", "09:00", "10:00", "10:30"];
const LOSS_TREND_VALUES = [2, 5, 3, 8, 6]; // 0~10 间浮动(%)
const LATENCY_TREND_VALUES = [5, 15, 10, 25, 20]; // 0~30 间浮动

// 平均丢包率趋势:y 轴 0~60 步长 10,单位 %
const LOSS_TREND_OPTION = {
  data: TREND_TIMES.map((t, i) => ({ 时间: t, 丢包率: LOSS_TREND_VALUES[i] })),
  xAxis: { data: "时间", axisLabel: { color: "#939393" } },
  yAxisTitle: "丢包率(%)",
  yAxis: {
    min: 0,
    max: 60,
    interval: 10,
    axisLabel: { color: "#939393" },
    nameTextStyle: { color: "#ffffff" },
  },
  smooth: true,
  area: true,
  color: ["#2070f3"],
  legend: { show: false },
};

// 平均时延趋势:y 轴 0~180 步长 30
const LATENCY_TREND_OPTION = {
  data: TREND_TIMES.map((t, i) => ({ 时间: t, 时延: LATENCY_TREND_VALUES[i] })),
  xAxis: { data: "时间", axisLabel: { color: "#939393" } },
  yAxisTitle: "时延",
  yAxis: {
    min: 0,
    max: 180,
    interval: 30,
    axisLabel: { color: "#939393" },
    nameTextStyle: { color: "#ffffff" },
  },
  smooth: true,
  area: true,
  color: ["#2070f3"],
  legend: { show: false },
};

// 交换机1接口10GE1/0/5的发光功率趋势:y 轴 -12~6 步长 3,单位 dBm;
// 6 个时间点,值在 -6 左右震荡,平滑蓝色曲线 + 蓝色半透明面积填充
const OPTICAL_TIMES = ["10:00", "10:01", "10:02", "10:03", "10:04", "10:05"];
const OPTICAL_POWER_VALUES = [-5.8, -6.0, -5.9, -6.1, -6.0, -5.9];

const OPTICAL_POWER_TREND_OPTION = {
  data: OPTICAL_TIMES.map((t, i) => ({
    时间: t,
    发光功率: OPTICAL_POWER_VALUES[i],
  })),
  xAxis: { data: "时间", axisLabel: { color: "#939393" } },
  yAxisTitle: "发光功率(dBm)",
  yAxis: {
    min: -12,
    max: 6,
    interval: 3,
    axisLabel: { color: "#939393" },
    nameTextStyle: { color: "#ffffff" },
  },
  smooth: true,
  area: true,
  color: ["#2070f3"],
  legend: { show: false },
};

// 交换机2接口10GE1/0/5的发光功率趋势:y 轴 -12~6 步长 3(刻度 -12 -9 -6 -3 0 3 6),单位 dBm;
// 6 个时间点(10:00~10:05),值在 -8~-4 左右徘徊,平滑蓝色曲线 + 蓝色半透明面积填充;
// 刻度值 #939393,y 轴标题白色
const OPTICAL_POWER2_VALUES = [-6.0, -5.5, -7.0, -4.5, -6.5, -5.0];

const OPTICAL_POWER2_TREND_OPTION = {
  data: OPTICAL_TIMES.map((t, i) => ({
    时间: t,
    发光功率: OPTICAL_POWER2_VALUES[i],
  })),
  xAxis: { data: "时间", axisLabel: { color: "#939393" } },
  yAxisTitle: "发光功率(dBm)",
  yAxis: {
    min: -12,
    max: 6,
    interval: 3,
    axisLabel: { color: "#939393" },
    nameTextStyle: { color: "#ffffff" },
  },
  smooth: true,
  area: true,
  color: ["#2070f3"],
  legend: { show: false },
};

// 汇聚交换机1接口10GE1/0/0的发光功率趋势:y 轴 -12~6 步长 3(刻度 -12 -9 -6 -3 0 3 6),单位 dBm;
// 6 个时间点(10:00~10:05),值从 6 震荡降低到 -6,平滑蓝色曲线 + 蓝色半透明面积填充;
// 刻度值 #939393,y 轴标题白色
const OPTICAL_POWER3_VALUES = [6.0, 4.5, 2.0, -1.0, -3.5, -6.0];

const OPTICAL_POWER3_TREND_OPTION = {
  data: OPTICAL_TIMES.map((t, i) => ({
    时间: t,
    发光功率: OPTICAL_POWER3_VALUES[i],
  })),
  xAxis: { data: "时间", axisLabel: { color: "#939393" } },
  yAxisTitle: "发光功率(dBm)",
  yAxis: {
    min: -12,
    max: 6,
    interval: 3,
    axisLabel: { color: "#939393" },
    nameTextStyle: { color: "#ffffff" },
  },
  smooth: true,
  area: true,
  color: ["#2070f3"],
  legend: { show: false },
};

// 汇聚交换机2接口10GE1/0/0的发光功率趋势:y 轴 -12~6 步长 3(刻度 -12 -9 -6 -3 0 3 6),单位 dBm;
// 6 个时间点(10:00~10:05),值从 6 平滑下降到 -10;在 -4.5 处画红色虚线 markLine;
// visualMap 分段着色:大于 -4.5 蓝色,小于 -4.5 红色(通过 onChartRendered 注入 raw echarts)
const OPTICAL_POWER4_VALUES = [6.0, 3.0, 0.0, -4.0, -7.0, -10.0];

const OPTICAL_POWER4_TREND_OPTION = {
  data: OPTICAL_TIMES.map((t, i) => ({
    时间: t,
    发光功率: OPTICAL_POWER4_VALUES[i],
  })),
  xAxis: { data: "时间", axisLabel: { color: "#939393" } },
  yAxisTitle: "发光功率(dBm)",
  yAxis: {
    min: -12,
    max: 6,
    interval: 3,
    axisLabel: { color: "#939393" },
    nameTextStyle: { color: "#ffffff" },
  },
  smooth: true,
  area: true,
  color: ["#2070f3"],
  legend: { show: false },
};

// 趋势面积图:固定高度,深色卡片上自适应
function TrendChart({ option }) {
  return <Chart name="LineChart" option={option} style={{ height: "13rem" }} />;
}

// 分段着色趋势面积图:渲染后通过 onChartRendered 注入 visualMap(-4.5 蓝色/红色分段)
// 与 markLine(-4.5 红色虚线);每次暗色重建后自动重新注入。
// 用 getOption()/setOption() 全量回写,避免 setOption merge 在 series[].markLine.data
// 上产生 [undefined, {yAxis}] 之类的合并残留,引发 "Cannot read properties of
// undefined (reading 'coord')" 渲染错误;dimension 省略,默认取末维(y 值)。
function OpticalThresholdChart({ option }) {
  const handleRendered = (chart) => {
    const ec = chart.getEchartsInstance();
    if (!ec) return;
    try {
      const opt = ec.getOption();
      // visualMap 分段着色:大于 -4.5 蓝色,小于等于 -4.5 红色
      // dimension 省略 → 默认取数据末维(1D 数据即 value 本身)为着色依据
      opt.visualMap = [
        {
          show: false,
          type: "piecewise",
          seriesIndex: 0,
          pieces: [
            { gt: -4.5, color: "#2070f3" },
            { lte: -4.5, color: "#E54545" },
          ],
        },
      ];
      // markLine:整对象替换(非 merge),杜绝 data 数组合并残留
      if (opt.series && opt.series[0]) {
        opt.series[0].markLine = {
          symbol: "none",
          silent: true,
          label: { show: false },
          lineStyle: {
            color: "#E54545",
            type: "dashed",
            width: 1.5,
          },
          data: [{ yAxis: -4.5 }],
        };
      }
      ec.setOption(opt);
    } catch (e) {
      // 注入失败时图表仍以基础 option 渲染,不影响页面其他图表
    }
  };
  return (
    <Chart
      name="LineChart"
      option={option}
      onChartRendered={handleRendered}
      style={{ height: "13rem" }}
    />
  );
}

// ----- 数字地图卡:自左向右连线拓扑流程图 -----
// 7 列:专线 → 防火墙 → 核心 → 汇聚 → 接入交换机 → AP → 终端(每列一个图标)
// top = 节点块中心垂直位置(%);防火墙/核心同线(50%),汇聚1/2 对称分居核心上下(40%/60%):
// 15%:交换机1/AP-1/智能办公电脑 | 27%:AP#2(交换机1 下联空档行) | 40%:汇聚1/交换机2/AP#3
// 50%:防火墙/核心交换机/Internet | 60%:汇聚2/交换机3/AP#4 | 80%:交换机4/AP#5
const FLOW_COLUMNS = [
  {
    icon: "globe",
    nodes: [
      { label: "移动专线", top: 25 },
      { label: "Internet", top: 50 },
      { label: "联通专线", top: 75 },
    ],
  },
  { icon: "shield-check", nodes: [{ label: "防火墙", top: 50 }] },
  { icon: "server", nodes: [{ label: "核心交换机", top: 50 }] },
  {
    icon: "network",
    nodes: [
      { label: "汇聚交换机1", top: 40 },
      { label: "汇聚交换机2", top: 60 },
    ],
  },
  {
    icon: "network",
    nodes: [
      { label: "交换机1", top: 15 },
      { label: "交换机2", top: 40 },
      { label: "交换机3", top: 60 },
      { label: "交换机4", top: 80 },
    ],
  },
  {
    icon: "wifi",
    nodes: [
      { label: "AP-1", top: 15 },
      { label: "AP", top: 27 },
      { label: "AP", top: 40 },
      { label: "AP", top: 60 },
      { label: "AP", top: 80 },
    ],
  },
  {
    icon: "monitor",
    // 智能办公电脑节点上方的提示卡片(风险提醒 + 用户指标表单)
    card: {
      icon: "triangle-alert",
      title: "风险提醒",
      fields: [
        { title: "用户MAC", label: "A1:B2:C3:D4:E5:F6" },
        { title: "时延", label: "101ms" },
        { title: "丢包", label: "30%" },
      ],
    },
    nodes: [{ label: "智能办公电脑", top: 15 }],
  },
];

// 连线:[列1, 节点1, 列2, 节点2, straight?, color?] — straight=true 画直线;默认阶梯折线(圆角);
// 未指定 color 时用 .cf-flowmap-line 的默认色(#36C18D)
const FLOW_LINKS = [
  [0, 0, 1, 0, false, "#E54545"], // 移动专线 → 防火墙(红色标注)
  [0, 1, 1, 0], [0, 2, 1, 0], // Internet/联通专线 → 防火墙
  [1, 0, 2, 0], // 防火墙 → 核心交换机
  [2, 0, 3, 0], [2, 0, 3, 1], // 核心交换机 → 汇聚1/2
  [3, 0, 4, 1, true], // 汇聚1 → 交换机2(直线,同行)
  [3, 1, 4, 0, false, "#E54545"], // 汇聚2 → 交换机1(红色标注)
  [3, 1, 4, 2, true], // 汇聚2 → 交换机3(直线,同行)
  [3, 1, 4, 3], // 汇聚2 → 交换机4
  [4, 0, 5, 0], // 交换机1 → AP-1(同行水平)
  [4, 0, 5, 1], // 交换机1 → 第二个AP(下联,经空档行)
  [4, 1, 5, 2], // 交换机2 → 第三个AP(同行水平)
  [4, 2, 5, 3], // 交换机3 → 第四个AP(同行水平)
  [4, 3, 5, 4], // 交换机4 → 第五个AP(同行水平)
  [5, 0, 6, 0], // AP-1 → 智能办公电脑(同行水平)
];

// ----- 查询路径信息模块的数字地图:8 列拓扑变体 -----
// 列:0 边缘计算中心 | 1 专线(Internet 居中,无连线) | 2 防火墙 | 3 核心 | 4 汇聚 | 5 交换机 | 6 AP | 7 终端
// 边缘计算中心与 Internet 同线(50%);移动专线在 Internet 上(25%),联通专线在下(75%);
// 防火墙/Internet/核心交换机同在 50% 行
// dim: 节点半透明(0.4) — Internet/联通专线/汇聚1/交换机2-4/全部AP
const PATH_FLOW_COLUMNS = [
  { icon: "server", nodes: [{ label: "边缘计算中心", top: 50 }] },
  {
    icon: "globe",
    nodes: [
      { label: "移动专线", top: 25 },
      { label: "Internet", top: 50, dim: true },
      { label: "联通专线", top: 75, dim: true },
    ],
  },
  { icon: "shield-check", nodes: [{ label: "防火墙", top: 50 }] },
  { icon: "server", nodes: [{ label: "核心交换机", top: 50 }] },
  {
    icon: "network",
    nodes: [
      { label: "汇聚交换机1", top: 40, dim: true },
      { label: "汇聚交换机2", top: 60 },
    ],
  },
  {
    icon: "network",
    nodes: [
      { label: "交换机1", top: 15 },
      { label: "交换机2", top: 40, dim: true },
      { label: "交换机3", top: 60, dim: true },
      { label: "交换机4", top: 80, dim: true },
    ],
  },
  {
    icon: "wifi",
    nodes: [
      { label: "AP-1", top: 15 },
      { label: "AP", top: 27, dim: true },
      { label: "AP", top: 40, dim: true },
      { label: "AP", top: 60, dim: true },
      { label: "AP", top: 80, dim: true },
    ],
  },
  { icon: "monitor", nodes: [{ label: "智能办公电脑", top: 15 }] },
];

// 边缘计算中心仅连移动/联通专线,Internet 不连线;移动/联通专线连防火墙
// 第 7 位 dim = 连线半透明(0.4) — 连接暗化节点的线条
const PATH_FLOW_LINKS = [
  [0, 0, 1, 0], // 边缘计算中心 → 移动专线
  [0, 0, 1, 2, false, undefined, true], // 边缘计算中心 → 联通专线(暗)
  // Internet(1,1) 无连接线
  [1, 0, 2, 0, false, "#E54545"], // 移动专线 → 防火墙(红色)
  [1, 2, 2, 0, false, undefined, true], // 联通专线 → 防火墙(暗)
  [2, 0, 3, 0], // 防火墙 → 核心交换机
  [3, 0, 4, 0, false, undefined, true], // 核心 → 汇聚1(暗)
  [3, 0, 4, 1], // 核心 → 汇聚2
  [4, 0, 5, 1, true, undefined, true], // 汇聚1 → 交换机2(直线,暗)
  [4, 1, 5, 0, false, "#E54545"], // 汇聚2 → 交换机1(红色)
  [4, 1, 5, 2, true, undefined, true], // 汇聚2 → 交换机3(直线,暗)
  [4, 1, 5, 3, false, undefined, true], // 汇聚2 → 交换机4(暗)
  [5, 0, 6, 0], // 交换机1 → AP-1
  [5, 0, 6, 1, false, undefined, true], // 交换机1 → 第二个AP(暗)
  [5, 1, 6, 2, false, undefined, true], // 交换机2 → 第三个AP(暗)
  [5, 2, 6, 3, false, undefined, true], // 交换机3 → 第四个AP(暗)
  [5, 3, 6, 4, false, undefined, true], // 交换机4 → 第五个AP(暗)
  [6, 0, 7, 0, false, "#E54545"], // AP-1 → 智能办公电脑(红色)
];

// 流光节点序列(自智能办公电脑逆向至边缘计算中心,沿焦点链路):
// 智能办公电脑 → AP-1 → 交换机1 → 汇聚交换机2 → 核心交换机 → 防火墙 → 移动专线 → 边缘计算中心
const PATH_FLOW_NODES = [
  [7, 0], // 智能办公电脑
  [6, 0], // AP-1
  [5, 0], // 交换机1
  [4, 1], // 汇聚交换机2
  [3, 0], // 核心交换机
  [2, 0], // 防火墙
  [1, 0], // 移动专线
  [0, 0], // 边缘计算中心
];

// 勾选徽章(纯叠加,不改连线):第 5 位 anchor —
//   "src-right" = 源节点图标右侧一点,连线上方
//   "dst-left"  = 目标节点图标左侧一点,连线上方
//   "mid"       = 两节点中间,连线上方
const PATH_FLOW_BADGES = [
  [0, 0, 1, 0, "src-right"], // 边缘计算中心 → 移动专线(源右侧,线上方)
  [1, 0, 2, 0, "dst-left"], // 移动专线 → 防火墙(防火墙左侧,线上方)
  [2, 0, 3, 0, "mid"], // 防火墙 → 核心交换机(两节点中间,线上方)
  [3, 0, 4, 1, "src-right"], // 核心交换机 → 汇聚交换机2(核心右侧,线上方)
  [4, 1, 5, 0, "dst-left"], // 汇聚交换机2 → 交换机1(交换机1左侧,线上方)
  [5, 0, 6, 0, "dst-left"], // 交换机1 → AP-1(AP-1左侧,线上方)
  [6, 0, 7, 0, "mid"], // AP-1 → 智能办公电脑(两节点中间,线上方)
];

// 丢包/时延信息卡内容(color 省略时为默认绿 #36C18D)
const RATE_ROWS = (color) => [
  { label: "丢包率", value: "20%", color },
  { label: "时延", value: "30 ms", color },
];

// 丢包/时延信息卡(应用质量定界模块):side —
//   "left"/"right" = 锚点节点图标左/右侧;"mid" = 两节点中间
// below = true 时卡片在连线下方(倒三角朝上);dx = 水平偏移加量(避让其他叠加元素)
const PATH_FLOW_INFO_CARDS = [
  { a: [2, 0], b: null, side: "left", rows: RATE_ROWS("#E7434A") }, // 防火墙左侧中间(红色值)
  { a: [2, 0], b: [3, 0], side: "mid", below: true, rows: RATE_ROWS() }, // 防火墙右侧(线下方,三角朝上)
  { a: [3, 0], b: null, side: "right", rows: RATE_ROWS() }, // 核心交换机右侧一点
  { a: [5, 0], b: null, side: "left", rows: RATE_ROWS() }, // 交换机1左侧一点
  { a: [5, 0], b: [6, 0], side: "mid", below: true, rows: RATE_ROWS() }, // 交换机1右侧(线下方,三角朝上)
  { a: [6, 0], b: [7, 0], side: "mid", rows: RATE_ROWS("#E7434A") }, // AP-1右侧(红色值)
];

// 纯拓扑变体(无任何叠加卡):无线异常流量分析等模块使用
const PATH_FLOW_PLAIN = {
  columns: PATH_FLOW_COLUMNS,
  links: PATH_FLOW_LINKS,
};

// 无线异常流量分析变体:AP-1 额外下联「王博的电脑」
// (第 8 列在智能办公电脑下方 41% 行新增节点,连线红色 #E7434A,节点上方带水滴提示卡);
// 汇聚交换机2 → 交换机1 连线弯折点向源端偏移(-36px),进入交换机1的水平段更长
const WLAN_FLOW_COLUMNS = PATH_FLOW_COLUMNS.map((col, ci) =>
  ci === 7
    ? {
        ...col,
        nodes: [
          ...col.nodes,
          {
            label: "王博的电脑",
            top: 41,
            tip: { icon: "droplet", iconColor: "#E7434A", text: "上行流量 100m/s" },
          },
        ],
      }
    : col
);
const WLAN_FLOW_LINKS = PATH_FLOW_LINKS.map((l) =>
  l[0] === 4 && l[1] === 1 && l[2] === 5 && l[3] === 0
    ? [4, 1, 5, 0, false, "#E54545", false, -36]
    : l
).concat([[6, 0, 7, 1, false, "#E7434A"]]);
const PATH_FLOW_WLAN = {
  columns: WLAN_FLOW_COLUMNS,
  links: WLAN_FLOW_LINKS,
};

// 基础变体(带丢包/时延信息卡,无勾选徽章):应用质量定界模块使用
const PATH_FLOW_BASE = {
  columns: PATH_FLOW_COLUMNS,
  links: PATH_FLOW_LINKS,
  infos: PATH_FLOW_INFO_CARDS,
};

// 带勾选徽章的变体:查询路径信息等模块使用
const PATH_FLOW = {
  columns: PATH_FLOW_COLUMNS,
  links: PATH_FLOW_LINKS,
  badges: PATH_FLOW_BADGES,
  flowNodes: PATH_FLOW_NODES,
};

// 广域优化方案下发变体工厂:8 列拓扑 + 防火墙上方策略 tip(无徽章/信息卡)
const WAN_OPT_TIP_COLUMNS = (tip) =>
  PATH_FLOW_COLUMNS.map((col, ci) =>
    ci === 2
      ? { ...col, nodes: col.nodes.map((n, ni) => (ni === 0 ? { ...n, tip } : n)) }
      : col
  );
// 第一个数字地图:广域选路策略与大流量抑制策略(蓝色 route 图标)
const WAN_OPT_FLOW_A = {
  columns: WAN_OPT_TIP_COLUMNS({
    icon: "route",
    iconColor: "#2070F3",
    text: "广域选路策略与大流量抑制策略",
  }),
  links: PATH_FLOW_LINKS,
};
// 第二个数字地图:策略已下发(绿色 circle-check-big 图标)
const WAN_OPT_FLOW_B = {
  columns: WAN_OPT_TIP_COLUMNS({
    icon: "circle-check-big",
    iconColor: "#36C18D",
    text: "策略已下发",
  }),
  links: PATH_FLOW_LINKS,
};

// 有线优化方案下发变体:8 列拓扑(无徽章)
// 第一个数字地图:交换机1 上方 tip(蓝色 arrow-left-right,切换备用链路)
const WIRE_OPT_FLOW_A = {
  columns: PATH_FLOW_COLUMNS.map((col, ci) =>
    ci === 5
      ? {
          ...col,
          nodes: col.nodes.map((n, ni) =>
            ni === 0
              ? {
                  ...n,
                  tip: {
                    icon: "arrow-left-right",
                    iconColor: "#2070F3",
                    text: "切换备用链路",
                  },
                }
              : n
          ),
        }
      : col
  ),
  links: PATH_FLOW_LINKS,
  flowNodes: PATH_FLOW_NODES,
};
// 第二个数字地图:汇聚交换机2 → 交换机1 连线中间 tip(绿色 check,业务正常,略上移)
const WIRE_OPT_FLOW_B = {
  columns: PATH_FLOW_COLUMNS,
  links: PATH_FLOW_LINKS,
  tips: [
    {
      link: [4, 1, 5, 0],
      icon: "check",
      iconColor: "#36C18D",
      text: "业务正常",
      dy: -20,
    },
  ],
  flowNodes: PATH_FLOW_NODES,
};

// 收光/发光功率信息卡内容(值白色)
const POWER_ROWS = [
  { label: "收光功率", value: "-7.93 dBm", color: "#FFFFFF" },
  { label: "发光功率", value: "-5.90 dBm", color: "#FFFFFF" },
];

// 有线类问题排障变体:收光/发光功率信息卡 + AP-1 上方空口利用率 tip + 线中光线损伤 tip
// (无勾选徽章;汇聚2 右侧卡右移 40px,倒三角居中;交换机1 左侧卡较标准位略左移)
const WIRED_INFO_CARDS = [
  { a: [5, 0], b: null, side: "left", dx: -20, rows: POWER_ROWS }, // 交换机1左侧(略左)
  { a: [4, 1], b: null, side: "right", dx: 40, rows: POWER_ROWS }, // 汇聚交换机2右侧(三角居中)
];

// AP-1 节点上方 tip(白色 wifi 图标,略右移)
const WIRED_FLOW_COLUMNS = PATH_FLOW_COLUMNS.map((col, ci) =>
  ci === 6
    ? {
        ...col,
        nodes: col.nodes.map((n, ni) =>
          ni === 0
            ? {
                ...n,
                tip: {
                  icon: "wifi",
                  iconColor: "#FFFFFF",
                  text: "空口利用率 95%",
                  dx: 40,
                },
              }
            : n
        ),
      }
    : col
);

// 连线中点 tip:汇聚交换机2 → 交换机1 连线中间(红色 zap 图标,略上移)
const WIRED_LINE_TIPS = [
  { link: [4, 1, 5, 0], icon: "zap", iconColor: "#E7434A", text: "光线损伤", dy: -20 },
];
const PATH_FLOW_WIRED = {
  columns: WIRED_FLOW_COLUMNS,
  links: PATH_FLOW_LINKS,
  infos: WIRED_INFO_CARDS,
  tips: WIRED_LINE_TIPS,
  flowNodes: PATH_FLOW_NODES,
};

// ----- AP 故障查询:AP 卡片网格(内容驱动宽度,显式行布局) -----
// 行结构:第一行(AP-1~6) → 4rem → 中间卡(AP-14,第五列) → 4rem → 第二行(AP-7~12)
const AP_CARD_NAMES = [
  "AP-1", "AP-2", "AP-3", "AP-4", "AP-5", "AP-6",
  "AP-7", "AP-8", "AP-9", "AP-10", "AP-11", "AP-12",
];

// 射线附近的信号圆点:随机极坐标散布(不在射线上;较远、较疏散;
// 模块级一次性生成,避免重渲染跳动)
const RADIATE_DOTS = Array.from({ length: 40 }, () => {
  const ang = Math.random() * Math.PI * 2;
  const r = 45 + Math.random() * 55; // 圆缘外 ~2.8-6rem,疏散分布
  return {
    x: +(Math.cos(ang) * r).toFixed(2),
    y: +(Math.sin(ang) * r).toFixed(2),
  };
});

// AP 卡片:上部利用率 chip + 下部绿色信号圆与 AP 名称
// topAt = 显示 chip 的卡片名列表;未列出者 chip 不可见但保留占位
// (visibility: hidden — 布局高度一致,cf-apcard-bottom 全部对齐)
// topCfg = chip 内容覆写 { icon, color, text }(默认 wifi/白/空口利用率 20%)
// overlay = chip 绝对定位于 bottom 节点上方(卡片流式高度仅含 bottom)
// extras = 额外卡片 [{ name, gridRow, gridColumn, radiate, cfg, tone }](模块特定扩展位)
// circleColor = 信号圆背景色覆写(整网格,默认 CSS 绿色 #36C18D)
function ApCardGrid({
  topAt,
  topCfg,
  overlay = false,
  extras = [],
  circleColor,
}) {
  const cfg = topCfg || {
    icon: "wifi",
    color: "#FFFFFF",
    text: "空口利用率 20%",
  };
  const renderCard = (name, style, radiate = false, cardCfg, tone) => {
    const c = cardCfg || cfg;
    const showTop = !topAt || topAt.includes(name) || !!cardCfg;
    // 发射射线色调:默认红色;tone = { circle, dotOuter, dotInner } 覆写
    const dotOuter = (tone && tone.dotOuter) || "rgba(231, 67, 74, 0.2)";
    const dotInner = (tone && tone.dotInner) || "rgb(231, 67, 74)";
    // 发射射线:32 条 1px 线条,自圆缘(r0=20)无间距向外渐隐(超出 viewBox 部分由 overflow 可见)
    const radiateSvg = radiate ? (
      <svg
        className="cf-apcard-radiate"
        viewBox="-100 -100 200 200"
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id="cf-apcard-radiate-grad"
            gradientUnits="userSpaceOnUse"
            cx="0"
            cy="0"
            r="160"
          >
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.5)" />
            <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
          </radialGradient>
        </defs>
        <g
          stroke="url(#cf-apcard-radiate-grad)"
          strokeWidth="1"
          strokeLinecap="butt"
        >
          {Array.from({ length: 32 }, (_, k) => {
            const ang = (k * Math.PI * 2) / 32;
            return (
              <line
                key={k}
                x1={(Math.cos(ang) * 20).toFixed(2)}
                y1={(Math.sin(ang) * 20).toFixed(2)}
                x2={(Math.cos(ang) * 160).toFixed(2)}
                y2={(Math.sin(ang) * 160).toFixed(2)}
              />
            );
          })}
        </g>
        {/* 信号圆点(随机散布于卡片底部附近):外圆 1.25rem(rgba 231,67,74,0.2) + 内圆 0.75rem(rgb 231,67,74) */}
        <g>
          {RADIATE_DOTS.map((d, i) => (
            <g key={`dot-${i}`}>
              <circle cx={d.x} cy={d.y} r="10" fill={dotOuter} />
              <circle cx={d.x} cy={d.y} r="6" fill={dotInner} />
            </g>
          ))}
        </g>
      </svg>
    ) : null;
    return (
      <div
        className={`cf-apcard ${radiate ? "cf-apcard--radiate" : ""}`}
        key={name}
        style={style}
      >
        {showTop || !overlay ? (
          <div
            className={`cf-apcard-top ${
              c.loading ? "cf-apcard-top--loading" : ""
            }`}
            style={!showTop ? { visibility: "hidden" } : undefined}
          >
            {c.loading ? (
              <Icon name="loader-circle" size="1.25rem" color="#FFFFFF" />
            ) : (
              <>
                <Icon name={c.icon} size="0.875rem" color={c.color} />
                <span className="cf-apcard-top-text">{c.text}</span>
                {c.mid ? (
                  <>
                    <Icon
                      name={c.mid.icon}
                      size="0.875rem"
                      color={c.color}
                    />
                    <span className="cf-apcard-top-text">{c.text2}</span>
                  </>
                ) : null}
              </>
            )}
          </div>
        ) : null}
        <div className="cf-apcard-bottom">
          <span
            className="cf-apcard-circle"
            style={
              (tone && tone.circle) || circleColor
                ? { background: (tone && tone.circle) || circleColor }
                : undefined
            }
          >
            {radiateSvg}
            <Icon name="signal" size="1.25rem" color="#FFFFFF" />
          </span>
          <span className="cf-apcard-name">{name}</span>
        </div>
        {radiate ? (
          <>
            {/* 左上角:图片头像 + 名称(tone.avTl 覆写);tone.form 时上方悬浮表单卡 */}
            <div className="cf-apcard-avatar cf-apcard-avatar--tl">
              {tone && tone.form ? (
                <div className="cf-apcard-form">
                  <div className="cf-apcard-form-row">
                    <span className="cf-apcard-form-label">用户MAC</span>
                    <span className="cf-apcard-form-value">
                      A1:B2:C3:D4:E5:F6
                    </span>
                  </div>
                  <div className="cf-apcard-form-row">
                    <span className="cf-apcard-form-label">时延</span>
                    <span className="cf-apcard-form-value">10ms</span>
                  </div>
                  <div className="cf-apcard-form-row">
                    <span className="cf-apcard-form-label">丢包</span>
                    <span className="cf-apcard-form-value">0.1%</span>
                  </div>
                </div>
              ) : null}
              <img
                className="cf-apcard-avatar-img"
                src="./assets/uploads/user.png"
                alt=""
              />
              <span className="cf-apcard-avatar-name">
                {(tone && tone.avTl) || "智能VR终端"}
              </span>
            </div>
            {/* 右下:图片头像 + 名称(tone.avBr 覆写) */}
            <div className="cf-apcard-avatar">
              <img
                className="cf-apcard-avatar-img"
                src="./assets/uploads/user.png"
                alt=""
              />
              <span className="cf-apcard-avatar-name">
                {(tone && tone.avBr) || "王博的电脑"}
              </span>
            </div>
          </>
        ) : null}
      </div>
    );
  };
  return (
    <div
      className={`cf-apcards ${overlay ? "cf-apcards--overlay" : ""}`}
    >
      {/* 第一行:AP-1 ~ AP-6 */}
      {AP_CARD_NAMES.slice(0, 6).map((n, i) =>
        renderCard(n, { gridRow: 1, gridColumn: i + 1 })
      )}
      {/* 中间卡:第一行与第二行之间,第五列,上下间距 4rem(由 row-gap 提供) */}
      {renderCard("AP-14", { gridRow: 2, gridColumn: 5 })}
      {/* 第二行:AP-7 ~ AP-12 */}
      {AP_CARD_NAMES.slice(6, 12).map((n, i) =>
        renderCard(n, { gridRow: 3, gridColumn: i + 1 })
      )}
      {/* 额外卡片:模块特定扩展位(显式行列;radiate = 四周发散射线;
         cfg = 独立 chip 配置;tone = 射线色调覆写 { circle, dotOuter, dotInner }) */}
      {extras.map((ex) =>
        renderCard(
          ex.name,
          { gridRow: ex.gridRow, gridColumn: ex.gridColumn },
          !!ex.radiate,
          ex.cfg,
          ex.tone
        )
      )}
    </div>
  );
}

// 阶梯折线路径(圆角弯折):水平出 → 垂直转 → 水平入;同高时退化为直线
// 圆角仅在拐弯处;线与线相交(垂直穿过)处为直角穿越,无拐弯
// bend = 弯折竖线自中点的横向偏移(负值向源端偏移,进入目标端的水平段更长)
function stepPath(x1, y1, x2, y2, bend = 0) {
  const dy = Math.abs(y2 - y1);
  if (dy < 1) return `M ${x1} ${y1} L ${x2} ${y2}`;
  let midX = (x1 + x2) / 2 + bend;
  midX = Math.min(Math.max(midX, x1 + 8), x2 - 8); // 防窄容器越界
  const r = Math.min(8, Math.abs(x2 - midX) / 2, dy / 2); // 圆角半径,短边自动收缩
  const sy = y2 > y1 ? 1 : -1;
  return [
    `M ${x1} ${y1}`,
    `L ${midX - r} ${y1}`,
    `Q ${midX} ${y1} ${midX} ${y1 + sy * r}`,
    `L ${midX} ${y2 - sy * r}`,
    `Q ${midX} ${y2} ${midX + r} ${y2}`,
    `L ${x2} ${y2}`,
  ].join(" ");
}

// 拓扑图:HTML 节点(图标 + 文本,无边框) + SVG 连线层(图标中心互连,随容器尺寸重测)
function FlowMap({ data }) {
  // data = { columns, links };未传时用默认全量拓扑
  const columns = (data && data.columns) || FLOW_COLUMNS;
  const linkDefs = (data && data.links) || FLOW_LINKS;
  const wrapRef = useRef(null);
  const iconRefs = useRef({});
  const [links, setLinks] = useState([]);
  const [badges, setBadges] = useState([]);
  const [infos, setInfos] = useState([]);
  const [tips, setTips] = useState([]);
  const [flowD, setFlowD] = useState("");
  const [flowLen, setFlowLen] = useState(0);

  const measure = () => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const base = wrap.getBoundingClientRect();
    const center = (key) => {
      const el = iconRefs.current[key];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - base.left,
        y: r.top + r.height / 2 - base.top,
      };
    };
    const lines = [];
    linkDefs.forEach(([c1, n1, c2, n2, straight, color, dim, bend]) => {
      const a = center(`i-${c1}-${n1}`);
      const b = center(`i-${c2}-${n2}`);
      if (a && b)
        lines.push({ a, b, straight: !!straight, color, dim: !!dim, bend: bend || 0 });
    });
    // 覆写色连线(如 #E54545)排到末尾:SVG 按文档序绘制,后画者在上层 → 叠于默认色线之上
    lines.sort((a, b) => Number(!!a.color) - Number(!!b.color));
    setLinks(lines);
    // 勾选徽章(纯叠加,不影响连线):anchor 指定节点侧(源右/目标左),
    // 均上浮 24px — 卡片底部略高于连接线(线上方一点)
    setBadges(
      (data && data.badges ? data.badges : [])
        .map(([c1, n1, c2, n2, anchor]) => {
          const a = center(`i-${c1}-${n1}`);
          const b = center(`i-${c2}-${n2}`);
          if (!a || !b) return null;
          if (anchor === "src-right") return { x: a.x + 32, y: a.y - 24 };
          if (anchor === "dst-left") return { x: b.x - 32, y: b.y - 24 };
          if (anchor === "mid") return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 24 };
          return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        })
        .filter(Boolean)
    );
    // 信息卡:side 指定锚点(节点左/右侧或两节点中间),dx 为水平偏移加量;
    // 默认卡底距连接线 12px(线上方),below=true 时卡顶距线 12px(线下方,三角朝上)
    setInfos(
      (data && data.infos ? data.infos : [])
        .map((it) => {
          const a = center(`i-${it.a[0]}-${it.a[1]}`);
          const b = it.b ? center(`i-${it.b[0]}-${it.b[1]}`) : null;
          if (!a || (it.b && !b)) return null;
          const below = !!it.below;
          const dx = it.dx || 0;
          let x;
          if (it.side === "left") x = a.x - 32 + dx;
          else if (it.side === "right") x = a.x + 32 + dx;
          else x = (a.x + b.x) / 2 + dx;
          return {
            x,
            y: below ? a.y + 12 : a.y - 12,
            below,
            arrow: it.arrow,
            rows: it.rows || [],
          };
        })
        .filter((p) => p && p.rows.length)
    );
    // 连线中点 tip(图标 + 文本):锚定指定连线的图标中点
    setTips(
      (data && data.tips ? data.tips : [])
        .map((t) => {
          const a = center(`i-${t.link[0]}-${t.link[1]}`);
          const b = center(`i-${t.link[2]}-${t.link[3]}`);
          if (!a || !b) return null;
          return {
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2 + (t.dy || 0), // dy = 纵向偏移(负值上移)
            icon: t.icon,
            iconColor: t.iconColor,
            text: t.text,
          };
        })
        .filter(Boolean)
    );
    // 流光路径:按节点序列拼接正交折线(经列间距中点转折),供光束沿路流动
    const flowNodes = data && data.flowNodes;
    if (flowNodes && flowNodes.length > 1) {
      const pts = flowNodes
        .map((n) => center(`i-${n[0]}-${n[1]}`))
        .filter(Boolean);
      if (pts.length === flowNodes.length) {
        const raw = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const P = pts[i];
          const Q = pts[i + 1];
          const midX = (P.x + Q.x) / 2;
          raw.push([P.x, P.y], [midX, P.y], [midX, Q.y], [Q.x, Q.y]);
        }
        const path = [];
        for (const p of raw) {
          const last = path[path.length - 1];
          if (!last || last[0] !== p[0] || last[1] !== p[1]) path.push(p);
        }
        // 带圆角的路径(转角处 Q 曲线,与流程图连线风格一致)
        const R = 8;
        let d = `M ${path[0][0].toFixed(2)} ${path[0][1].toFixed(2)}`;
        for (let pi = 1; pi < path.length - 1; pi++) {
          const prev = path[pi - 1];
          const curr = path[pi];
          const next = path[pi + 1];
          const d1 = [curr[0] - prev[0], curr[1] - prev[1]];
          const d2 = [next[0] - curr[0], next[1] - curr[1]];
          const len1 = Math.hypot(d1[0], d1[1]);
          const len2 = Math.hypot(d2[0], d2[1]);
          const cross = d1[0] * d2[1] - d1[1] * d2[0];
          if (Math.abs(cross) < 0.01 || len1 === 0 || len2 === 0) {
            d += ` L ${curr[0].toFixed(2)} ${curr[1].toFixed(2)}`;
            continue;
          }
          const r = Math.min(R, len1 / 2, len2 / 2);
          const before = [
            curr[0] - (d1[0] / len1) * r,
            curr[1] - (d1[1] / len1) * r,
          ];
          const after = [
            curr[0] + (d2[0] / len2) * r,
            curr[1] + (d2[1] / len2) * r,
          ];
          d += ` L ${before[0].toFixed(2)} ${before[1].toFixed(2)}`;
          d += ` Q ${curr[0].toFixed(2)} ${curr[1].toFixed(2)} ${after[0].toFixed(2)} ${after[1].toFixed(2)}`;
        }
        const lastPt = path[path.length - 1];
        d += ` L ${lastPt[0].toFixed(2)} ${lastPt[1].toFixed(2)}`;
        // 手动计算路径总长(逐段求和,不依赖 DOM API)
        let len = 0;
        for (let i = 0; i < path.length - 1; i++) {
          len += Math.hypot(
            path[i + 1][0] - path[i][0],
            path[i + 1][1] - path[i][1]
          );
        }
        setFlowD(d);
        setFlowLen(len);
      }
    } else {
      setFlowD("");
      setFlowLen(0);
    }
  };

  useLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measure);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="cf-flowmap">
      {/* 连线层:直线 / 阶梯折线(默认 #36C18D;color/dim 用内联样式覆写) */}
      <svg className="cf-flowmap-svg">
        {links.map((l, i) => (
          <path
            key={i}
            d={
              l.straight
                ? `M ${l.a.x} ${l.a.y} L ${l.b.x} ${l.b.y}`
                : stepPath(l.a.x, l.a.y, l.b.x, l.b.y, l.bend)
            }
            className="cf-flowmap-line"
            style={
              l.color || l.dim
                ? {
                    ...(l.color ? { stroke: l.color } : null),
                    ...(l.dim ? { opacity: 0.4 } : null),
                  }
                : undefined
            }
          />
        ))}
      </svg>
      {/* 流光(3 层光束,4 根等间距):置于连线层之上,只新增效果不改流程图 */}
      {flowD && flowLen > 0 ? (
        <svg className="cf-flowmap-svg">
          {[
            { l: 150, cls: "cf-streak-glow" },
            { l: 90, cls: "cf-streak-mid" },
            { l: 36, cls: "cf-streak-core" },
          ].map((layer) => {
            const spacing = flowLen / 4;
            return (
              <path
                key={layer.cls}
                d={flowD}
                className={layer.cls}
                strokeDasharray={`${layer.l} ${(spacing - layer.l).toFixed(1)}`}
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from={String(layer.l)}
                  to={String((layer.l - spacing).toFixed(1))}
                  dur="1.2s"
                  repeatCount="indefinite"
                />
              </path>
            );
          })}
        </svg>
      ) : null}
      {/* 勾选徽章叠加层:指定连接中点(不改原流程图) */}
      {badges.length ? (
        <div className="cf-flowmap-badges">
          {badges.map((b, i) => (
            <div
              key={`bg-${i}`}
              className="cf-flowmap-badge"
              style={{ left: `${b.x}px`, top: `${b.y}px` }}
            >
              <span className="cf-flowmap-badge-circle">
                <Icon name="check" size="0.5rem" color="#FFFFFF" />
              </span>
            </div>
          ))}
        </div>
      ) : null}
      {/* 连线中点 tip 叠加层:图标 + 文本,居中于连线中点 */}
      {tips.length ? (
        <div className="cf-flowmap-tips">
          {tips.map((t, i) => (
            <div
              key={`tp-${i}`}
              className="cf-flowmap-tip cf-flowmap-tip--anchor"
              style={{ left: `${t.x}px`, top: `${t.y}px` }}
            >
              <Icon name={t.icon} size="0.875rem" color={t.iconColor} />
              <span className="cf-flowmap-tip-text">{t.text}</span>
            </div>
          ))}
        </div>
      ) : null}
      {/* 节点层:列数由数据决定,节点按 top% 绝对定位,图标在上、文本在下,无边框 */}
      <div className="cf-flowmap-cols">
        {columns.map((col, ci) => (
          <div className="cf-flowmap-col" key={ci}>
            {col.card ? (
              <div className="cf-flowmap-card">
                <div className="cf-flowmap-card-head">
                  <Icon name={col.card.icon} size="0.875rem" color="#FFFFFF" />
                  <span className="cf-flowmap-card-title">
                    {col.card.title}
                  </span>
                </div>
                {col.card.fields ? (
                  <div className="cf-flowmap-card-body">
                    {col.card.fields.map((f) => (
                      <div className="cf-flowmap-card-field" key={f.title}>
                        <span className="cf-flowmap-card-field-title">
                          {f.title}
                        </span>
                        <span className="cf-flowmap-card-field-label">
                          {f.label}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            {col.nodes.map((n, ni) => (
              <div
                className={`cf-flowmap-node ${
                  n.dim ? "cf-flowmap-node--dim" : ""
                }`}
                key={ni}
                style={{ top: `${n.top}%` }}
              >
                {n.tip ? (
                  <div
                    className="cf-flowmap-tip"
                    style={n.tip.dx ? { marginLeft: `${n.tip.dx}px` } : undefined}
                  >
                    <Icon name={n.tip.icon} size="0.875rem" color={n.tip.iconColor} />
                    <span className="cf-flowmap-tip-text">{n.tip.text}</span>
                  </div>
                ) : null}
                <span
                  ref={(el) => {
                    iconRefs.current[`i-${ci}-${ni}`] = el;
                  }}
                  className="cf-flowmap-node-icon"
                >
                  <Icon name={col.icon} size="1.25rem" color="#5CA2E9" />
                </span>
                <span className="cf-flowmap-node-text">{n.label}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      {/* 信息卡叠加层:线上方(三角朝下)/线下方(三角朝上) */}
      {infos.length ? (
        <div className="cf-flowmap-infos">
          {infos.map((p, i) => (
            <div
              key={`if-${i}`}
              className={`cf-flowmap-info ${
                p.below ? "cf-flowmap-info--below" : ""
              } ${p.arrow === "right" ? "cf-flowmap-info--arrow-right" : ""}`}
              style={{ left: `${p.x}px`, top: `${p.y}px` }}
            >
              {p.rows.map((r, j) => (
                <div className="cf-flowmap-info-row" key={`r-${j}`}>
                  <span className="cf-flowmap-info-label">{r.label}</span>
                  <span
                    className="cf-flowmap-info-val"
                    style={r.color ? { color: r.color } : undefined}
                  >
                    {r.value}
                  </span>
                </div>
              ))}
              <span className="cf-flowmap-info-arrow" />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// 用户详情字段(3 行 2 列表单)
const USER_FIELDS = [
  { label: "用户MAC", value: "A1:B2:C3:D4:E5:F6" },
  { label: "用户ID", value: "172.16.50.12" },
  { label: "接入设备名", value: "AP-1" },
  { label: "接入设备IP", value: "92.168.10.55" },
  { label: "接入设备MAC", value: "11-22-33-444-55-66" },
];

// 查询路径信息:五段路径连线数据(标签在连线上方,端点 = 图标 + 文本)
const PATH_STEPS = [
  {
    label: "终端到AP-1-路径1",
    from: { icon: "monitor", text: "终端" },
    to: { icon: "wifi", text: "AP-1" },
  },
  {
    label: "AP到POE交换机-路径2",
    from: { icon: "wifi", text: "AP-1" },
    to: { icon: "plug", text: "POE交换机" },
  },
  {
    label: "POE交换机到汇聚交换机-路径3",
    from: { icon: "plug", text: "POE交换机" },
    to: { icon: "network", text: "汇聚交换机" },
  },
  {
    label: "汇聚交换机到核心交换机-路径4",
    from: { icon: "network", text: "汇聚交换机" },
    to: { icon: "server", text: "核心交换机" },
  },
  {
    label: "核心交换机到AR-路径5",
    from: { icon: "server", text: "核心交换机" },
    to: { icon: "router", text: "AR" },
  },
];

// 路径信息:五段路径 — 端点(上方图标 + 下方文本),连线连接两图标(垂直居中于图标),
// 标签悬于连线中段正上方居中,纵向排列
function PathSteps() {
  const renderEndpoint = (end) => (
    <div className="cf-path-endpoint-wrap">
      <span className="cf-path-endpoint-icon">
        <Icon name={end.icon} size="1.5rem" color="#5CA2E9" />
      </span>
      <span className="cf-path-endpoint">{end.text}</span>
    </div>
  );
  return (
    <div className="cf-path-steps">
      {PATH_STEPS.map((s, i) => (
        <div className="cf-path-step" key={i}>
          <div className="cf-path-step-line">
            {renderEndpoint(s.from)}
            <span className="cf-path-connector">
              <span className="cf-path-step-label">{s.label}</span>
            </span>
            {renderEndpoint(s.to)}
          </div>
        </div>
      ))}
    </div>
  );
}

// 用户接入情况统计表头(除第一个外,其余前面有竖线分隔)
const ACCESS_COLUMNS = [
  { key: "mac", label: "Mac地址" },
  { key: "ip", label: "IP地址" },
  { key: "user", label: "用户名称" },
  { key: "time", label: "接入时间" },
  { key: "duration", label: "接入时长" },
  { key: "score", label: "用户体验评分" },
];

// 用户接入情况统计数据(4 条)
const ACCESS_ROWS = [
  {
    mac: "90:0a:f9:ba:6d:67",
    ip: "192.168.1.1",
    user: "b00915236",
    time: "2026-04-12 11:12:40",
    duration: "55分",
    score: "65分",
  },
  {
    mac: "a4:b1:97:c3:e2:01",
    ip: "192.168.1.24",
    user: "b00915388",
    time: "2026-04-12 10:45:12",
    duration: "82分",
    score: "78分",
  },
  {
    mac: "dc:a6:32:8f:14:9b",
    ip: "192.168.1.57",
    user: "b00916042",
    time: "2026-04-12 09:30:05",
    duration: "173分",
    score: "92分",
  },
  {
    mac: "3c:52:82:a1:d6:0e",
    ip: "192.168.1.89",
    user: "b00916715",
    time: "2026-04-12 08:15:33",
    duration: "238分",
    score: "48分",
  },
];

// 用户接入情况统计面板:左侧图标 + 标题,右侧分享图标,下方表格 + 分页
function AccessStatsPanel() {
  const [page, setPage] = useState(1);
  return (
    <div className="cf-panel cf-access-panel">
      <div className="cf-access-head">
        <Icon name="users" size="0.875rem" className="cf-access-icon" />
        <span className="cf-access-title">用户接入情况统计</span>
        <button type="button" className="cf-access-share" title="分享">
          <Icon name="share-2" size="0.75rem" />
        </button>
      </div>
      <div className="cf-access-table">
        <div className="cf-access-thead">
          {ACCESS_COLUMNS.map((col, i) => (
            <span
              key={col.key}
              className={i === 0 ? "cf-access-th" : "cf-access-th is-divider"}
            >
              {col.label}
            </span>
          ))}
        </div>
        {ACCESS_ROWS.map((row, ri) => (
          <div key={ri} className="cf-access-row">
            {ACCESS_COLUMNS.map((col, i) => (
              <span
                key={col.key}
                className={
                  i === 0 ? "cf-access-td" : "cf-access-td is-divider"
                }
              >
                {row[col.key]}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="cf-access-footer">
        <Pagination
          size="small"
          current={page}
          total={ACCESS_ROWS.length}
          pageSize={4}
          onChange={(p) => setPage(p)}
          showTotal={(total) => `总记录数：${total}`}
        />
      </div>
    </div>
  );
}

export default function ChangeFlow(props) {
  // 右侧模块渐进显现数(与左侧会话打印的执行步骤一一对应)
  const { cfReveal } = useApp();
  const reveal = cfReveal == null ? 13 : cfReveal;

  // 视图缩放
  const ZOOM_MIN = 0.5;
  const ZOOM_MAX = 1.5;
  const ZOOM_STEP = 0.1;
  const [zoom, setZoom] = useState(1);
  const zoomIn = () =>
    setZoom((z) => Math.min(ZOOM_MAX, Math.round((z + ZOOM_STEP) * 10) / 10));
  const zoomOut = () =>
    setZoom((z) => Math.max(ZOOM_MIN, Math.round((z - ZOOM_STEP) * 10) / 10));

  // 模块显现时,画布平滑滚动到底部(与左侧会话打印节奏一致,慢慢向下滑)
  const flowRef = useRef(null);
  useEffect(() => {
    const el = flowRef.current;
    if (el && reveal > 0) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [reveal]);

  return (
    <div className={`cf ${props.theme === "light" ? "cf--light" : ""}`}>
      <header className="cf-topbar cf-anim" style={{ animationDelay: "0.1s" }}>
        <button type="button" className="gen-canvas-btn">
          <Icon name="layout-dashboard" size="1rem" />
          <span>全景画布</span>
        </button>
        <button
          type="button"
          className="gen-expand-btn"
          title="放大/缩小"
          aria-label="放大/缩小"
        >
          <Icon name="maximize-2" size="1rem" />
        </button>
      </header>

      <main
        className="cf-flow"
        ref={flowRef}
        style={{ transform: `scale(${zoom})` }}
      >
        {/* ===== 模块一:用户详情 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 1 ? undefined : "none" }}>
          <ModuleHead tool="查询用户基本信息" />
          <div className="cf-module-body">
            <Panel title="用户详情" icon="user" half boxed noLink>
              {/* 头部:圆圈头像 + 右侧名称与接入时间 */}
              <div className="cf-user-header">
                <span className="cf-user-avatar">
                  <Icon name="user" size="1.5rem" color="#FFFFFF" />
                </span>
                <div className="cf-user-info">
                  <div className="cf-user-name">智能VR终端</div>
                  <div className="cf-user-time">
                    <span className="cf-user-time-label">接入时间</span>
                    <span className="cf-user-time-value">
                      2026-05-06 16:00:00-17:00:00
                    </span>
                  </div>
                </div>
              </div>
              {/* 详情表单:3 行 2 列,列间距 3rem */}
              <div className="cf-user-form">
                {USER_FIELDS.map((f) => (
                  <div className="cf-user-field" key={f.label}>
                    <span className="cf-user-field-label">{f.label}</span>
                    <span className="cf-user-field-value">{f.value}</span>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title="数字地图" icon="map-pin" map />
            <AccessStatsPanel />
          </div>
        </section>

        {/* ===== 模块二:查询路径信息 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 2 ? undefined : "none" }}>
          <ModuleHead tool="查询路径信息" />
          <div className="cf-module-body">
            <Panel title="路径信息" icon="workflow" half noLink>
              <PathSteps />
            </Panel>
            <Panel title="数字地图" icon="map-pin" map mapData={PATH_FLOW} />
          </div>
        </section>

        {/* ===== 模块三:应用质量定界 ===== */}
        <section className="cf-module cf-module--app-quality cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 3 ? undefined : "none" }}>
          <ModuleHead tool="应用质量定界" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map mapData={PATH_FLOW_BASE} />
            <div className="cf-panel-row">
              <Panel title="平均丢包率趋势" icon="trending-down">
                <TrendChart option={LOSS_TREND_OPTION} />
              </Panel>
              <Panel title="平均时延趋势" icon="timer">
                <TrendChart option={LATENCY_TREND_OPTION} />
              </Panel>
            </div>
          </div>
        </section>

        {/* ===== 模块四:AP故障查询 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 4 ? undefined : "none" }}>
          <ModuleHead tool="AP故障查询" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" mapBg>
              <ApCardGrid
                overlay
                extras={[
                  { name: "AP-16", gridRow: 2, gridColumn: 2, radiate: true },
                ]}
              />
            </Panel>
          </div>
        </section>

        {/* ===== 模块五:无线异常流量分析 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 5 ? undefined : "none" }}>
          <ModuleHead tool="无线异常流量分析" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map mapData={PATH_FLOW_WLAN} />
          </div>
        </section>

        {/* ===== 模块六:有线类问题排障 ===== */}
        <section className="cf-module cf-module--wired cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 6 ? undefined : "none" }}>
          <ModuleHead tool="有线类问题排障" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map mapData={PATH_FLOW_WIRED} />
            <div className="cf-panel-grid">
              <Panel title="交换机1接口10GE1/0/5的发光功率趋势" icon="plug" noLink>
                <TrendChart option={OPTICAL_POWER_TREND_OPTION} />
              </Panel>
              <Panel title="交换机2接口10GE1/0/5的发光功率趋势" icon="link" noLink>
                <TrendChart option={OPTICAL_POWER2_TREND_OPTION} />
              </Panel>
              <Panel title="汇聚交换机1接口10GE1/0/0的发光功率趋势" icon="triangle-alert" noLink>
                <TrendChart option={OPTICAL_POWER3_TREND_OPTION} />
              </Panel>
              <Panel title="汇聚交换机2接口10GE1/0/0的发光功率趋势" icon="zap" noLink>
                <TrendChart option={OPTICAL_POWER3_TREND_OPTION} />
              </Panel>
            </div>
          </div>
        </section>

        {/* ===== 模块七:广域类问题排障 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 7 ? undefined : "none" }}>
          <ModuleHead tool="广域类问题排障" />
          <div className="cf-module-body">
            <Panel title="广域带宽利用率" icon="globe" half noLink>
              <ThresholdAreaChart
                yUnit="dBm"
                yTicks={[0, 20, 40, 60, 80, 100]}
                xLabels={["10:00", "10:01", "10:02", "10:03", "10:04", "10:05"]}
                threshold={60}
                points={[4, 20, 45, 70, 88, 100]}
                belowColor="#4C8DFF"
                areaMode="area"
              />
            </Panel>
          </div>
        </section>

        {/* ===== 模块八:广域类异常流分析 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 8 ? undefined : "none" }}>
          <ModuleHead tool="广域类异常流分析" />
          <div className="cf-module-body">
            <Panel title="应用流量分布" icon="chart-column">
              <FlowDistChart />
            </Panel>
          </div>
        </section>

        {/* ===== 模块九:无线优化方案下发 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 9 ? undefined : "none" }}>
          <ModuleHead tool="无线优化方案下发" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" mapBg>
              <ApCardGrid
                overlay
                topAt={["AP-2", "AP-3"]}
                topCfg={{
                  icon: "radio",
                  color: "#2070F3",
                  text: "射频 10dBm",
                  mid: { icon: "arrow-right" },
                  text2: "18dBm",
                }}
                extras={[
                  {
                    name: "AP-16",
                    gridRow: 2,
                    gridColumn: 2,
                    radiate: true,
                    cfg: {
                      icon: "radio",
                      color: "#2070F3",
                      text: "射频 19dBm",
                      mid: { icon: "arrow-right" },
                      text2: "15dBm",
                    },
                  },
                ]}
              />
            </Panel>
            <Panel title="数字地图" icon="map-pin" mapBg>
              <ApCardGrid
                overlay
                topAt={["AP-2", "AP-3"]}
                topCfg={{
                  icon: "radio",
                  color: "#36C18D",
                  text: "射频 10dBm",
                }}
                extras={[
                  {
                    name: "AP-16",
                    gridRow: 2,
                    gridColumn: 2,
                    radiate: true,
                    cfg: {
                      icon: "radio",
                      color: "#36C18D",
                      text: "射频 15dBm",
                    },
                    tone: {
                      circle: "#36C18D",
                      dotOuter: "rgba(54, 193, 141, 0.2)",
                      dotInner: "#36C18D",
                    },
                  },
                ]}
              />
            </Panel>
          </div>
        </section>

        {/* ===== 模块十:广域优化方案下发 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 10 ? undefined : "none" }}>
          <ModuleHead tool="广域优化方案下发" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map mapData={WAN_OPT_FLOW_A} />
            <Panel title="数字地图" icon="map-pin" map mapData={WAN_OPT_FLOW_B} />
          </div>
        </section>

        {/* ===== 模块十一:有线优化方案下发 ===== */}
        <section className="cf-module cf-module--wire-opt cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 11 ? undefined : "none" }}>
          <ModuleHead tool="有线优化方案下发" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map mapData={WIRE_OPT_FLOW_A} />
            <Panel title="数字地图" icon="map-pin" map mapData={WIRE_OPT_FLOW_B} />
          </div>
        </section>

        {/* ===== 模块十二:iFlow仿真 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 12 ? undefined : "none" }}>
          <ModuleHead tool="iFlow仿真" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" mapBg>
              <ApCardGrid
                overlay
                circleColor="#939393"
                topCfg={{ loading: true }}
                extras={[{ name: "AP-16", gridRow: 2, gridColumn: 2 }]}
              />
            </Panel>
          </div>
        </section>

        {/* ===== 模块十三:结果 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.1s", display: reveal >= 13 ? undefined : "none" }}>
          <ModuleHead tool="结果" plain />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" mapBg>
              <ApCardGrid
                overlay
                topAt={[]}
                extras={[
                  {
                    name: "AP-16",
                    gridRow: 2,
                    gridColumn: 2,
                    radiate: true,
                    tone: {
                      circle: "#36C18D",
                      dotOuter: "rgba(54, 193, 141, 0.2)",
                      dotInner: "#36C18D",
                      avTl: "直播机器人",
                      form: true,
                    },
                  },
                ]}
              />
            </Panel>
            <div className="cf-panel-row">
              <Panel title="平均时延趋势" icon="timer">
                <ThresholdAreaChart
                  yUnit="ms"
                  yTicks={[0, 10, 40, 60, 80, 100, 120]}
                  xLabels={["08:00", "08:30", "09:00", "10:00", "10:30"]}
                  threshold={18}
                  points={[100, 100, 100, 18, 15]}
                  belowColor="#36C18D"
                  areaMode="threshold"
                />
              </Panel>
              <Panel title="平均丢包率趋势" icon="trending-down">
                <ThresholdAreaChart
                  yUnit="%"
                  yTicks={[0, 1, 2, 3]}
                  xLabels={["08:00", "08:30", "09:00", "10:00", "10:30"]}
                  threshold={0.5}
                  points={[3, 3, 3, 0.5, 0.5]}
                  belowColor="#36C18D"
                  areaMode="threshold"
                />
              </Panel>
            </div>
          </div>
        </section>
      </main>

      <div className="cf-zoom">
        <button
          className="cf-zoom-btn"
          type="button"
          onClick={zoomIn}
          disabled={zoom >= ZOOM_MAX}
          aria-label="放大"
        >
          <Icon name="plus" size="0.875rem" />
        </button>
        <button
          className="cf-zoom-btn"
          type="button"
          onClick={zoomOut}
          disabled={zoom <= ZOOM_MIN}
          aria-label="缩小"
        >
          <Icon name="minus" size="0.875rem" />
        </button>
      </div>
    </div>
  );
}
