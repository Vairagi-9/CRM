export function MiniPie({ segments, size = 52 }: { segments: { value: number; color: string }[]; size?: number }) {
  const r = 18, cx = 26, cy = 26, circ = 2 * Math.PI * r;
  const total = segments.reduce((a, b) => a + b.value, 0) || 1;
  const slices = segments.reduce<{ dash: number; off: number; color: string }[]>((acc, seg) => {
    const dash = (seg.value / total) * circ;
    const off = acc.length > 0 ? acc[acc.length - 1].off + acc[acc.length - 1].dash : 0;
    return [...acc, { dash, off, color: seg.color }];
  }, []);
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" style={{ flexShrink: 0 }}>
      {slices.map((s, i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth="8"
          strokeDasharray={`${s.dash} ${circ - s.dash}`} strokeDashoffset={-s.off}
          strokeLinecap="butt" style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }} />
      ))}
    </svg>
  );
}
