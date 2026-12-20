/**
 * Official Formula 1 Media, Team Livery & Country Flag Resolver
 *
 * Resolves realistic studio driver portraits (via FastF1 HeadshotUrl & media.formula1.com),
 * side-profile F1 car studio renders, crisp SVG/PNG country flags (flagcdn.com),
 * and atmospheric Grand Prix hero photography — with local `/images/...` overrides
 * and clean non-cartoon fallbacks.
 */

export const TEAM_META = {
  redbull: {
    name: 'Red Bull Racing',
    slug2024: 'redbullracing',
    slug2025: 'redbullracing',
    color: '#3671C6',
    accent: '#4F8BFF',
    gradient: 'linear-gradient(135deg, rgba(22, 43, 88, 0.92) 0%, rgba(13, 17, 28, 0.96) 72%)',
  },
  mclaren: {
    name: 'McLaren',
    slug2024: 'mclaren',
    slug2025: 'mclaren',
    color: '#FF8000',
    accent: '#FF982E',
    gradient: 'linear-gradient(135deg, rgba(102, 48, 4, 0.92) 0%, rgba(16, 15, 22, 0.96) 72%)',
  },
  ferrari: {
    name: 'Ferrari',
    slug2024: 'ferrari',
    slug2025: 'ferrari',
    color: '#E80020',
    accent: '#FF2842',
    gradient: 'linear-gradient(135deg, rgba(96, 8, 20, 0.92) 0%, rgba(16, 14, 20, 0.96) 72%)',
  },
  mercedes: {
    name: 'Mercedes',
    slug2024: 'mercedes',
    slug2025: 'mercedes',
    color: '#27F4D2',
    accent: '#27F4D2',
    gradient: 'linear-gradient(135deg, rgba(10, 68, 62, 0.90) 0%, rgba(13, 17, 24, 0.96) 72%)',
  },
  astonmartin: {
    name: 'Aston Martin',
    slug2024: 'astonmartin',
    slug2025: 'astonmartin',
    color: '#229971',
    accent: '#2EC492',
    gradient: 'linear-gradient(135deg, rgba(10, 62, 46, 0.92) 0%, rgba(13, 17, 24, 0.96) 72%)',
  },
  alpine: {
    name: 'Alpine',
    slug2024: 'alpine',
    slug2025: 'alpine',
    color: '#0093CC',
    accent: '#33B5E8',
    gradient: 'linear-gradient(135deg, rgba(8, 54, 84, 0.92) 0%, rgba(14, 16, 26, 0.96) 72%)',
  },
  williams: {
    name: 'Williams',
    slug2024: 'williams',
    slug2025: 'williams',
    color: '#64C4FF',
    accent: '#7FD0FF',
    gradient: 'linear-gradient(135deg, rgba(14, 52, 92, 0.92) 0%, rgba(13, 16, 26, 0.96) 72%)',
  },
  rb: {
    name: 'Racing Bulls',
    slug2024: 'rb',
    slug2025: 'racingbulls',
    color: '#6692FF',
    accent: '#82A6FF',
    gradient: 'linear-gradient(135deg, rgba(24, 42, 98, 0.92) 0%, rgba(13, 16, 26, 0.96) 72%)',
  },
  sauber: {
    name: 'Kick Sauber',
    slug2024: 'kicksauber',
    slug2025: 'kicksauber',
    color: '#52E252',
    accent: '#6BF06B',
    gradient: 'linear-gradient(135deg, rgba(16, 66, 22, 0.90) 0%, rgba(13, 17, 22, 0.96) 72%)',
  },
  haas: {
    name: 'Haas F1 Team',
    slug2024: 'haasf1team',
    slug2025: 'haasf1team',
    color: '#B6BABD',
    accent: '#E5E7EB',
    gradient: 'linear-gradient(135deg, rgba(54, 56, 66, 0.92) 0%, rgba(15, 16, 22, 0.96) 72%)',
  },
};

export function resolveTeamMeta(teamName = '') {
  const t = String(teamName || '').toLowerCase();
  if (t.includes('red bull')) return TEAM_META.redbull;
  if (t.includes('mclaren')) return TEAM_META.mclaren;
  if (t.includes('ferrari')) return TEAM_META.ferrari;
  if (t.includes('mercedes')) return TEAM_META.mercedes;
  if (t.includes('aston')) return TEAM_META.astonmartin;
  if (t.includes('alpine')) return TEAM_META.alpine;
  if (t.includes('williams')) return TEAM_META.williams;
  if (t.includes('racing bulls') || t === 'rb' || t.includes('rb f1') || t.includes('alphatauri')) return TEAM_META.rb;
  if (t.includes('sauber') || t.includes('alfa') || t.includes('audi')) return TEAM_META.sauber;
  if (t.includes('haas')) return TEAM_META.haas;
  return {
    name: teamName || 'Formula 1',
    slug2024: 'redbullracing',
    slug2025: 'redbullracing',
    color: '#E10600',
    accent: '#FF2A1F',
    gradient: 'linear-gradient(135deg, rgba(72, 12, 14, 0.92) 0%, rgba(14, 15, 22, 0.96) 72%)',
  };
}

