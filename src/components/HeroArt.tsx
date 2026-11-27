// Isometric hero illustration drawn in code (no image file, scales sharply on any screen).
type C = { top: string; left: string; right: string }
const S = 36, OX = 280, OY = 215
const P = (x: number, y: number, z: number): [number, number] => [OX + (x - y) * 0.866 * S, OY + (x + y) * 0.5 * S - z * S]
const pts = (...a: [number, number][]) => a.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')

const navy: C = { top: '#2F528C', left: '#102A56', right: '#0B1E40' }
const blue: C = { top: '#5BA3E6', left: '#1769C2', right: '#11559F' }
const cyan: C = { top: '#8BDBFB', left: '#38BDF8', right: '#1E9FD8' }
const base: C = { top: '#F7FBFF', left: '#DCEAFB', right: '#C6DCF5' }

type B = { x: number; y: number; z: number; w: number; d: number; h: number; c: C }
function Box({ x, y, z, w, d, h, c }: B) {
  return (
    <g>
      <polygon points={pts(P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h))} fill={c.left} />
      <polygon points={pts(P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h))} fill={c.right} />
      <polygon points={pts(P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h))} fill={c.top} />
    </g>
  )
}
const line = (a: [number, number], b: [number, number], stroke: string, w = 1.5) =>
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={stroke} strokeWidth={w} strokeLinecap="round" />

function Rack({ x, y, z, w, d, h }: Omit<B, 'c'>) {
  const rows = [1, 2, 3, 4, 5]
  return (
    <g>
      <Box x={x} y={y} z={z} w={w} d={d} h={h} c={navy} />
      {rows.map(k => (
        <g key={k}>
          {line(P(x + 0.18, y + d, z + (h * k) / 6), P(x + w - 0.18, y + d, z + (h * k) / 6), 'rgba(255,255,255,0.16)')}
          <circle cx={P(x + w - 0.3, y + d, z + (h * k) / 6 - 0.2)[0]} cy={P(x + w - 0.3, y + d, z + (h * k) / 6 - 0.2)[1]} r="2.2" fill={k % 2 ? '#38BDF8' : '#4ADE80'} />
        </g>
      ))}
    </g>
  )
}

function Container({ x, y, z, w, d, h, c }: B) {
  const inset = 0.22
  return (
    <g>
      <Box x={x} y={y} z={z} w={w} d={d} h={h} c={c} />
      <polygon points={pts(P(x + inset, y + d, z + inset), P(x + w - inset, y + d, z + inset), P(x + w - inset, y + d, z + h - inset), P(x + inset, y + d, z + h - inset))} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />
      {line(P(x + w / 2, y + d, z + inset), P(x + w / 2, y + d, z + h - inset), 'rgba(255,255,255,0.35)', 1.4)}
    </g>
  )
}

function Chip({ x, y, label }: { x: number; y: number; label: string }) {
  const w = label.length * 7.4 + 38
  return (
    <g transform={`translate(${x} ${y})`} filter="url(#soft)">
      <rect x={-w / 2} y={-15} width={w} height={30} rx={15} fill="#fff" stroke="#D6E4F5" />
      <circle cx={-w / 2 + 15} cy={0} r={4.5} fill="#38BDF8" />
      <text x={-w / 2 + 26} y={4.5} fontSize="13" fontWeight="600" fill="#102A56" fontFamily="Inter, system-ui, sans-serif">{label}</text>
    </g>
  )
}

export default function HeroArt() {
  const dash = { fill: 'none', stroke: '#1769C2', strokeWidth: 2, strokeDasharray: '5 7', strokeLinecap: 'round' as const, opacity: 0.55 }
  return (
    <svg viewBox="0 0 560 500" role="img" className="w-full" aria-label="Illustration: a server, containers and a cloud connected by a deployment pipeline">
      <defs>
        <filter id="soft" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#102A56" floodOpacity="0.14" /></filter>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#CFE6FF" /><stop offset="100%" stopColor="#EAF3FF" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="280" cy="300" rx="270" ry="200" fill="url(#glow)" />

      {/* platform */}
      <Box x={0} y={0} z={0} w={7} d={7} h={0.35} c={base} />

      {/* connectors on the platform */}
      <path d={`M${P(2.6, 3.4, 0.36)[0]} ${P(2.6, 3.4, 0.36)[1]} L${P(3.2, 3.4, 0.36)[0]} ${P(3.2, 3.4, 0.36)[1]} L${P(3.2, 2.2, 0.36)[0]} ${P(3.2, 2.2, 0.36)[1]}`} {...dash} />

      {/* server rack */}
      <Rack x={0.8} y={2.5} z={0.35} w={1.7} d={1.7} h={3.4} />

      {/* container cluster (back to front) */}
      <Container x={3.9} y={0.7} z={0.35} w={1.5} d={1.6} h={1.15} c={blue} />
      <Container x={3.9} y={0.7} z={1.5} w={1.6} d={1.6} h={1.15} c={navy} />
      <Container x={5.6} y={0.7} z={0.35} w={1.4} d={1.6} h={1.15} c={cyan} />
      <Container x={3.9} y={2.5} z={0.35} w={1.6} d={1.6} h={1.15} c={cyan} />
      <Container x={5.6} y={2.5} z={0.35} w={1.4} d={1.6} h={1.15} c={blue} />

      {/* cloud */}
      <g filter="url(#soft)" transform="translate(-118 -22) scale(1.25)">
        <path d="M300 110a28 28 0 0 1 4-55 40 40 0 0 1 76 8 24 24 0 0 1 2 47z" fill="#fff" stroke="#BBD6F5" strokeWidth="2" />
      </g>
      <path d={`M${P(1.65, 3.35, 3.8)[0]} ${P(1.65, 3.35, 3.8)[1]} C 260 120, 250 100, 262 92`} {...dash} />

      {/* labels */}
      <Chip x={86} y={236} label="Jenkins" />
      <Chip x={492} y={300} label="Docker" />
      <Chip x={470} y={398} label="Kubernetes" />
      <Chip x={420} y={60} label="AWS" />
      <Chip x={110} y={120} label="GitHub" />
    </svg>
  )
}
