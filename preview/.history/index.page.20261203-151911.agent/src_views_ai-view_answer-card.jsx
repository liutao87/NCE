import { useEffect, useRef, useState } from "react";
import { Icon } from "../../../assets/shared/icon.jsx";
import { useApp } from "../../context.jsx";
import { TS_STEPS, TS_PHASES, TS_SUMMARY } from "../../mock/troubleshoot.js";
import { useTypewriter } from "./use-typewriter.js";

// 计算已完成的思考步骤 id 集合:其阶段内最后一个执行步骤的索引已被越过
function getCompletedThinks(stepIdx) {
  const completed = new Set();
  for (const phase of TS_PHASES) {
    const lastExecId = phase.execs[phase.execs.length - 1];
    const lastExecIdx = TS_STEPS.findIndex((s) => s.id === lastExecId);
    if (stepIdx > lastExecIdx) completed.add(phase.think);
  }
  return completed;
}

// ---------- 图标卡片 / 数字卡片(高 24px, 间距 8px, 宽随内容) ----------
function CardsRow({ cards }) {
  if (!cards || !cards.length) return null;
  return (
    <div className="ts-cards">
      {cards.map((c, i) => {
        if (c.kind === "icon") {
          const cls = ["ts-card", "is-icon"];
          if (c.tint === "warn") cls.push("is-warn");
          if (c.rainbow) cls.push("is-rainbow");
          return (
            <span key={i} className={cls.join(" ")}>
              <Icon name={c.icon} size="0.75rem" className="ts-card-icon" />
              {c.parts.map((p, pi) => (
                <span
                  key={pi}
                  className={pi === 1 ? "ts-card-part is-dim" : "ts-card-part"}
                >
                  {p}
                </span>
              ))}
            </span>
          );
        }
        return (
          <span key={i} className="ts-card is-num">
            {c.text}
          </span>
        );
      })}
    </div>
  );
}