export const DRIVER_DIRECTORY = {
  VER: { id: 'maxver01', fom: 'M/MAXVER01_Max_Verstappen/maxver01', number: 1, name: 'Max Verstappen', team: 'Red Bull Racing', country: 'nl' },
  NOR: { id: 'lannor01', fom: 'L/LANNOR01_Lando_Norris/lannor01', number: 4, name: 'Lando Norris', team: 'McLaren', country: 'gb' },
  LEC: { id: 'chalec01', fom: 'C/CHALEC01_Charles_Leclerc/chalec01', number: 16, name: 'Charles Leclerc', team: 'Ferrari', country: 'mc' },
  PIA: { id: 'oscpia01', fom: 'O/OSCPIA01_Oscar_Piastri/oscpia01', number: 81, name: 'Oscar Piastri', team: 'McLaren', country: 'au' },
  SAI: { id: 'carsai01', fom: 'C/CARSAI01_Carlos_Sainz/carsai01', number: 55, name: 'Carlos Sainz', team: 'Williams', country: 'es' },
  HAM: { id: 'lewham01', fom: 'L/LEWHAM01_Lewis_Hamilton/lewham01', number: 44, name: 'Lewis Hamilton', team: 'Ferrari', country: 'gb' },
  RUS: { id: 'georus01', fom: 'G/GEORUS01_George_Russell/georus01', number: 63, name: 'George Russell', team: 'Mercedes', country: 'gb' },
  PER: { id: 'serper01', fom: 'S/SERPER01_Sergio_Perez/serper01', number: 11, name: 'Sergio Perez', team: 'Red Bull Racing', country: 'mx' },
  ALO: { id: 'feralo01', fom: 'F/FERALO01_Fernando_Alonso/feralo01', number: 14, name: 'Fernando Alonso', team: 'Aston Martin', country: 'es' },
  STR: { id: 'lanstr01', fom: 'L/LANSTR01_Lance_Stroll/lanstr01', number: 18, name: 'Lance Stroll', team: 'Aston Martin', country: 'ca' },
  GAS: { id: 'piegas01', fom: 'P/PIEGAS01_Pierre_Gasly/piegas01', number: 10, name: 'Pierre Gasly', team: 'Alpine', country: 'fr' },
  OCO: { id: 'estoco01', fom: 'E/ESTOCO01_Esteban_Ocon/estoco01', number: 31, name: 'Esteban Ocon', team: 'Haas F1 Team', country: 'fr' },
  ALB: { id: 'alealb01', fom: 'A/ALEALB01_Alexander_Albon/alealb01', number: 23, name: 'Alexander Albon', team: 'Williams', country: 'th' },
  TSU: { id: 'yuktsu01', fom: 'Y/YUKTSU01_Yuki_Tsunoda/yuktsu01', number: 22, name: 'Yuki Tsunoda', team: 'Racing Bulls', country: 'jp' },
  LAW: { id: 'lialaw01', fom: 'L/LIALAW01_Liam_Lawson/lialaw01', number: 30, name: 'Liam Lawson', team: 'Racing Bulls', country: 'nz' },
  HUL: { id: 'nichul01', fom: 'N/NICHUL01_Nico_Hulkenberg/nichul01', number: 27, name: 'Nico Hulkenberg', team: 'Kick Sauber', country: 'de' },
  MAG: { id: 'kevmag01', fom: 'K/KEVMAG01_Kevin_Magnussen/kevmag01', number: 20, name: 'Kevin Magnussen', team: 'Haas F1 Team', country: 'dk' },
  BEA: { id: 'olibea01', fom: 'O/OLIBEA01_Oliver_Bearman/olibea01', number: 87, name: 'Oliver Bearman', team: 'Haas F1 Team', country: 'gb' },
  COL: { id: 'fracol01', fom: 'F/FRACOL01_Franco_Colapinto/fracol01', number: 43, name: 'Franco Colapinto', team: 'Williams', country: 'ar' },
  BOT: { id: 'valbot01', fom: 'V/VALBOT01_Valtteri_Bottas/valbot01', number: 77, name: 'Valtteri Bottas', team: 'Kick Sauber', country: 'fi' },
  ZHO: { id: 'guazho01', fom: 'G/GUAZHO01_Guanyu_Zhou/guazho01', number: 24, name: 'Zhou Guanyu', team: 'Kick Sauber', country: 'cn' },
  RIC: { id: 'danric01', fom: 'D/DANRIC01_Daniel_Ricciardo/danric01', number: 3, name: 'Daniel Ricciardo', team: 'Racing Bulls', country: 'au' },
  SAR: { id: 'logsar01', fom: 'L/LOGSAR01_Logan_Sargeant/logsar01', number: 2, name: 'Logan Sargeant', team: 'Williams', country: 'us' },
  ANT: { id: 'andant01', fom: 'A/ANDANT01_Andrea_Kimi_Antonelli/andant01', number: 12, name: 'Kimi Antonelli', team: 'Mercedes', country: 'it' },
  DOO: { id: 'jacdoo01', fom: 'J/JACDOO01_Jack_Doohan/jacdoo01', number: 7, name: 'Jack Doohan', team: 'Alpine', country: 'au' },
  BOR: { id: 'gabbor01', fom: 'G/GABBOR01_Gabriel_Bortoleto/gabbor01', number: 5, name: 'Gabriel Bortoleto', team: 'Kick Sauber', country: 'br' },
  HAD: { id: 'isahad01', fom: 'I/ISAHAD01_Isack_Hadjar/isahad01', number: 6, name: 'Isack Hadjar', team: 'Racing Bulls', country: 'fr' },
};

