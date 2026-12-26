import "./AnimatedBackground.css";

const LEAVES = [
  { left: "4%", size: 22, delay: 0, duration: 24, color: "#4ade80" },
  { left: "14%", size: 15, delay: 7, duration: 29, color: "#34d399" },
  { left: "26%", size: 19, delay: 3, duration: 26, color: "#86efac" },
  { left: "38%", size: 14, delay: 11, duration: 31, color: "#2dd4bf" },
  { left: "50%", size: 21, delay: 5, duration: 27, color: "#4ade80" },
  { left: "63%", size: 16, delay: 15, duration: 33, color: "#a3e635" },
  { left: "75%", size: 20, delay: 2, duration: 25, color: "#34d399" },
  { left: "86%", size: 15, delay: 9, duration: 28, color: "#86efac" },
  { left: "95%", size: 18, delay: 13, duration: 30, color: "#4ade80" },
];

const BUBBLES = [
  { left: "8%", size: 12, delay: 2, duration: 20 },
  { left: "20%", size: 8, delay: 10, duration: 24 },
  { left: "33%", size: 14, delay: 5, duration: 22 },
  { left: "46%", size: 7, delay: 14, duration: 19 },
  { left: "58%", size: 11, delay: 1, duration: 23 },
  { left: "71%", size: 9, delay: 8, duration: 21 },
  { left: "83%", size: 13, delay: 12, duration: 25 },
  { left: "92%", size: 8, delay: 6, duration: 20 },
];

const SPARKLES = [
  { top: "18%", left: "12%", size: 8, delay: 0, duration: 5 },
  { top: "32%", left: "82%", size: 10, delay: 1.5, duration: 6 },
  { top: "58%", left: "18%", size: 7, delay: 3, duration: 4.5 },
  { top: "72%", left: "68%", size: 9, delay: 2, duration: 5.5 },
  { top: "44%", left: "48%", size: 8, delay: 0.8, duration: 6.5 },
  { top: "84%", left: "32%", size: 10, delay: 2.5, duration: 5 },
];

function Leaf({ color }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path
        d="M20 4C11 4 4 9 4 17c0 1.2.2 2.2.5 3 .8-4.5 4.2-8.4 9-10.5-3.8 2.6-6.4 6.3-7 10.3C7.4 20.6 9 21 11 21c7 0 10-7 9-17z"
        fill={color}
      />
    </svg>
  );
}

export default function AnimatedBackground() {
  return (
    <div className="rv-bg" aria-hidden="true" data-no-i18n="true">
      <div className="rv-bg-blob rv-bg-blob-1" />
      <div className="rv-bg-blob rv-bg-blob-2" />
      <div className="rv-bg-blob rv-bg-blob-3" />
      <div className="rv-bg-blob rv-bg-blob-4" />
      <div className="rv-bg-blob rv-bg-blob-5" />
      <div className="rv-bg-grid" />

      <div className="rv-bg-ring rv-bg-ring-1" />
      <div className="rv-bg-ring rv-bg-ring-2" />

      {LEAVES.map((l, i) => (
        <span
          key={`leaf-${i}`}
          className="rv-bg-leaf"
          style={{
            left: l.left,
            width: l.size,
            height: l.size,
            animationDelay: `-${l.delay}s`,
            animationDuration: `${l.duration}s`,
          }}
        >
          <Leaf color={l.color} />
        </span>
      ))}

      {BUBBLES.map((b, i) => (
        <span
          key={`bubble-${i}`}
          className="rv-bg-bubble"
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            animationDelay: `-${b.delay}s`,
            animationDuration: `${b.duration}s`,
          }}
        />
      ))}

      {SPARKLES.map((s, i) => (
        <span
          key={`sparkle-${i}`}
          className="rv-bg-sparkle"
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
