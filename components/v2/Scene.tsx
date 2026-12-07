// The backdrop: stars over a dusk skyline with a temple tower, a water tank, a dome and office blocks.
export function Scene() {
  return (
    <>
      <div className="stars" aria-hidden="true" style={{ position: 'fixed', inset: '0 0 50% 0', pointerEvents: 'none', zIndex: 0 }} />
      <svg className="skyline" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, width: '100%', height: '34vh', pointerEvents: 'none', zIndex: 0 }}>
        <defs>
          <linearGradient id="sk-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2f86" /><stop offset="1" stopColor="#3a2470" /></linearGradient>
          <linearGradient id="sk-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24174f" /><stop offset="1" stopColor="#170f38" /></linearGradient>
        </defs>
        <path fill="url(#sk-far)" d="M0 300V190h40v-30h30v40h40v-70h50v60h30v-20h40v50h30V120h20l10-30 10 30h20v100h40v-50h60v60h30v-90h50v70h40v-30h30v50h50V140h40v70h30v-40h50v60h40v-80h60v90h40v-40h40v50h40v-60h40v60h40v120z" />
        <g fill="url(#sk-near)">
          <path d="M0 300V230h60v-40h50v50h40V200h70v100z" />
          {/* temple tower */}
          <path d="M240 300V250h20v-20h10v-25h8v-25h6v-20h6l6-14 6 14h6v20h6v25h8v25h10v20h20v50z" />
          {/* water tank */}
          <path d="M380 300V235h6v-50h-18v-25h56v25h-18v50h6v65z" />
          {/* office blocks */}
          <path d="M440 300V170h70v130zM520 300V210h50v90zM580 300V140h80v160z" />
          {/* dome */}
          <path d="M690 300V245h12a38 38 0 0 1 76 0h12v55zM736 207v-14h4v14z" />
          <path d="M800 300V190h60v110zM870 300V225h40v75zM920 300V160h70v140zM1000 300V215h60v85zM1070 300V180h50v120zM1130 300V235h70v65z" />
        </g>
        <g fill="#ffd277" opacity=".75">
          {[[455, 190], [475, 210], [495, 230], [595, 160], [615, 180], [635, 160], [595, 220], [635, 240], [815, 210], [835, 240], [935, 180], [955, 200], [975, 240], [1085, 200], [1100, 240], [530, 230], [545, 260]].map(([x, y], i) => <rect key={i} x={x} y={y} width="6" height="8" rx="1" />)}
        </g>
      </svg>
    </>
  );
}