export function getDriverPortraitCandidates({ code, headshotUrl, team, year = 2024 }) {
  const upper = String(code || '').toUpperCase().trim();
  const meta = DRIVER_DIRECTORY[upper];
  const teamMeta = resolveTeamMeta(team || meta?.team || '');
  const urls = [];

  // 1. Local override if user placed custom studio portraits in public/images/drivers/
  if (upper) {
    // Kept after live CDN unless explicitly present, so we don't trigger unnecessary 404s first
  }

  // 2. Direct FastF1 official HeadshotUrl from Formula 1 timing API
  if (headshotUrl && String(headshotUrl).startsWith('http')) {
    urls.push(String(headshotUrl).replace('.transform/1col/', '.transform/2col/'));
  }

  // 3. Official Formula 1 Cloudinary / DAM studio portraits
  if (meta?.id) {
    const slug25 = teamMeta.slug2025;
    const slug24 = teamMeta.slug2024;
    const targetYear = Number(year) >= 2025 ? 2025 : 2024;
    const primarySlug = targetYear >= 2025 ? slug25 : slug24;
    urls.push(
      `https://media.formula1.com/image/upload/c_fill,w_400,g_north/q_auto/v1740000000/common/f1/${targetYear}/${primarySlug}/${meta.id}/${targetYear}${primarySlug}${meta.id}right.webp`
    );
    if (meta.fom) {
      urls.push(
        `https://media.formula1.com/image/upload/f_auto,c_limit,q_auto,w_320/content/dam/fom-website/drivers/${meta.fom}.png`
      );
      urls.push(
        `https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/${meta.fom}.png.transform/2col/image.png`
      );
    }
  }

  if (upper) {
    urls.push(`/images/drivers/${upper}.png`);
  }

  return [...new Set(urls)];
}

export function getCarRenderCandidates(teamName, year = 2024) {
  const meta = resolveTeamMeta(teamName);
  const y = Number(year) >= 2025 ? 2025 : 2024;
  const primarySlug = y >= 2025 ? meta.slug2025 : meta.slug2024;

  return [
    `https://media.formula1.com/image/upload/c_lfill,w_800/q_auto/v1740000000/common/f1/${y}/${primarySlug}/${y}${primarySlug}carright.webp`,
    `https://media.formula1.com/image/upload/c_lfill,w_800/q_auto/v1740000000/common/f1/2025/${meta.slug2025}/2025${meta.slug2025}carright.webp`,
    `https://media.formula1.com/image/upload/c_lfill,w_800/q_auto/v1740000000/common/f1/2024/${meta.slug2024}/2024${meta.slug2024}carright.webp`,
    `/images/cars/${primarySlug}.webp`,
  ];
}

