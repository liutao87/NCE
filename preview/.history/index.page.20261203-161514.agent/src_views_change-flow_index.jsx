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

// 通用结果卡片:标题行(图标 + 标题) + 内容(half = 与栅格卡同宽;boxed = 内容区带边框)
function Panel({ title, icon, half = false, boxed = false, children }) {
  return (
    <div className={`cf-panel ${half ? "cf-panel--half" : ""}`}>
      <div className="cf-panel-title">
        <Icon name={icon} size="0.875rem" />
        <span className="cf-panel-title-text">{title}</span>
      </div>
      <div className={`cf-panel-body ${boxed ? "cf-panel-body--boxed" : ""}`}>
        {children}
      </div>
    </div>
  );
}

// 占位内容区(数字地图/趋势等,待后续填充)
function Canvas() {
  return <div className="cf-panel-canvas" />;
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
            <Panel title="数字地图" icon="map-pin">
              <Canvas />
            </Panel>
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
            <Panel title="数字地图" icon="map-pin">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块三:应用质量定界 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.55s" }}>
          <ModuleHead tool="应用质量定界" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin">
              <Canvas />
            </Panel>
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
            <Panel title="数字地图" icon="map-pin">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块五:无线异常流量分析 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.85s" }}>
          <ModuleHead tool="无线异常流量分析" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块六:有线类问题排障 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "1s" }}>
          <ModuleHead tool="有线类问题排障" />
          <div className="cf-module-body">
            <Panel title="数字地图" icon="map-pin">
              <Canvas />
            </Panel>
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
