// Larga o bastante para monitores ultralargos; a animação desloca duas ondas completas (120).
const WAVE = `M-1000 0q15-9 30 0${'t30 0'.repeat(84)}`;

function Hut({ x, y, roof }: { x: number; y: number; roof: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-19-24h38V2q-19 5-38 0z" fill="#fff8e7" />
      <path d="M8-24h11V2l-11 2z" fill="#ead9b4" />
      <path d="M-25-23L-2-46q3-2 6 0l21 23z" fill={roof} stroke={roof} strokeWidth="5" strokeLinejoin="round" />
      <path d="M-9 3v-13a6 6 0 0 1 12 0V4z" fill="#2b3a42" />
    </g>
  );
}

function Palm({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" strokeLinecap="round">
      <path d="M0 0q-3-26 6-48" stroke="#9a6b43" strokeWidth="6" />
      <path d="M6-48q-16-12-27 3M6-48q-9-20-24-15M6-48q14-15 27-1M6-48q7-20 22-17M6-48q3 10 13 14" stroke="#467e48" strokeWidth="7" />
    </g>
  );
}

/** Ilustração de abertura; o mapa do jogo será desenhado pelo PixiJS. */
export function VillageScene({ banner = false }: { banner?: boolean }) {
  return (
    <svg className="absolute inset-0 size-full overflow-visible" viewBox={banner ? '0 235 400 320' : '0 0 400 800'} aria-hidden="true">
      {/* A cena cabe inteira na tela; céu e mar transbordam para preencher qualquer proporção. */}
      <rect x="-1000" y="-1000" width="2400" height="1340" fill="#fbe3bd" />
      <rect x="-1000" y="339" width="2400" height="1500" fill="#1f7a8c" />
      <circle cx="306" cy="268" r="34" fill="#fff8e7" />
      <path d="M-1000 340V322q500-26 1040-4 60-24 116 2 120-14 244 4 500-20 1000 0v16z" fill="#a9cfc0" />

      <ellipse cx="200" cy="470" rx="182" ry="58" fill="#7fd1c7" />
      <ellipse cx="200" cy="456" rx="158" ry="44" fill="#f4e1b5" />
      <path d="M62 448q10-44 62-56 34-26 82-16 60-2 88 32 34 10 40 38-130 34-272 2z" fill="#5e9c59" />
      <path d="M118 396q40-28 88-20 44 0 72 22-80 24-160-2z" fill="#74b06b" />

      <Palm x={92} y={440} />
      <Palm x={306} y={436} />
      <Hut x={150} y={432} roof="#e8745a" />
      <Hut x={208} y={418} roof="#d9985a" />
      <Hut x={258} y={440} roof="#e8745a" />
      <g fill="#fff8e7">
        <circle className="smoke" cx="222" cy="366" r="6" />
        <circle className="smoke smoke-late" cx="222" cy="366" r="6" />
      </g>

      <path d="M196 482l22-6 26 50-20 6z" fill="#b98552" />
      <path d="M202 494l22-6M208 507l22-6M215 519l22-6" stroke="#8a5d38" strokeWidth="2" />
      <g className="boat">
        <path d="M112 524h56q-6 20-28 20t-28-20z" fill="#e8745a" />
        <path d="M139 522v-46l25 38z" fill="#fff8e7" />
        <path d="M137 524v-52" stroke="#8a5d38" strokeWidth="3" />
      </g>

      <g fill="none" stroke="#7fd1c7" strokeWidth="3" strokeLinecap="round" opacity="0.55">
        {[560, 610, 670, 740].map((y, i) => (
          <g key={y} transform={`translate(${-i * 17} ${y})`}>
            <path className={i % 2 ? 'wave wave-slow' : 'wave'} d={WAVE} strokeDasharray="42 18" />
          </g>
        ))}
      </g>
    </svg>
  );
}