const COUNTRY_ISO_MAP = [
  ['bahrain', 'bh'],
  ['sakhir', 'bh'],
  ['saudi', 'sa'],
  ['jeddah', 'sa'],
  ['australia', 'au'],
  ['australian', 'au'],
  ['melbourne', 'au'],
  ['japan', 'jp'],
  ['japanese', 'jp'],
  ['suzuka', 'jp'],
  ['china', 'cn'],
  ['chinese', 'cn'],
  ['shanghai', 'cn'],
  ['miami', 'us'],
  ['united states', 'us'],
  ['austin', 'us'],
  ['las vegas', 'us'],
  ['american', 'us'],
  ['usa', 'us'],
  ['italia', 'it'],
  ['italy', 'it'],
  ['italian', 'it'],
  ['emilia', 'it'],
  ['imola', 'it'],
  ['monza', 'it'],
  ['monaco', 'mc'],
  ['monegasque', 'mc'],
  ['canada', 'ca'],
  ['canadian', 'ca'],
  ['montreal', 'ca'],
  ['spain', 'es'],
  ['spanish', 'es'],
  ['españa', 'es'],
  ['barcelona', 'es'],
  ['austria', 'at'],
  ['austrian', 'at'],
  ['spielberg', 'at'],
  ['great britain', 'gb'],
  ['british', 'gb'],
  ['united kingdom', 'gb'],
  ['silverstone', 'gb'],
  ['hungary', 'hu'],
  ['hungarian', 'hu'],
  ['budapest', 'hu'],
  ['belgium', 'be'],
  ['belgian', 'be'],
  ['spa', 'be'],
  ['netherlands', 'nl'],
  ['dutch', 'nl'],
  ['zandvoort', 'nl'],
  ['azerbaijan', 'az'],
  ['baku', 'az'],
  ['singapore', 'sg'],
  ['mexico', 'mx'],
  ['mexican', 'mx'],
  ['méxico', 'mx'],
  ['brazil', 'br'],
  ['brazilian', 'br'],
  ['são paulo', 'br'],
  ['sao paulo', 'br'],
  ['interlagos', 'br'],
  ['qatar', 'qa'],
  ['lusail', 'qa'],
  ['abu dhabi', 'ae'],
  ['united arab emirates', 'ae'],
  ['french', 'fr'],
  ['france', 'fr'],
  ['german', 'de'],
  ['germany', 'de'],
  ['finnish', 'fi'],
  ['finland', 'fi'],
  ['danish', 'dk'],
  ['denmark', 'dk'],
  ['thai', 'th'],
  ['thailand', 'th'],
  ['new zealand', 'nz'],
  ['argentine', 'ar'],
  ['argentina', 'ar'],
  ['swiss', 'ch'],
  ['switzerland', 'ch'],
  ['india', 'in'],
  ['indian', 'in'],
  ['ireland', 'ie'],
  ['portugal', 'pt'],
  ['poland', 'pl'],
  ['sweden', 'se'],
  ['norway', 'no'],
  ['south africa', 'za'],
  ['south korea', 'kr'],
  ['korea', 'kr'],
  ['malaysia', 'my'],
  ['indonesia', 'id'],
  ['philippines', 'ph'],
  ['turkey', 'tr'],
  ['colombia', 'co'],
];

export function getCountryIso(text = '') {
  const low = String(text || '').toLowerCase();
  if (!low) return null;
  for (const [needle, iso] of COUNTRY_ISO_MAP) {
    if (low.includes(needle)) return iso;
  }
  return null;
}

export function getFlagUrl(text = '') {
  const iso = getCountryIso(text);
  return iso ? `https://flagcdn.com/w80/${iso}.png` : null;
}

// Verified high-resolution Formula 1 photography (Wikimedia Commons CC-BY-SA) + local overrides
export const HERO_BACKDROPS = {
  replay: [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/2024_Austrian_Grand_Prix_%2853835390737%29.jpg/1920px-2024_Austrian_Grand_Prix_%2853835390737%29.jpg',
    '/images/circuits/hero-replay.jpg',
  ],
  telemetry: [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Max_Verstappen_2023_Austria_FP1_%28cropped%29.jpg/1920px-Max_Verstappen_2023_Austria_FP1_%28cropped%29.jpg',
    '/images/circuits/hero-telemetry.jpg',
  ],
  standings: [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/2023_British_Grand_Prix_%2853040472409%29.jpg/1920px-2023_British_Grand_Prix_%2853040472409%29.jpg',
    '/images/circuits/hero-standings.jpg',
  ],
};

export function cleanEventTitle(rawEvent = '') {
  if (!rawEvent) return 'Grand Prix';
  return String(rawEvent)
    .replace(/^FORMULA\s*1\s+/i, '')
    .replace(/\s+20\d{2}$/i, '')
    .trim();
}
