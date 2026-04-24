import { useState, useEffect, useRef } from "react";

const PRESETS = [
  {
    id: "tweet",
    label: "Tweet",
    maxChars: 280,
    minChars: 1,
    forbiddenWords: [],
    noNumbers: false,
    noSpecial: false,
    color: "#1d9bf0",
  },
  {
    id: "username",
    label: "Username",
    maxChars: 20,
    minChars: 3,
    forbiddenWords: [],
    noNumbers: false,
    noSpecial: true,
    color: "#22c55e",
  },
  {
    id: "bio",
    label: "Short Bio",
    maxChars: 150,
    minChars: 10,
    forbiddenWords: ["spam", "click here", "follow me"],
    noNumbers: false,
    noSpecial: false,
    color: "#f59e0b",
  },
  {
    id: "custom",
    label: "Custom",
    maxChars: 100,
    minChars: 5,
    forbiddenWords: [],
    noNumbers: false,
    noSpecial: false,
    color: "#a855f7",
  },
];

function validate(text, rules) {
  const errors = [];
  const warnings = [];

  const charCount = text.length;
  const wordCount = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
  const lineCount = text.split("\n").length;
  const sentenceCount = (text.match(/[.!?]+/g) || []).length;
  const uniqueChars = new Set(text.replace(/\s/g, "")).size;
  const avgWordLen =
    wordCount > 0
      ? (
          text
            .trim()
            .split(/\s+/)
            .reduce((s, w) => s + w.length, 0) / wordCount
        ).toFixed(1)
      : 0;

  if (charCount < rules.minChars)
    errors.push(`Too short — minimum ${rules.minChars} characters`);
  if (charCount > rules.maxChars)
    errors.push(`Too long — maximum ${rules.maxChars} characters`);
  if (rules.noNumbers && /\d/.test(text))
    errors.push("Numbers are not allowed");
  if (rules.noSpecial && /[^a-zA-Z0-9_\s]/.test(text))
    errors.push("Special characters are not allowed");

  const lowerText = text.toLowerCase();
  rules.forbiddenWords.forEach((w) => {
    if (lowerText.includes(w.toLowerCase()))
      errors.push(`Forbidden phrase detected: "${w}"`);
  });

  if (charCount > rules.maxChars * 0.9 && charCount <= rules.maxChars)
    warnings.push("Approaching character limit");
  if (wordCount > 0 && parseFloat(avgWordLen) > 8)
    warnings.push("Consider shorter words for readability");
  if (lineCount > 5) warnings.push("Many line breaks detected");

  const score = Math.max(
    0,
    100 -
      errors.length * 25 -
      warnings.length * 5 -
      Math.max(0, charCount - rules.maxChars) * 0.5
  );

  return {
    charCount,
    wordCount,
    lineCount,
    sentenceCount,
    uniqueChars,
    avgWordLen,
    errors,
    warnings,
    isValid: errors.length === 0 && charCount >= rules.minChars,
    score: Math.round(score),
  };
}

const TICK_INTERVAL = 400;

