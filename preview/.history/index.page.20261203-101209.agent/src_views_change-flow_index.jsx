import { useState } from "react";
import { Icon } from "../../../assets/shared/icon.jsx";
import "./index.css";

// 配置变更流程组件 — .cf-flow 画布容器(子元素及其交互已移除,容器留空待后续填充)
// 保留:顶部工具栏(全景画布/放大缩小) + 右下角视图缩放控件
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

      {/* 流程画布容器:子元素及交互已删除 */}
      <main className="cf-flow" style={{ transform: `scale(${zoom})` }} />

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
