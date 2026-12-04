import { useState } from "react";
import { Checkbox } from "antd";
import { Icon } from "../../../assets/shared/icon.jsx";
import "./index.css";

// Layer 4: 配置变更流程 — .cf-flow 画布(上下布局,7 个工具执行结果模块)
// 模块 = 首行(执行 XX 工具 + 仅看结论复选框,两端对齐) + 结果卡片纵向堆叠;
// 卡片统一深色底 rgba(42,42,42,0.75),圆角 0.5rem

// 模块首行:左「执行 XX 工具」/ 右「仅看结论」复选框
function ModuleHead({ tool }) {
  return (
    <div className="cf-module-head">
      <span className="cf-module-tool">执行 {tool} 工具</span>
      <Checkbox className="cf-module-check">仅看结论</Checkbox>
    </div>
  );
}

// 通用结果卡片:标题行(图标 + 标题) + 内容
// half = 与栅格卡同宽;boxed = 内容区带边框;map = 内容区为点状矩阵地图 + 拓扑流程图
function Panel({ title, icon, half = false, boxed = false, map = false, children }) {
  return (
    <div className={`cf-panel ${half ? "cf-panel--half" : ""}`}>
      <div className="cf-panel-title">
        <Icon name={icon} size="0.875rem" />
        <span className="cf-panel-title-text">{title}</span>
      </div>
      <div
        className={`cf-panel-body ${boxed ? "cf-panel-body--boxed" : ""} ${
          map ? "cf-panel-body--map" : ""
        }`}
      >
        {map ? <FlowMap /> : children}
      </div>
    </div>
  );
}

// 占位内容区(趋势图等待呈现)
function Canvas() {
  return <div className="cf-panel-canvas" />;
}

// ----- 数字地图卡:自左向右连线拓扑流程图 -----
const FLOW_COL_W = 170; // 列宽(含列间距)
const FLOW_NODE_W = 122; // 节点宽
const FLOW_NODE_H = 36; // 节点高
const FLOW_ROW_GAP = 24; // 同列节点垂直间距
const FLOW_H = 420; // 画布逻辑高度

// 7 列:专线 → 防火墙 → 核心 → 汇聚 → 接入交换机 → AP → 终端
const FLOW_COLUMNS = [
  ["移动专线", "Internet", "联通专线"],
  ["防火墙"],
  ["核心交换机"],
  ["汇聚交换机1", "汇聚交换机2"],
  ["交换机1", "交换机2", "交换机3", "交换机4"],
  ["AP-1", "AP", "AP", "AP", "AP"],
  ["智能办公电脑"],
];

// 连线:[列1, 节点1, 列2, 节点2]
const FLOW_LINKS = [
  [0, 0, 1, 0], [0, 1, 1, 0], [0, 2, 1, 0], // 三条专线 → 防火墙
  [1, 0, 2, 0], // 防火墙 → 核心交换机
  [2, 0, 3, 0], [2, 0, 3, 1], // 核心交换机 → 汇聚1/2
  [3, 0, 4, 0], [3, 0, 4, 1], // 汇聚1 → 交换机1/2
  [3, 1, 4, 2], [3, 1, 4, 3], // 汇聚2 → 交换机3/4
  [4, 0, 5, 0], [4, 0, 5, 1], // 交换机1 → AP-1 + AP
  [4, 1, 5, 2], [4, 2, 5, 3], [4, 3, 5, 4], // 交换机2/3/4 → AP
  [5, 0, 6, 0], // AP-1 → 智能办公电脑
];

// 节点矩形:每列内垂直居中分布
function flowNodeRect(colIdx, nodeIdx) {
  const col = FLOW_COLUMNS[colIdx];
  const block = col.length * FLOW_NODE_H + (col.length - 1) * FLOW_ROW_GAP;
  const top = (FLOW_H - block) / 2;
  return {
    x: colIdx * FLOW_COL_W + (FLOW_COL_W - FLOW_NODE_W) / 2,
    y: top + nodeIdx * (FLOW_NODE_H + FLOW_ROW_GAP),
    w: FLOW_NODE_W,
    h: FLOW_NODE_H,
  };
}

