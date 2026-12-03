import { useState } from "react";
import { Checkbox, Pagination } from "antd";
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

// 通用结果卡片:标题 + 内容(half = 占父容器 50% 宽)
function Panel({ title, half = false, children }) {
  return (
    <div className={`cf-panel ${half ? "cf-panel--half" : ""}`}>
      <div className="cf-panel-title">{title}</div>
      <div className="cf-panel-body">{children}</div>
    </div>
  );
}

// 占位内容区(数字地图/趋势等,待后续填充)
function Canvas() {
  return <div className="cf-panel-canvas" />;
}

// 用户详情键值行
function KvRow({ label, value }) {
  return (
    <div className="cf-kv-row">
      <span className="cf-kv-label">{label}</span>
      <span className="cf-kv-value">{value}</span>
    </div>
  );
}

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

const USER_DETAIL_ROWS = [
  { label: "用户账号", value: "user_88231" },
  { label: "用户类型", value: "企业员工" },
  { label: "终端类型", value: "MacBook Pro" },
  { label: "接入位置", value: "楼宇A-3F · AP05" },
  { label: "IP 地址", value: "10.34.12.87" },
  { label: "关联 SSID", value: "HDC-Staff" },
];

const PATH_NODES = ["终端", "AP05", "AC-01", "汇聚SW-02", "核心SW-01", "出口FW-01"];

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
        <Icon name="share-2" size="0.875rem" className="cf-access-share" />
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
        <span className="cf-access-total">总计{ACCESS_ROWS.length}</span>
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
            <Panel title="用户详情" half>
              {USER_DETAIL_ROWS.map((r) => (
                <KvRow key={r.label} label={r.label} value={r.value} />
              ))}
            </Panel>
            <Panel title="数字地图">
              <Canvas />
            </Panel>
            <AccessStatsPanel />
          </div>
        </section>

        {/* ===== 模块二:查询路径信息 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.4s" }}>
          <ModuleHead tool="查询路径信息" />
          <div className="cf-module-body">
            <Panel title="路径信息" half>
              <PathChain nodes={PATH_NODES} />
            </Panel>
            <Panel title="数字地图">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块三:应用质量定界 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.55s" }}>
          <ModuleHead tool="应用质量定界" />
          <div className="cf-module-body">
            <Panel title="数字地图">
              <Canvas />
            </Panel>
            <div className="cf-panel-row">
              <Panel title="平均丢包率趋势">
                <Canvas />
              </Panel>
              <Panel title="平均时延趋势">
                <Canvas />
              </Panel>
            </div>
          </div>
        </section>

        {/* ===== 模块四:AP故障查询 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.7s" }}>
          <ModuleHead tool="AP故障查询" />
          <div className="cf-module-body">
            <Panel title="数字地图">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块五:无线异常流量分析 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "0.85s" }}>
          <ModuleHead tool="无线异常流量分析" />
          <div className="cf-module-body">
            <Panel title="数字地图">
              <Canvas />
            </Panel>
          </div>
        </section>

        {/* ===== 模块六:有线类问题排障 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "1s" }}>
          <ModuleHead tool="有线类问题排障" />
          <div className="cf-module-body">
            <Panel title="数字地图">
              <Canvas />
            </Panel>
            <div className="cf-panel-grid">
              <Panel title="端口状态">
                <Canvas />
              </Panel>
              <Panel title="链路利用率">
                <Canvas />
              </Panel>
              <Panel title="错包统计">
                <Canvas />
              </Panel>
              <Panel title="光模块状态">
                <Canvas />
              </Panel>
            </div>
          </div>
        </section>

        {/* ===== 模块七:广域类问题排障 ===== */}
        <section className="cf-module cf-anim" style={{ animationDelay: "1.15s" }}>
          <ModuleHead tool="广域类问题排障" />
          <div className="cf-module-body">
            <Panel title="广域带宽利用率">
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
