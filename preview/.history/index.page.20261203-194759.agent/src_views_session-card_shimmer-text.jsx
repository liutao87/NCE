import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

// 逐行流光文本(hero-line):
// 1. 首帧渲染整段文本,用 Range 逐字符测量视觉行边界
// 2. 每行渲染为独立 block span,共用同一套流光 keyframes,
//    animation-delay = 行序 × 单行扫过时长 — 第 1 行自左向右扫完,第 2 行才开始,依次接力
// 3. keyframes 的"扫过段"占整轮的 100/行数(其余时间保持灰色),按实际行数由 JS 注入
// 4. 容器宽度变化(ResizeObserver)时回到整段渲染重新分行

// 测量纯文本节点的视觉行:同行的字符 rect.top 一致(容差 2px)
function measureLines(el, text) {
  const node = Array.from(el.childNodes).find((n) => n.nodeType === 3);
  if (!node) return null;
  const range = document.createRange();
  const marks = [];
  for (let i = 0; i < text.length; i++) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const rects = range.getClientRects();
    if (rects.length) marks.push({ index: i, top: rects[0].top });
  }
  if (!marks.length) return null;
  const lines = [];
  let current = "";
  let prevTop = null;
  for (const m of marks) {
    if (prevTop !== null && Math.abs(m.top - prevTop) > 2) {
      lines.push(current);
      current = "";
    }
    current += text[m.index];
    prevTop = m.top;
  }
  if (current) lines.push(current);
  return lines;
}

export default function ShimmerText({ text, className = "", stepMs = 2200 }) {
  const wrapRef = useRef(null);
  const textRef = useRef(null);
  const [lines, setLines] = useState(null);

  // lines === null 时测量整段文本的视觉行
  useLayoutEffect(() => {
    if (lines !== null) return;
    const el = textRef.current;
    if (!el) return;
    if (typeof document.createRange !== "function") return; // 环境不支持 Range:保持整段灰字
    setLines(measureLines(el, text) || [text]);
  }, [lines, text]);

  // 容器宽度变化 → 回到整段渲染重新分行(高度变化不触发,防抖动循环)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let lastWidth = 0;
    const ro = new ResizeObserver(() => {
      const width = el.getBoundingClientRect().width;
      if (Math.abs(width - lastWidth) > 1) {
        lastWidth = width;
        setLines(null);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 按实际行数注入流光 keyframes:0% 停在屏外左侧,扫过段(100/N)滑到屏外右侧,其余保持灰色
  useEffect(() => {
    const count = lines ? lines.length : 0;
    if (!count) return;
    const sweepPct = parseFloat((100 / count).toFixed(3));
    const STYLE_ID = "hero-line-seq-keyframes";
    let styleEl = document.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = STYLE_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      "@keyframes hero-line-seq{" +
      "0%{background-position:200% 0,0 0}" +
      sweepPct + "%{background-position:-100% 0,0 0}" +
      "100%{background-position:-100% 0,0 0}" +
      "}";
  }, [lines]);

  if (lines === null) {
    // 测量帧:整段文本自然换行(禁用动画,避免测量闪动)
    return (
      <p ref={wrapRef} className={className}>
        <span ref={textRef} className="hero-line-word" style={{ animation: "none" }}>
          {text}
        </span>
      </p>
    );
  }

  return (
    <p ref={wrapRef} className={className}>
      {lines.map((line, i) => (
        <span
          key={i}
          className="hero-line-word"
          style={{
            animationDuration: `${stepMs * lines.length}ms`,
            animationDelay: `${i * stepMs}ms`,
          }}
        >
          {line}
        </span>
      ))}
    </p>
  );
}