// ---------- 思考步骤节点 ----------
// 单个 entry 行: node + body(标题 + 打印内容); 可折叠
// ::after 伪元素从 node 中心向下画线,连接到下一个 entry
function ThinkStep({ step, isDone, shown, typing, collapsed, onToggle }) {
  const lines = shown.split("\n");
  const entryState = isDone ? "is-finish" : "is-process";
  return (
    <div
      className={"ts-step is-think " + (isDone ? "is-finish" : "is-process")}
    >
      <div className={"ts-entry " + entryState}>
        <div className="ts-rail">
          <span className="ts-node">
            <Icon name="sparkles" size="0.625rem" className="ts-node-spark" />
            <Icon name="check" size="0.625rem" className="ts-node-check" />
          </span>
        </div>
        <div className="ts-body">
          <button type="button" className="ts-head" onClick={onToggle}>
            <span className="ts-head-title">{isDone ? "已完成" : "思考中"}</span>
            <span className="ts-fold">
              <Icon
                name={collapsed ? "chevron-down" : "chevron-up"}
                size="0.75rem"
              />
            </span>
          </button>
          {!collapsed ? (
            <div className="ts-desc">
              {lines.map((line, i) => {
                const live = typing && i === lines.length - 1;
                return (
                  <p
                    key={i}
                    className={live ? "ts-think-line is-live" : "ts-think-line"}
                  >
                    {line || "\u00A0"}
                    {live ? <span className="tw-caret" /> : null}
                  </p>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// ---------- 执行步骤节点(含可选子步骤) ----------
// 主 entry + 子 entry 共享同一条主线(::after 伪元素贯穿)
// 所有 entry 的 node 都放在固定宽 1rem 的 rail 列中,rail 中心(x=0.5rem)为主线 x;
// 主 node 撑满 rail,子 node 在 rail 内居中 → 两者圆心严格对齐
function ExecStep({ step, isCurrent, subIdx, confirmed, onConfirm }) {
  const subs = step.subs;
  const stepState = isCurrent ? "is-process" : "is-finish";
  // 过去步骤显示全部子步骤; 当前步骤显示到 subIdx
  const visibleSubCount = subs ? (isCurrent ? subIdx + 1 : subs.length) : 0;
  return (
    <div className={"ts-step is-exec " + stepState + (subs ? " is-group" : "")}>
      {/* 主 entry:大圆点 + 标题(+ 简单内容) */}
      <div className={"ts-entry is-finish"}>
        <div className="ts-rail">
          <span className="ts-node">
            <Icon name="check" size="0.625rem" className="ts-node-check" />
          </span>
        </div>
        <div className="ts-body">
          <div className="ts-head">
            <span className="ts-head-title">{step.title}</span>
          </div>
          {!subs ? (
            <div className="ts-desc">
              <div className="ts-exec reveal">
                {step.content ? (
                  <p className="ts-exec-text">{step.content}</p>
                ) : null}
                <CardsRow cards={step.cards} />
              </div>
            </div>
          ) : null}
        </div>
      </div>
      {/* 子 entry:小圆点 + 子标题/内容,共享同一条主线 */}
      {subs
        ? subs.slice(0, visibleSubCount).map((sub, i) => {
            const subState =
              !isCurrent || i < subIdx ? "is-finish" : "is-process";
            return (
              <div
                key={i}
                className={"ts-entry is-sub reveal " + subState}
              >
                <div className="ts-rail">
                  <span className="ts-sub-node">
                    <Icon name="check" size="0.5rem" className="ts-sub-check" />
                  </span>
                </div>
                <div className="ts-sub-body">
                  <div className="ts-sub-title">{sub.title}</div>
                  <p className="ts-exec-text">{sub.content}</p>
                  <CardsRow cards={sub.cards} />
                  {step.confirm && i === 0 && !confirmed ? (
                    <button
                      type="button"
                      className="ts-confirm-btn"
                      onClick={onConfirm}
                    >
                      确认下发
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })
        : null}
    </div>
  );
}

// ---------- 总结区域(分割线 + 标题 + 文案 + 结果卡片 + 提示) ----------
function SummaryBlock({ onRefresh }) {
  const r = TS_SUMMARY.result;
  return (
    <div className="ts-summary reveal">
      <div className="ts-divider" />
      <div className="ts-summary-title">{TS_SUMMARY.title}</div>
      <p className="ts-summary-text">{TS_SUMMARY.text}</p>
      <div className="ts-result-card">
        <span className="ts-result-icon">
          <Icon name="circle-check-big" size="1.5rem" />
        </span>
        <div className="ts-result-body">
          <div className="ts-result-head">
            <span className="ts-result-title">{r.title}</span>
            <span className="ts-result-tag">{r.tag}</span>
          </div>
          <p className="ts-result-desc">
            {r.descPre}
            <span className="ts-result-highlight">{r.descHighlight}</span>
          </p>
        </div>
      </div>
      <p className="ts-hint">
        {TS_SUMMARY.hintPre}
        <a className="ts-hint-link">{TS_SUMMARY.hintLink}</a>
      </p>
      {onRefresh ? (
        <div className="ac-footer">
          <span className="ac-cost">
            <Icon name="timer" size="0.75rem" />
            耗时1min50s
          </span>
          <div className="ac-actions">
            <button
              type="button"
              className="ac-action"
              title="重新生成"
              onClick={onRefresh}
            >
              <Icon name="refresh-cw" size="1.25rem" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// AI 回答卡片流程(网络排障场景):
// 思考中/已完成思考(可折叠,内含 20 步骤条) → 全部完成后自动折叠 → 分割线 + 总结 + 结果卡片 + 提示
// 思考步骤:展示"思考中"+ sparkles,逐字打印; 阶段执行完成后变为"已完成"+ 勾
// 执行步骤:展示标题+内容+卡片; 每个大执行步骤完成后暂停(与右侧联动); 子步骤不暂停
// 子步骤与主步骤共享同一条垂直主线,子步骤圆圈更小
// 步骤 16:子步骤"优化方案推荐"含"确认下发"按钮,必须点击后才继续
export default function AnswerCard({ onDone, onRestart }) {
  const { launchAiFlow } = useApp();
  const [phase, setPhase] = useState("wait"); // wait | running | done
  const [stepIdx, setStepIdx] = useState(0);
  const [subIdx, setSubIdx] = useState(0);
  const [confirmed16, setConfirmed16] = useState(false);
  const [sectionOpen, setSectionOpen] = useState(true);
  const [collapsed, setCollapsed] = useState({});

  const rootRef = useRef(null);
  const cbRef = useRef({ onDone, onRestart });
  cbRef.current = { onDone, onRestart };

  // 内容增长(打印/阶段推进)时保持对话流滚动到底部
  useEffect(() => {
    const el = rootRef.current && rootRef.current.closest(".ai-thread");
    if (el) el.scrollTop = el.scrollHeight;
  });

  const currentStep = TS_STEPS[stepIdx];
  const isThink = currentStep && currentStep.kind === "think";
  const thinkText = isThink ? currentStep.lines.join("\n") : "";
  const think = useTypewriter(thinkText, {
    speed: 2,
    enabled: phase === "running" && isThink,
  });

  // wait → running(短暂等待后开始)
  useEffect(() => {
    if (phase === "wait") {
      const t = setTimeout(() => setPhase("running"), 400);
      return () => clearTimeout(t);
    }
  }, [phase]);

  // 流程启动时触发右侧画布(与左侧步骤同步)
  useEffect(() => {
    if (phase === "running") launchAiFlow();
  }, [phase]);

  // 流程推进状态机:思考步骤打印完成后推进; 执行步骤暂停后推进;
  // 含子步骤的执行步骤按 subIdx 顺序推进(不暂停); 步骤 16 等待确认下发
  useEffect(() => {
    if (phase !== "running" || !currentStep) return undefined;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    if (isThink) {
      if (think.done) later(() => next(), 450);
    } else if (currentStep.subs) {
      // 含子步骤:步骤 16 在 subIdx=0 且未确认时阻塞
      if (currentStep.confirm && subIdx === 0 && !confirmed16) {
        return undefined;
      }
      if (subIdx < currentStep.subs.length - 1) {
        later(() => setSubIdx((s) => s + 1), 600);
      } else {
        later(() => next(), 1000);
      }
    } else {
      // 简单执行步骤:暂停后推进(与右侧联动)
      later(() => next(), 1100);
    }
    return () => timers.forEach((t) => clearTimeout(t));
  }, [phase, stepIdx, subIdx, confirmed16, isThink, think.done]);

  const next = () => {
    if (stepIdx + 1 >= TS_STEPS.length) {
      setSectionOpen(false); // 全部完成,整段折叠
      setPhase("done");
      if (cbRef.current.onDone) cbRef.current.onDone();
    } else {
      setStepIdx((i) => i + 1);
      setSubIdx(0);
    }
  };

  const toggleCollapse = (id) =>
    setCollapsed((c) => ({ ...c, [id]: !c[id] }));

  const handleRefresh = () => {
    setPhase("wait");
    setStepIdx(0);
    setSubIdx(0);
    setConfirmed16(false);
    setSectionOpen(true);
    setCollapsed({});
    if (cbRef.current.onRestart) cbRef.current.onRestart();
  };

  // 发送后短暂等待:提示正在接收问题
  if (phase === "wait") {
    return (
      <div className="answer-card" ref={rootRef}>
        <div className="ac-wait">
          <span className="ac-lead-icon is-thinking">
            <Icon name="sparkles" size="1rem" />
          </span>
          <span>正在接收问题…</span>
        </div>
      </div>
    );
  }

  const completedThinks = getCompletedThinks(stepIdx);
  const visibleSteps = TS_STEPS.slice(0, stepIdx + 1);
  const allDone = phase === "done";

  return (
    <div className="answer-card" ref={rootRef}>
      {/* 一、思考中/已完成思考(可折叠,内含 20 步骤条;完成后自动折叠) */}
      <div className="ac-section">
        <button
          type="button"
          className="ac-section-head"
          onClick={() => setSectionOpen((o) => !o)}
          title={sectionOpen ? "折叠执行详情" : "展开执行详情"}
        >
          <span
            className={
              allDone
                ? "ac-lead-icon is-thinking-done"
                : "ac-lead-icon is-thinking"
            }
          >
            <Icon name={allDone ? "check" : "sparkles"} size="0.875rem" />
          </span>
          <span className="ac-section-title">
            {allDone ? "已完成思考" : "思考中"}
          </span>
          <span className="ac-head-toggle">
            <Icon
              name={sectionOpen ? "chevron-up" : "chevron-down"}
              size="0.875rem"
            />
          </span>
        </button>
        {sectionOpen ? (
          <div className="ts-steps">
            {visibleSteps.map((s, i) => {
              const isCurrent = i === stepIdx && !allDone;
              if (s.kind === "think") {
                const isDone = completedThinks.has(s.id) || allDone;
                const shown = isCurrent ? think.shown : s.lines.join("\n");
                return (
                  <ThinkStep
                    key={s.id}
                    step={s}
                    isDone={isDone}
                    shown={shown}
                    typing={isCurrent && !think.done}
                    collapsed={!!collapsed[s.id]}
                    onToggle={() => toggleCollapse(s.id)}
                  />
                );
              }
              return (
                <ExecStep
                  key={s.id}
                  step={s}
                  isCurrent={isCurrent}
                  subIdx={subIdx}
                  confirmed={confirmed16 || !isCurrent}
                  onConfirm={() => setConfirmed16(true)}
                />
              );
            })}
          </div>
        ) : null}
      </div>

      {/* 二、总结区域(全部步骤完成后展示) */}
      {allDone ? <SummaryBlock onRefresh={handleRefresh} /> : null}
    </div>
  );
}