export default function App() {
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0]);
  const [text, setText] = useState("");
  const [customRules, setCustomRules] = useState({
    maxChars: 100,
    minChars: 5,
    forbiddenWords: "",
    noNumbers: false,
    noSpecial: false,
  });
  const [showCustomPanel, setShowCustomPanel] = useState(false);
  const [tick, setTick] = useState(false);
  const prevValid = useRef(null);

  const rules =
    selectedPreset.id === "custom"
      ? {
          ...selectedPreset,
          maxChars: Number(customRules.maxChars),
          minChars: Number(customRules.minChars),
          noNumbers: customRules.noNumbers,
          noSpecial: customRules.noSpecial,
          forbiddenWords: customRules.forbiddenWords
            .split(",")
            .map((w) => w.trim())
            .filter(Boolean),
        }
      : selectedPreset;

  const result = validate(text, rules);

  useEffect(() => {
    if (prevValid.current !== result.isValid) {
      setTick(true);
      const t = setTimeout(() => setTick(false), TICK_INTERVAL);
      prevValid.current = result.isValid;
      return () => clearTimeout(t);
    }
  }, [result.isValid]);

  const pct = Math.min(100, (result.charCount / rules.maxChars) * 100);
  const barColor =
    result.charCount > rules.maxChars
      ? "#ef4444"
      : pct > 90
      ? "#f59e0b"
      : selectedPreset.color;

  const circumference = 2 * Math.PI * 28;
  const dashOffset = circumference * (1 - Math.min(1, pct / 100));

  return (
    <div style={styles.root}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logoMark}>▣</span>
          <span style={styles.logoText}>VALIDR</span>
        </div>
        <div style={styles.headerTagline}>Real-Time Input Validation Engine</div>
      </header>

      {/* Preset Tabs */}
      <div style={styles.presetBar}>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelectedPreset(p);
              setShowCustomPanel(p.id === "custom");
            }}
            style={{
              ...styles.presetBtn,
              ...(selectedPreset.id === p.id
                ? { ...styles.presetBtnActive, borderColor: p.color, color: p.color }
                : {}),
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Custom Panel */}
      {selectedPreset.id === "custom" && showCustomPanel && (
        <div style={styles.customPanel}>
          <div style={styles.customGrid}>
            <label style={styles.customLabel}>
              Min chars
              <input
                type="number"
                style={styles.customInput}
                value={customRules.minChars}
                min={0}
                onChange={(e) =>
                  setCustomRules((r) => ({ ...r, minChars: e.target.value }))
                }
              />
            </label>
            <label style={styles.customLabel}>
              Max chars
              <input
                type="number"
                style={styles.customInput}
                value={customRules.maxChars}
                min={1}
                onChange={(e) =>
                  setCustomRules((r) => ({ ...r, maxChars: e.target.value }))
                }
              />
            </label>
            <label style={styles.customLabel}>
              Forbidden words (comma-sep)
              <input
                type="text"
                style={{ ...styles.customInput, gridColumn: "span 2" }}
                placeholder="spam, click here, ..."
                value={customRules.forbiddenWords}
                onChange={(e) =>
                  setCustomRules((r) => ({ ...r, forbiddenWords: e.target.value }))
                }
              />
            </label>
            <label style={styles.checkLabel}>
              <input
                type="checkbox"
                checked={customRules.noNumbers}
                onChange={(e) =>
                  setCustomRules((r) => ({ ...r, noNumbers: e.target.checked }))
                }
              />
              No numbers
            </label>
            <label style={styles.checkLabel}>
              <input
                type="checkbox"
                checked={customRules.noSpecial}
                onChange={(e) =>
                  setCustomRules((r) => ({ ...r, noSpecial: e.target.checked }))
                }
              />
              No special chars
            </label>
          </div>
        </div>
      )}

      {/* Main layout */}
      <div style={styles.main}>
        {/* Left: Textarea */}
        <div style={styles.editorCol}>
          <div style={styles.editorHeader}>
            <span style={styles.editorLabel}>INPUT</span>
            <span
              style={{
                ...styles.statusPill,
                background: result.isValid
                  ? "#16a34a22"
                  : result.errors.length
                  ? "#dc262622"
                  : "#78716c22",
                color: result.isValid
                  ? "#4ade80"
                  : result.errors.length
                  ? "#f87171"
                  : "#a8a29e",
                transform: tick ? "scale(1.12)" : "scale(1)",
                transition: "transform 0.2s ease",
              }}
            >
              {result.isValid ? "✓ VALID" : result.errors.length ? "✗ INVALID" : "○ EMPTY"}
            </span>
          </div>
          <textarea
            style={styles.textarea}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Start typing… (${rules.minChars}–${rules.maxChars} chars)`}
            spellCheck
          />
          {/* Progress bar */}
          <div style={styles.progressWrap}>
            <div
              style={{
                ...styles.progressBar,
                width: `${Math.min(100, pct)}%`,
                background: barColor,
                transition: "width 0.15s ease, background 0.3s ease",
              }}
            />
          </div>
          <div style={styles.charFooter}>
            <span
              style={{
                color:
                  result.charCount > rules.maxChars
                    ? "#ef4444"
                    : pct > 90
                    ? "#f59e0b"
                    : "#78716c",
                fontFamily: "'Courier New', monospace",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {result.charCount} / {rules.maxChars}
            </span>
            <span style={{ color: "#44403c", fontSize: 12 }}>
              {rules.maxChars - result.charCount < 0
                ? `${Math.abs(rules.maxChars - result.charCount)} over`
                : `${rules.maxChars - result.charCount} remaining`}
            </span>
          </div>
        </div>

        {/* Right: Stats + Feedback */}
        <div style={styles.rightCol}>
          {/* Score ring */}
          <div style={styles.scoreBlock}>
            <svg width={72} height={72} style={{ transform: "rotate(-90deg)" }}>
              <circle cx={36} cy={36} r={28} fill="none" stroke="#292524" strokeWidth={6} />
              <circle
                cx={36}
                cy={36}
                r={28}
                fill="none"
                stroke={result.score > 70 ? "#4ade80" : result.score > 40 ? "#f59e0b" : "#f87171"}
                strokeWidth={6}
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 0.4s ease, stroke 0.3s" }}
              />
            </svg>
            <div style={styles.scoreInner}>
              <div style={styles.scoreNum}>{result.score}</div>
              <div style={styles.scoreLabel}>score</div>
            </div>
          </div>

          {/* Stats grid */}
          <div style={styles.statsGrid}>
            {[
              ["CHARS", result.charCount],
              ["WORDS", result.wordCount],
              ["LINES", result.lineCount],
              ["SENTENCES", result.sentenceCount],
              ["UNIQUE", result.uniqueChars],
              ["AVG LEN", result.avgWordLen],
            ].map(([k, v]) => (
              <div key={k} style={styles.statCell}>
                <div style={styles.statValue}>{v}</div>
                <div style={styles.statKey}>{k}</div>
              </div>
            ))}
          </div>

          {/* Errors */}
          {result.errors.length > 0 && (
            <div style={styles.feedbackBlock}>
              <div style={{ ...styles.feedbackTitle, color: "#f87171" }}>
                ✗ ERRORS
              </div>
              {result.errors.map((e, i) => (
                <div key={i} style={{ ...styles.feedbackItem, borderColor: "#7f1d1d" }}>
                  {e}
                </div>
              ))}
            </div>
          )}

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div style={styles.feedbackBlock}>
              <div style={{ ...styles.feedbackTitle, color: "#fbbf24" }}>
                ⚠ WARNINGS
              </div>
              {result.warnings.map((w, i) => (
                <div key={i} style={{ ...styles.feedbackItem, borderColor: "#78350f" }}>
                  {w}
                </div>
              ))}
            </div>
          )}

          {result.isValid && result.charCount > 0 && (
            <div
              style={{
                ...styles.feedbackBlock,
                borderColor: "#14532d",
                background: "#052e1622",
              }}
            >
              <div style={{ ...styles.feedbackTitle, color: "#4ade80" }}>
                ✓ ALL CHECKS PASSED
              </div>
            </div>
          )}

          {/* Clear */}
          <button style={styles.clearBtn} onClick={() => setText("")}>
            CLEAR ↺
          </button>
        </div>
      </div>

      <footer style={styles.footer}>
        A2 · Character Counter & Validator · Full-stack project scaffold
      </footer>
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: "#0c0a09",
    color: "#e7e5e4",
    fontFamily: "'Courier New', 'Lucida Console', monospace",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "18px 28px",
    borderBottom: "1px solid #292524",
    background: "#0c0a09",
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 10 },
  logoMark: { fontSize: 22, color: "#f59e0b" },
  logoText: { fontSize: 20, fontWeight: 900, letterSpacing: 6, color: "#fafaf9" },
  headerTagline: { fontSize: 11, color: "#57534e", letterSpacing: 2, textTransform: "uppercase" },
  presetBar: {
    display: "flex",
    gap: 2,
    padding: "12px 28px",
    borderBottom: "1px solid #1c1917",
    background: "#111110",
  },
  presetBtn: {
    background: "none",
    border: "1px solid #292524",
    color: "#78716c",
    padding: "6px 16px",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: 11,
    letterSpacing: 2,
    textTransform: "uppercase",
    transition: "all 0.15s",
    borderRadius: 2,
  },
  presetBtnActive: {
    background: "#1c1917",
    fontWeight: 700,
  },
  customPanel: {
    background: "#111110",
    borderBottom: "1px solid #1c1917",
    padding: "14px 28px",
  },
  customGrid: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    alignItems: "center",
  },
  customLabel: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    fontSize: 10,
    letterSpacing: 1,
    color: "#78716c",
    textTransform: "uppercase",
  },
  customInput: {
    background: "#0c0a09",
    border: "1px solid #292524",
    color: "#e7e5e4",
    padding: "5px 8px",
    fontFamily: "inherit",
    fontSize: 13,
    borderRadius: 2,
    width: 110,
    outline: "none",
  },
  checkLabel: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 11,
    color: "#a8a29e",
    cursor: "pointer",
    letterSpacing: 1,
  },
  main: {
    display: "flex",
    gap: 0,
    flex: 1,
    minHeight: 0,
  },
  editorCol: {
    flex: 1.6,
    display: "flex",
    flexDirection: "column",
    borderRight: "1px solid #1c1917",
    padding: 28,
    gap: 0,
  },
  editorHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  editorLabel: {
    fontSize: 10,
    letterSpacing: 3,
    color: "#57534e",
    textTransform: "uppercase",
  },
  statusPill: {
    fontSize: 10,
    letterSpacing: 2,
    padding: "4px 10px",
    borderRadius: 2,
    fontWeight: 700,
    transition: "transform 0.2s ease",
  },
  textarea: {
    flex: 1,
    minHeight: 260,
    background: "#0f0e0d",
    border: "1px solid #292524",
    borderRadius: 3,
    color: "#fafaf9",
    fontFamily: "'Courier New', monospace",
    fontSize: 15,
    lineHeight: 1.7,
    padding: 18,
    resize: "vertical",
    outline: "none",
    transition: "border-color 0.2s",
  },
  progressWrap: {
    height: 3,
    background: "#1c1917",
    borderRadius: 2,
    overflow: "hidden",
    marginTop: 10,
  },
  progressBar: {
    height: "100%",
    borderRadius: 2,
  },
  charFooter: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: 8,
  },
  rightCol: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    padding: "24px 22px",
    gap: 18,
    background: "#0f0e0d",
  },
  scoreBlock: {
    position: "relative",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 4,
  },
  scoreInner: {
    position: "absolute",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreNum: { fontSize: 18, fontWeight: 900, lineHeight: 1 },
  scoreLabel: { fontSize: 9, color: "#57534e", letterSpacing: 2, textTransform: "uppercase" },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    gap: 1,
    background: "#1c1917",
    border: "1px solid #1c1917",
    borderRadius: 3,
    overflow: "hidden",
  },
  statCell: {
    background: "#0c0a09",
    padding: "10px 8px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  statValue: { fontSize: 18, fontWeight: 700, color: "#fafaf9", lineHeight: 1 },
  statKey: { fontSize: 9, color: "#57534e", letterSpacing: 2, textTransform: "uppercase" },
  feedbackBlock: {
    border: "1px solid #292524",
    borderRadius: 3,
    padding: "10px 12px",
    background: "#0c0a0933",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  feedbackTitle: {
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: 700,
    textTransform: "uppercase",
  },
  feedbackItem: {
    fontSize: 12,
    color: "#d6d3d1",
    paddingLeft: 8,
    borderLeft: "2px solid #292524",
    lineHeight: 1.5,
  },
  clearBtn: {
    marginTop: "auto",
    background: "none",
    border: "1px solid #292524",
    color: "#78716c",
    padding: "9px 0",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: 11,
    letterSpacing: 3,
    textTransform: "uppercase",
    borderRadius: 2,
    transition: "all 0.15s",
  },
  footer: {
    borderTop: "1px solid #1c1917",
    padding: "10px 28px",
    fontSize: 10,
    color: "#44403c",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
};