// 拓扑图:节点矩形 + 水平贝塞尔连线,随容器宽度等比缩放
function FlowMap() {
  return (
    <svg
      className="cf-flowmap"
      viewBox={`0 0 ${FLOW_COLUMNS.length * FLOW_COL_W} ${FLOW_H}`}
      role="img"
      aria-label="网络拓扑流程图"
    >
      {FLOW_LINKS.map(([c1, n1, c2, n2], i) => {
        const a = flowNodeRect(c1, n1);
        const b = flowNodeRect(c2, n2);
        const x1 = a.x + a.w;
        const y1 = a.y + a.h / 2;
        const x2 = b.x;
        const y2 = b.y + b.h / 2;
        const dx = (x2 - x1) / 2;
        return (
          <path
            key={`link-${i}`}
            d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`}
            className="cf-flowmap-link"
          />
        );
      })}
      {FLOW_COLUMNS.map((col, ci) =>
        col.map((label, ni) => {
          const r = flowNodeRect(ci, ni);
          return (
            <g key={`node-${ci}-${ni}`}>
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx="6"
                className="cf-flowmap-node"
              />
              <text x={r.x + r.w / 2} y={r.y + r.h / 2} className="cf-flowmap-label">
                {label}
              </text>
            </g>
          );
        })
      )}
    </svg>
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

// 路径链:节点胶囊 + 箭头
function PathChain({ nodes }) {
  return (
    <div className="cf-path">
      {nodes.flatMap((n, i) => [
        <span key={`n-${i}`} className="cf-path-node">
          {n}
        </span>,
        ...(i < nodes.length - 1
          ? [
              <Icon
                key={`a-${i}`}
                name="arrow-right"
                size="0.875rem"
                color="#7A7A7A"
                className="cf-path-arrow"
              />,
            ]
          : []),
      ])}
    </div>
  );
}

const PATH_NODES = ["终端", "AP05", "AC-01", "汇聚SW-02", "核心SW-01", "出口FW-01"];

export default function ChangeFlow(props) {
  // 视图缩放
  const ZOOM_MIN = 0.5;
  const ZOOM_MAX = 1.5;
  const ZOOM_STEP = 0.1;
  const [zoom, setZoom] = useState(1);
  const zoomIn = () =>
    setZoom((z) => Math.min(ZOOM_MAX, Math.round((z + ZOOM_STEP) * 10) / 10));
  const zoomOut = () =>
    setZoom((z) => Math.max(ZOOM_MIN, Math.round((z - ZOOM_STEP) * 10) / 10));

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

      <main className="cf-flow" style={{ transform: `scale(${zoom})` }}>
        {/* ===== 模块一:用户详情 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.25s" }}>
          <ModuleHead tool="查询用户基本信息" />
          <div className="cf-module-body">
            <Panel title="用户详情" icon="user" half boxed>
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
            <Panel title="User Access Statistics" icon="activity">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块二:查询路径信息 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.4s" }}>
          <ModuleHead tool="查询路径信息" />
          <div className="cf-module-body">
            <Panel title="路径信息" icon="workflow" half>
              <PathChain nodes={PATH_NODES} />
            </Panel>
            <Panel title="数字地图" icon="map-pin" map />
          </div>
        </section>

        {/* ===== 模块三:应用质量定界 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.55s" }}>
          <ModuleHead tool="应用质量定界" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map />
            <div className="cf-panel-row">
              <Panel title="平均丢包率趋势" icon="trending-down">
                <Canvas />
              </Panel>
              <Panel title="平均时延趋势" icon="timer">
                <Canvas />
              </Panel>
            </div>
          </div>
        </section>

        {/* ===== 模块四:AP故障查询 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.7s" }}>
          <ModuleHead tool="AP故障查询" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map />
          </div>
        </section>

        {/* ===== 模块五:无线异常流量分析 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.85s" }}>
          <ModuleHead tool="无线异常流量分析" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map />
          </div>
        </section>

        {/* ===== 模块六:有线类问题排障 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "1s" }}>
          <ModuleHead tool="有线类问题排障" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin" map />
            <div className="cf-panel-grid">
              <Panel title="端口状态" icon="plug">
                <Canvas />
              </Panel>
              <Panel title="链路利用率" icon="link">
                <Canvas />
              </Panel>
              <Panel title="错包统计" icon="triangle-alert">
                <Canvas />
              </Panel>
              <Panel title="光模块状态" icon="zap">
                <Canvas />
              </Panel>
            </div>
          </div>
        </section>

        {/* ===== 模块七:广域类问题排障 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "1.15s" }}>
          <ModuleHead tool="广域类问题排障" />
          <div className="cf-module-body">
            <Panel title="广域带宽利用率" icon="globe">
              <Canvas />
            </Panel>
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
