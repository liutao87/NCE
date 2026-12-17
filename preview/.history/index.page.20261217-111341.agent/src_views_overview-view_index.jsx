import { Icon } from "../../../assets/shared/icon.jsx";
import { SCORE_ITEMS } from "../../mock/overview.js";
import "./index.css";

// Layer 4: 首页右侧 — 顶部"整体成效"浮层卡片(5 等份评分卡,分割线隔开)

export default function OverviewView() {
  return (
    <div className="overview-view">
      <div className="data-overview-card">
        <h3 className="doc-title">整体成效</h3>
        <div className="doc-body">
          {SCORE_ITEMS.flatMap((it, i) => [
            /* 卡片间分割线(首卡无) */
            ...(i > 0 ? [<div className="doc-divider" key={`d-${it.key}`} />] : []),
            <div className="doc-item" key={it.key}>
              <Icon name={it.icon} size="1.25rem" color="#FFFFFF" />
              <div className="doc-item-text">
                <div className="doc-item-num">
                  <span className="doc-num-main">{it.value}</span>
                  <span className="doc-num-unit">{it.unit}</span>
                </div>
                <div className="doc-item-label">{it.label}</div>
              </div>
            </div>,
          ])}
        </div>
      </div>
    </div>
  );
}
