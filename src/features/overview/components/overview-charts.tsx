import type {
  LifeBalanceAxis,
  WeeklyCompletionPoint,
} from "@/features/overview/metrics";

export function MomentumRingSvg({
  percent,
}: {
  percent: number | null;
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = percent !== null ? Math.max(0, Math.min(100, percent)) : 0;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 56 56"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="28"
        cy="28"
        r={radius}
        fill="none"
        stroke="var(--accent-tint)"
        strokeWidth="6"
      />
      {percent !== null ? (
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 28 28)"
        />
      ) : null}
    </svg>
  );
}

export function WeeklyCompletionChartSvg({
  points,
}: {
  points: readonly WeeklyCompletionPoint[];
}) {
  const width = 520;
  const height = 140;
  const padX = 8;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const hasAny = points.some((p) => p.completionPercent !== null);
  const coords = points.map((p, i) => {
    const x =
      points.length > 1
        ? padX + (i / (points.length - 1)) * innerW
        : padX + innerW / 2;
    const val = p.completionPercent ?? 0;
    const y = padY + innerH - (val / 100) * innerH;
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${height} L ${coords[0]!.x.toFixed(1)} ${height} Z`
      : "";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-36 w-full"
      role="img"
      aria-label="12-week completion trend"
    >
      <defs>
        <linearGradient id="weeklyAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5046e5" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#5046e5" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {/* Subtle baseline guides */}
      {[0.25, 0.5, 0.75].map((ratio) => {
        const y = padY + innerH * ratio;
        return (
          <line
            key={ratio}
            x1={padX}
            y1={y}
            x2={width - padX}
            y2={y}
            stroke="var(--border-subtle)"
            strokeWidth="1"
          />
        );
      })}

      {hasAny && areaPath ? (
        <>
          <path d={areaPath} fill="url(#weeklyAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="var(--border-strong)"
          strokeDasharray="4 4"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

export function LifeBalanceRadarSvg({
  axes,
  hasMeasuredData,
}: {
  axes: readonly LifeBalanceAxis[];
  hasMeasuredData: boolean;
}) {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 66;
  const count = Math.max(3, axes.length);

  const ringPolygons = [0.35, 0.68, 1].map((scale) =>
    Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const x = cx + Math.cos(angle) * maxR * scale;
      const y = cy + Math.sin(angle) * maxR * scale;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" "),
  );

  const dataPoints =
    axes.length >= 3
      ? axes
          .map((axis, i) => {
            const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
            const ratio = Math.max(0.12, axis.score / 100);
            const x = cx + Math.cos(angle) * maxR * ratio;
            const y = cy + Math.sin(angle) * maxR * ratio;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ")
      : "";

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Life balance radar across domains"
      className="mx-auto"
    >
      {ringPolygons.map((pts, idx) => (
        <polygon
          key={idx}
          points={pts}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
      ))}

      {Array.from({ length: count }, (_, i) => {
        const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(angle) * maxR}
            y2={cy + Math.sin(angle) * maxR}
            stroke="var(--border-subtle)"
            strokeWidth="1"
          />
        );
      })}

      {hasMeasuredData && dataPoints ? (
        <polygon
          points={dataPoints}
          fill="#5046e5"
          fillOpacity="0.18"
          stroke="var(--accent-primary)"
          strokeWidth="1.75"
        />
      ) : null}
    </svg>
  );
}
