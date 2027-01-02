/*
 * Where things are in a city: the eight districts round the campus, at their real compass bearing, with the lakes and the
 * river between them. The campus is the middle of the map; a district that is far away in life is a little further out
 * here. It is a board drawn for the game from the positions of the places, not a copy of anybody's map.
 *
 * Pure numbers, no three.js, so the tests can check them: city-map.ts draws what this file says.
 * A city that is not in PLACES keeps the plain streets of game-ui.ts.
 *
 * To add a city: its campus, then its districts in the order of lib/engine/turf-cities.ts (clockwise from the east).
 */
import { LINE, PITCH, TILE } from '../engine/campus-grid.ts';
export type Style = 'mid' | 'old' | 'glass' | 'hill' | 'green';
type LatLon = [number, number];
/** A neighbourhood inside a district: a name at its own place, sometimes built differently from the streets round it. */
type Hood = [string, LatLon, Style?];
type Place = { n: string; at: LatLon; style: Style; mark: string; hoods: Hood[] };
type City = {
  /** where the campus stands */
  hq: LatLon;
  d: Place[];
  /** only where `d` is not in the order of the fight (turf-cities.ts, which saved companies count on): the place each of `d` has there */
  slot?: number[];
  /** name, where, how big across, how long for its width */
  lakes: [string, LatLon, number, number][];
  /** points along it; a third number moves one further from the campus, past a landmark */
  river?: [number, number, number?][];
  /** where the coast runs, seen from the campus: [between which districts (2.5 is halfway from the third to the fourth), how
      far past their landmarks]. It is read clockwise; everything outside it is water */
  sea?: [number, number][];
  /** a river told the same way as the coast, for one that has to find its way between the districts */
  stream?: [number, number][];
  /** the monument the city is known for: the district it stands in, or its own place */
  lm: { d?: number; at?: LatLon; by?: [number, number] };
};
export const PLACES: Record<string, City> = {
  Hyderabad: {
    hq: [17.405, 78.445],
    d: [
      { n: 'Uppal', at: [17.405, 78.559], style: 'mid', mark: 'stadium', hoods: [['Habsiguda', [17.4177, 78.543]], ['Nagole', [17.376, 78.561]]] },
      { n: 'Dilsukhnagar', at: [17.369, 78.526], style: 'mid', mark: 'market', hoods: [['LB Nagar', [17.3457, 78.5522]], ['Malakpet', [17.3747, 78.4985]]] },
      { n: 'Charminar', at: [17.3616, 78.4747], style: 'old', mark: '', hoods: [['Falaknuma', [17.33, 78.474]], ['Afzal Gunj', [17.3732, 78.4766]]] },
      { n: 'Mehdipatnam', at: [17.395, 78.44], style: 'mid', mark: 'fort', hoods: [['Tolichowki', [17.399, 78.415]], ['Attapur', [17.366, 78.429]]] },
      { n: 'Gachibowli', at: [17.4401, 78.3489], style: 'glass', mark: 'campus', hoods: [['Financial District', [17.4146, 78.34], 'glass'], ['Nanakramguda', [17.419, 78.356], 'glass'], ['Manikonda', [17.401, 78.378], 'mid'], ['Kokapet', [17.396, 78.329], 'glass']] },
      { n: 'Madhapur', at: [17.4483, 78.3915], style: 'glass', mark: 'cyber', hoods: [['HITEC City', [17.4435, 78.3772], 'glass'], ['Kondapur', [17.469, 78.357], 'mid'], ['Kukatpally', [17.4948, 78.3996], 'mid']] },
      { n: 'Banjara Hills', at: [17.4156, 78.4347], style: 'hill', mark: 'villa', hoods: [['Jubilee Hills', [17.4326, 78.4071], 'hill'], ['Ameerpet', [17.4375, 78.4483], 'mid']] },
      { n: 'Secunderabad', at: [17.4399, 78.4983], style: 'mid', mark: 'clock', hoods: [['Begumpet', [17.4447, 78.4664]], ['Tarnaka', [17.4284, 78.5383]], ['Alwal', [17.5, 78.51]]] },
    ],
    lakes: [
      ['Hussain Sagar', [17.4239, 78.4738], 6.4, 0.8],
      ['Durgam Cheruvu', [17.43, 78.389], 3, 1.5],
      ['Mir Alam Tank', [17.35, 78.437], 3.4, 1.2],
      ['Osman Sagar', [17.377, 78.3], 6, 1.3],
    ],
    river: [[17.343, 78.33], [17.366, 78.385, 14], [17.374, 78.43, 18], [17.376, 78.475], [17.373, 78.505], [17.386, 78.54], [17.388, 78.64]],
    lm: { d: 2 },
  },
  Bengaluru: {
    hq: [12.965, 77.605],
    d: [
      { n: 'Whitefield', at: [12.9698, 77.75], style: 'glass', mark: 'campus', hoods: [['Marathahalli', [12.9592, 77.6974], 'mid'], ['KR Puram', [13.0075, 77.6959], 'mid']] },
      { n: 'Koramangala', at: [12.9352, 77.6245], style: 'mid', mark: 'offices', hoods: [['HSR Layout', [12.9116, 77.6474]], ['BTM Layout', [12.9166, 77.6101]]] },
      { n: 'Electronic City', at: [12.8452, 77.6602], style: 'glass', mark: 'cyber', hoods: [['Bommanahalli', [12.903, 77.6242], 'mid'], ['Sarjapur Road', [12.9, 77.69], 'glass']] },
      { n: 'Jayanagar', at: [12.9299, 77.5826], style: 'green', mark: 'glasshouse', hoods: [['JP Nagar', [12.9063, 77.5857]], ['Banashankari', [12.9255, 77.5468]], ['Basavanagudi', [12.9422, 77.5738], 'old']] },
      { n: 'Rajajinagar', at: [12.9916, 77.5554], style: 'mid', mark: 'temple', hoods: [['Vijayanagar', [12.9719, 77.535]], ['Peenya', [13.0285, 77.5197]]] },
      { n: 'Malleshwaram', at: [13.0035, 77.571], style: 'old', mark: 'market', hoods: [['Yeshwanthpur', [13.023, 77.554], 'mid'], ['Sadashivanagar', [13.007, 77.58], 'green']] },
      { n: 'Hebbal', at: [13.0358, 77.597], style: 'mid', mark: 'flyover', hoods: [['Yelahanka', [13.1007, 77.5963]], ['Manyata Park', [13.045, 77.62], 'glass']] },
      { n: 'Indiranagar', at: [12.9719, 77.6412], style: 'green', mark: 'cafes', hoods: [['Domlur', [12.961, 77.6387]], ['Banaswadi', [13.014, 77.651], 'mid']] },
    ],
    lakes: [
      ['Ulsoor Lake', [12.983, 77.62], 3.6, 1.1],
      ['Bellandur Lake', [12.9366, 77.67], 6, 0.6],
      ['Varthur Lake', [12.943, 77.737], 4.4, 0.8],
      ['Hebbal Lake', [13.0455, 77.586], 3.2, 1],
      ['Sankey Tank', [13.0093, 77.5745], 2.6, 1.3],
    ],
    lm: { at: [12.9796, 77.5907] },
  },
  Mumbai: {
    hq: [19.068, 72.872],
    d: [
      { n: 'Navi Mumbai', at: [19.033, 73.0297], style: 'glass', mark: 'offices', hoods: [['Vashi', [19.0771, 72.9986], 'mid'], ['Belapur', [19.0235, 73.0405], 'glass'], ['Airoli', [19.159, 72.9986], 'mid']] },
      { n: 'Chembur', at: [19.0522, 72.9005], style: 'mid', mark: 'factory', hoods: [['Ghatkopar', [19.0858, 72.9081]], ['Trombay', [19.0, 72.92]]] },
      { n: 'Colaba', at: [18.9067, 72.8147], style: 'old', mark: '', hoods: [['Fort', [18.935, 72.8355]], ['Nariman Point', [18.9256, 72.8242], 'glass'], ['Marine Drive', [18.9432, 72.8231], 'mid']] },
      { n: 'Lower Parel', at: [18.9977, 72.8306], style: 'glass', mark: 'campus', hoods: [['Worli', [19.0176, 72.8172], 'glass'], ['Sewri', [19.0, 72.856], 'mid']] },
      { n: 'Dadar', at: [19.0178, 72.8478], style: 'mid', mark: 'market', hoods: [['Matunga', [19.0276, 72.8504]], ['Mahim', [19.0354, 72.84]]] },
      { n: 'Bandra', at: [19.0596, 72.8295], style: 'green', mark: 'sealink', hoods: [['BKC', [19.0674, 72.8685], 'glass'], ['Khar', [19.0718, 72.8361]], ['Juhu', [19.1075, 72.8263], 'mid']] },
      { n: 'Andheri', at: [19.1197, 72.8464], style: 'mid', mark: 'cyber', hoods: [['Goregaon', [19.1663, 72.8526]], ['Versova', [19.1351, 72.8146]], ['Borivali', [19.2307, 72.8567]]] },
      { n: 'Powai', at: [19.1176, 72.906], style: 'green', mark: 'campus', hoods: [['Mulund', [19.1726, 72.9425], 'mid'], ['Vikhroli', [19.1106, 72.9285], 'glass']] },
    ],
    /* down the coast in life: Bandra, Dadar, Lower Parel, and Colaba at the southern tip */
    slot: [0, 1, 3, 2, 4, 5, 6, 7],
    lakes: [['Powai Lake', [19.127, 72.905], 4, 0.6], ['Vihar Lake', [19.152, 72.91], 4.4, 1.2]],
    stream: [[7.52, 30], [7.55, 12], [7.7, -7], [8, -15], [8.36, -9], [8.5, 4], [8.58, 26]],
    sea: [[0.5, 26], [0.6, 12], [0.8, 10], [1.1, 11], [1.45, 9], [1.8, 12], [2.1, 12], [2.5, 11], [2.8, 11], [3.2, 11], [3.55, 1], [3.9, 11], [4.3, 11], [4.55, 1], [4.8, 11], [5.2, 11], [5.7, 12], [6.1, 14], [6.35, 24]],
    lm: { d: 2 },
  },
  'Delhi NCR': {
    hq: [28.595, 77.19],
    d: [
      { n: 'Noida', at: [28.57, 77.32], style: 'glass', mark: 'cyber', hoods: [['Sector 62', [28.627, 77.365], 'glass'], ['Mayur Vihar', [28.6043, 77.2895], 'mid'], ['Greater Noida', [28.4744, 77.504], 'mid']] },
      { n: 'Lajpat Nagar', at: [28.5677, 77.2433], style: 'mid', mark: 'market', hoods: [['Nehru Place', [28.5494, 77.2529], 'glass'], ['Okhla', [28.5358, 77.2764], 'mid']] },
      { n: 'Saket', at: [28.5245, 77.2066], style: 'green', mark: 'minar', hoods: [['Hauz Khas', [28.5494, 77.2001], 'old'], ['Mehrauli', [28.5153, 77.1784], 'old'], ['Vasant Kunj', [28.529, 77.154]]] },
      { n: 'Gurugram', at: [28.4595, 77.0266], style: 'glass', mark: 'campus', hoods: [['Cyber City', [28.4949, 77.0887], 'glass'], ['Golf Course Road', [28.4418, 77.1], 'glass'], ['Manesar', [28.3515, 76.9428], 'mid']] },
      { n: 'Dwarka', at: [28.5921, 77.046], style: 'mid', mark: 'offices', hoods: [['Janakpuri', [28.6219, 77.0878]], ['Palam', [28.589, 77.0857]]] },
      { n: 'Rohini', at: [28.7495, 77.0565], style: 'mid', mark: 'stadium', hoods: [['Pitampura', [28.699, 77.1384]], ['Punjabi Bagh', [28.6742, 77.1311], 'green']] },
      { n: 'Karol Bagh', at: [28.6514, 77.1907], style: 'old', mark: 'clock', hoods: [['Civil Lines', [28.6814, 77.2228], 'green'], ['Rajendra Place', [28.6425, 77.178], 'mid']] },
      { n: 'Connaught Place', at: [28.6315, 77.2167], style: 'mid', mark: 'circle', hoods: [['Chandni Chowk', [28.6506, 77.2303], 'old'], ['Laxmi Nagar', [28.6304, 77.2773]]] },
    ],
    lakes: [['Hauz Khas Lake', [28.553, 77.194], 2.6, 1.2], ['Najafgarh Lake', [28.5, 76.95], 4.6, 0.6]],
    stream: [[6.56, 30], [6.62, 14], [7, 10], [7.35, 8], [7.65, -3], [8, -12], [8.36, -6], [8.52, 6], [8.52, 30]],
    lm: { at: [28.6129, 77.2295] },
  },
  Pune: {
    hq: [18.525, 73.862],
    d: [
      { n: 'Kharadi', at: [18.5515, 73.9475], style: 'glass', mark: 'cyber', hoods: [['Viman Nagar', [18.5679, 73.9143], 'mid'], ['Wagholi', [18.58, 73.98], 'mid']] },
      { n: 'Hadapsar', at: [18.5089, 73.926], style: 'mid', mark: 'factory', hoods: [['Magarpatta', [18.515, 73.9271], 'glass'], ['Mundhwa', [18.5306, 73.93]]] },
      { n: 'Camp', at: [18.5122, 73.878], style: 'old', mark: 'clock', hoods: [['Swargate', [18.5018, 73.8636], 'mid'], ['Kondhwa', [18.4771, 73.8907], 'mid'], ['Katraj', [18.4529, 73.8652], 'hill']] },
      { n: 'Kothrud', at: [18.5074, 73.8077], style: 'green', mark: 'villa', hoods: [['Deccan', [18.517, 73.8412], 'old'], ['Warje', [18.4865, 73.7968], 'mid']] },
      { n: 'Baner', at: [18.559, 73.7868], style: 'mid', mark: 'cafes', hoods: [['Aundh', [18.558, 73.8075], 'green'], ['Bavdhan', [18.5147, 73.7785], 'green']] },
      { n: 'Hinjawadi', at: [18.5913, 73.7389], style: 'glass', mark: 'campus', hoods: [['Wakad', [18.5987, 73.7688], 'mid'], ['Balewadi', [18.576, 73.7693], 'glass']] },
      { n: 'Pimpri', at: [18.6298, 73.7997], style: 'mid', mark: 'factory', hoods: [['Chinchwad', [18.6446, 73.7643]], ['Nigdi', [18.6519, 73.7707]], ['Bhosari', [18.6298, 73.8478]]] },
      { n: 'Koregaon Park', at: [18.5362, 73.8939], style: 'green', mark: 'glasshouse', hoods: [['Kalyani Nagar', [18.5463, 73.9033]], ['Yerawada', [18.5529, 73.8796], 'mid']] },
    ],
    lakes: [['Pashan Lake', [18.535, 73.786], 3.2, 0.8], ['Khadakwasla', [18.44, 73.765], 5.6, 0.7]],
    stream: [[5.5, 30], [5.54, 10], [5.75, -6], [6.1, -12], [6.6, -8], [7, -8], [7.5, -6], [8, -11], [8.36, -6], [8.5, 6], [8.5, 30]],
    lm: { at: [18.5195, 73.8553] },
  },
  Chennai: {
    hq: [13.03, 80.218],
    d: [
      { n: 'Mylapore', at: [13.0339, 80.2676], style: 'old', mark: 'temple', hoods: [['Royapettah', [13.054, 80.2641]], ['Santhome', [13.0318, 80.2782]]] },
      { n: 'Adyar', at: [13.0067, 80.2571], style: 'green', mark: 'campus', hoods: [['Besant Nagar', [13.0003, 80.2667]], ['Thiruvanmiyur', [12.983, 80.2594], 'mid']] },
      { n: 'Velachery', at: [12.9792, 80.2206], style: 'mid', mark: 'offices', hoods: [['OMR', [12.95, 80.24], 'glass'], ['Tambaram', [12.9249, 80.1]], ['Pallikaranai', [12.9349, 80.2137]]] },
      { n: 'Guindy', at: [13.0082, 80.2126], style: 'mid', mark: 'factory', hoods: [['Alandur', [12.9975, 80.2006]], ['Ekkatuthangal', [13.0222, 80.2015], 'glass']] },
      { n: 'Porur', at: [13.0374, 80.1575], style: 'mid', mark: 'cyber', hoods: [['Vadapalani', [13.05, 80.2121]], ['Valasaravakkam', [13.0403, 80.1723]]] },
      { n: 'Anna Nagar', at: [13.0852, 80.2101], style: 'green', mark: 'flyover', hoods: [['Ambattur', [13.1143, 80.1548], 'mid'], ['Koyambedu', [13.0694, 80.1948], 'mid']] },
      { n: 'Perambur', at: [13.1143, 80.2329], style: 'mid', mark: 'clock', hoods: [['Kolathur', [13.124, 80.2121]], ['Tondiarpet', [13.126, 80.289], 'old']] },
      { n: 'T Nagar', at: [13.0418, 80.2341], style: 'mid', mark: 'market', hoods: [['Nungambakkam', [13.0569, 80.2425], 'green'], ['Egmore', [13.0732, 80.2609], 'old'], ['George Town', [13.0939, 80.2867], 'old']] },
    ],
    lakes: [['Porur Lake', [13.035, 80.15], 3.6, 1.2], ['Pallikaranai Marsh', [12.945, 80.215], 4.4, 0.8], ['Chetpet Lake', [13.0716, 80.243], 2.6, 1]],
    sea: [[6.35, 24], [6.6, 13], [7, 13], [7.5, 11], [8, 10], [8.5, 10], [9, 10], [9.4, 12], [9.7, 14], [9.95, 24]],
    lm: { by: [7.52, -3] },
  },
};
export const hasMap = (city: any) => typeof city === 'string' && Object.hasOwn(PLACES, city);

export type P2 = [number, number];
export type Site = Place & { x: number; z: number; a: number };
export type Spot = { n: string; x: number; z: number; i: number; style?: Style };
export type Lake = { n: string; x: number; z: number; r: number; p: P2[] };
export type Layout = { sites: Site[]; hoods: Spot[]; /** each district's ground, before the campus is cut out */ cells: P2[][]; rim: P2[]; lakes: Lake[]; river: P2[]; /** the water beyond the coast, out past the edge of the picture */ sea: P2[]; lm: P2 };
/** The nearest a district's landmark comes to the campus: outside the corner of the largest one. */
export const NEAR = 55;
const FAR = 22,
  APART = (34 * Math.PI) / 180;
const TAU = Math.PI * 2;
/* a wobble that depends only on the place, so two neighbours share one border */
export const wob = (x: number, z: number) => Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.21 - 0.7) + 0.5 * Math.sin((x + z) * 0.39);

const made: Record<string, Layout> = {};
export function layout(city: string): Layout | null {
  if (!hasMap(city)) return null;
  if (made[city]) return made[city];
  const C = PLACES[city],
    k = Math.cos((C.hq[0] * Math.PI) / 180),
    raw = ([la, lo]: LatLon): P2 => [(lo - C.hq[1]) * k, -(la - C.hq[0])],
    far = Math.max(...C.d.map((d) => Math.hypot(...raw(d.at)))),
    out = (l: number, from: number) => from + FAR * Math.pow(Math.min(1.35, l / far), 0.7),
    put = (p: LatLon, from: number): P2 => {
      const [x, z] = raw(p),
        l = Math.hypot(x, z) || 1e-9,
        r = out(l, from);
      return [(x / l) * r, (z / l) * r];
    };
  /* real bearings, opened up just enough that no two districts stand in the same direction */
  const a = C.d.map((d) => Math.atan2(raw(d.at)[1], raw(d.at)[0]));
  for (let i = 1; i < a.length; i++) while (a[i] < a[i - 1] - Math.PI / 2) a[i] += TAU;
  for (let n = 0; n < 400; n++)
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length,
        gap = a[j] + (j ? 0 : TAU) - a[i];
      if (gap < APART) {
        a[i] -= (APART - gap) / 2;
        a[j] += (APART - gap) / 2;
      }
    }
  const sites: Site[] = C.d.map((d, i) => {
    const r = out(Math.hypot(...raw(d.at)), NEAR);
    return { ...d, a: a[i], x: Math.cos(a[i]) * r, z: Math.sin(a[i]) * r };
  });
  const rim: P2[] = Array.from({ length: 72 }, (_, i) => {
    const t = (i / 72) * TAU,
      x = Math.cos(t),
      z = Math.sin(t),
      /* the edge of town follows the districts, smoothly */
      w = sites.map((s) => Math.exp(-(Math.acos(Math.max(-1, Math.min(1, Math.cos(t - s.a)))) ** 2) * 5)),
      r = sites.reduce((m, s, j) => m + Math.hypot(s.x, s.z) * w[j], 0) / w.reduce((m, v) => m + v, 0) + 17 + Math.sin(t * 5 + 1) * 1.6;
    return [x * r, z * r];
  });
  const cells = sites.map((s, i) => sites.reduce((poly, o, j) => (j === i ? poly : clip(poly, [s.x, s.z], [o.x, o.z], 0.9)), rim));
  /* the coast, from district to district, and the open water behind it */
  const sea: P2[] = [];
  const spot = (v: number, more: number): P2 => {
    const j = Math.floor(v), f = v - j, p = a[j % 8] + (j > 7 ? TAU : 0), q = a[(j + 1) % 8] + (j + 1 > 7 ? TAU : 0),
      l = Math.hypot(sites[j % 8].x, sites[j % 8].z) * (1 - f) + Math.hypot(sites[(j + 1) % 8].x, sites[(j + 1) % 8].z) * f, t = p + (q - p) * f;
    return [Math.cos(t) * (l + more), Math.sin(t) * (l + more)];
  };
  if (C.sea) {
    sea.push(...smooth(C.sea.map(([v, more]) => spot(v, more))));
    const from = Math.atan2(sea[0][1], sea[0][0]);
    let to = Math.atan2(sea[sea.length - 1][1], sea[sea.length - 1][0]);
    while (to < from) to += TAU;
    /* past the edge of town the shore goes on to the horizon, never in a straight line */
    const shore = (t: number, r0: number): P2[] => Array.from({ length: 26 }, (_, i) => { const r = r0 + 9 + i * 13, w = t + (Math.sin(i * 0.9 + t * 5) * 5 + Math.sin(i * 0.37) * 9) / r; return [Math.cos(w) * r, Math.sin(w) * r]; }),
      end = sea[sea.length - 1], begin = sea[0];
    sea.push(...shore(to, Math.hypot(...end)));
    sea.unshift(...shore(from, Math.hypot(...begin)).reverse());
    for (let i = 24; i >= 0; i--) sea.push([Math.cos(from + ((to - from) * i) / 24) * 420, Math.sin(from + ((to - from) * i) / 24) * 420]);
  }
  /** how far inland a point is; 0 and less is in the sea */
  const dry = (x: number, z: number) => (sea.length ? (inside(sea, x, z) ? -1 : 1) * nearLine(sea, x, z, true) : 99);
  const lakes = C.lakes.map(([n, at, r, long]) => {
    let [x, z] = put(at, NEAR - 6);
    /* clear of the landmarks and of the largest campus */
    for (let t = 0; t < 60; t++) {
      for (const s of sites) {
        const dx = x - s.x,
          dz = z - s.z,
          l = Math.hypot(dx, dz) || 1,
          need = r / Math.sqrt(Math.min(long, 1 / long)) + 7;
        if (l < need) {
          x += (dx / l) * 0.4;
          z += (dz / l) * 0.4;
        }
      }
      const h = Math.max(Math.abs(x), Math.abs(z)),
        least = NEAR - 12 + r;
      if (h < least) {
        x *= least / h;
        z *= least / h;
      }
    }
    const p: P2[] = Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * TAU,
        q = r * (1 + 0.13 * Math.sin(t * 2 + x) + 0.09 * Math.sin(t * 3 + z));
      return [x + (Math.cos(t) * q) / Math.sqrt(long), z + Math.sin(t) * q * Math.sqrt(long)];
    });
    return { n, x, z, r, p };
  });
  const river = C.stream ? smooth(C.stream.map(([v, more]) => spot(v, more))) : C.river ? smooth(C.river.map(([la, lo, more]) => put([la, lo], NEAR - 6.5 + (more || 0)))) : [];
  /* a neighbourhood lies the way it does in life from the middle of its district, inside the district, clear of the water
     and of the names beside it */
  const hoods: Spot[] = [];
  C.d.forEach((d, i) => {
    const s = sites[i],
      [ox, oz] = raw(d.at),
      turn = s.a - Math.atan2(oz, ox);
    for (const [n, at, style] of d.hoods) {
      const [x, z] = raw(at),
        t = Math.atan2(z - oz, x - ox) + turn;
      let best: Spot | null = null,
        score = 1e9;
      for (let e = 0; e < 40; e++)
        for (const l of [11, 13, 15, 17, 19, 9]) {
          const w = t + ((e % 2 ? 1 : -1) * Math.ceil(e / 2) * TAU) / 40,
            q = { n, i, style, x: s.x + Math.cos(w) * l, z: s.z + Math.sin(w) * l };
          if (!inside(cells[i], q.x, q.z) || nearLine(cells[i], q.x, q.z, true) < 2.4 || Math.max(Math.abs(q.x), Math.abs(q.z)) < NEAR - 12 || dry(q.x, q.z) < 2 || (river.length && nearLine(river, q.x, q.z) < 3.4)) continue;
          const crowd = [...hoods, ...lakes.map((k) => ({ x: k.x, z: k.z }))].reduce((m, o) => m + Math.max(0, 9 - Math.hypot(o.x - q.x, o.z - q.z)), 0),
            c = Math.ceil(e / 2) + crowd * 3 + Math.abs(l - 14) * 0.2;
          if (c < score) [best, score] = [q, c];
        }
      if (best) hoods.push(best);
    }
  });
  const lm: P2 = C.lm.by ? spot(...C.lm.by) : C.lm.d != null ? [sites[C.lm.d].x, sites[C.lm.d].z] : put(C.lm.at!, NEAR - 5);
  /* handed over in the order of the fight */
  const to = C.slot || C.d.map((_, i) => i),
    back = <T,>(l: T[]) => to.map((_, i) => l[to.indexOf(i)]);
  return (made[city] = { sites: back(sites), hoods: hoods.map((h) => ({ ...h, i: to[h.i] })), cells: back(cells), rim, lakes, river, sea, lm });
}

/* ---- plane geometry ---- */
/** The part of a convex shape on a's side of the middle between a and b, less a gap: the avenue between two districts. */
function clip(poly: P2[], a: P2, b: P2, gap: number): P2[] {
  const nx = b[0] - a[0],
    nz = b[1] - a[1],
    l = Math.hypot(nx, nz);
  return cut(poly, nx / l, nz / l, (a[0] * nx + a[1] * nz) / l + l / 2 - gap);
}
/** The part of a shape where x·nx + z·nz is at most `d`. */
export function cut(poly: P2[], nx: number, nz: number, d: number): P2[] {
  const out: P2[] = [],
    f = (p: P2) => p[0] * nx + p[1] * nz - d;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length],
      u = f(p),
      v = f(q);
    if (u <= 0) out.push(p);
    if (u < 0 !== v < 0 && u !== v) out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
  });
  return out;
}
/** What is left of a shape round a square of half-width h: up to four pieces. */
export function around(poly: P2[], h: number): P2[][] {
  const mid = cut(cut(poly, 1, 0, h), -1, 0, h);
  return [cut(poly, -1, 0, -h), cut(poly, 1, 0, -h), cut(mid, 0, 1, -h), cut(mid, 0, -1, -h)].filter((p) => p.length > 2);
}
export function inside(p: P2[], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
export function nearLine(line: P2[], x: number, z: number, closed = false): number {
  let m = 1e9;
  for (let i = closed ? 0 : 1; i < line.length; i++) {
    const a = line[(i + line.length - 1) % line.length],
      b = line[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  }
  return m;
}
function smooth(p: P2[]): P2[] {
  for (let n = 0; n < 3; n++)
    p = p.flatMap((a, i): P2[] => {
      const b = p[i + 1];
      if (!b) return [a];
      const q: P2 = [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
        r: P2 = [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75];
      return i ? [q, r] : [a, q, r];
    });
  return p;
}
/** Which district a point is in: an index in the order of turf-cities.ts. */
export function districtAt(L: Layout, x: number, z: number): number {
  let best = 0,
    d = 1e9;
  L.sites.forEach((s, i) => {
    const l = Math.hypot(s.x - x, s.z - z);
    if (l < d) [best, d] = [i, l];
  });
  return best;
}

/* ---- houses ---- */
export type House = { x: number; z: number; w: number; d: number; floors: number; i: number; style: Style; /** 0 to 1: the roof is yours when this is under your share */ t: number; k: number; /** over the avenue from the campus, where a loud roof would be all you see */ by?: boolean };
export type Tree = { x: number; z: number; s: number; k: number };
const STEP: Record<Style, number> = { old: 3.5, mid: 4.1, green: 4.4, hill: 4.9, glass: 5.3 },
  LEAF: Record<Style, number> = { old: 0.06, mid: 0.17, green: 0.4, hill: 0.42, glass: 0.3 };
export const WIDE = 1.9;
/** Everything that stands between a campus whose street is `R` out and the edge of town. The same house is always the same,
    so a campus that grows only takes the ones in its way. `keep` are plots left empty. */
/** The streets round the campus that belong to its own district: a square with soft corners, a little way out past the wall on
    every side, so the campus stands inside the district and not between eight of them. */
export function lot(R: number, more = 0): P2[] {
  const h = R + town(R) + more;
  return Array.from({ length: 48 }, (_, i): P2 => {
    const t = (i / 48) * TAU, x = Math.cos(t), z = Math.sin(t), r = h / Math.pow(Math.abs(x) ** 8 + Math.abs(z) ** 8, 1 / 8);
    return [x * r, z * r];
  });
}
const LOT = 11;
/** How far the town's own street grid goes on past the avenue of a campus whose avenue is `R` out. */
export const town = (R: number) => Math.min(LOT, NEAR - 11 - R);
/** `home`: the district the campus stands in, or -1. Houses on its streets round the campus are built as the rest of it is. */
export function houses(L: Layout, R: number, keep: [number, number, number][] = [], home = -1): { homes: House[]; trees: Tree[]; /** the middle of each plot of the street grid that is built on, from the middle of its block */ paved: [number, number, number, number][] } {
  const mine = home >= 0 ? lot(R) : null;
  const homes: House[] = [],
    trees: Tree[] = [];
  L.sites.forEach((s, i) => {
    const cell = L.cells[i],
      step = STEP[s.style],
      xs = cell.map((p) => p[0]),
      zs = cell.map((p) => p[1]);
    let n = 131 * (i + 3);
    const rnd = () => (n = (n * 9301 + 49297) % 233280) / 233280;
    for (let gx = Math.floor(Math.min(...xs) / step); gx * step < Math.max(...xs); gx++)
      for (let gz = Math.floor(Math.min(...zs) / step); gz * step < Math.max(...zs); gz++) {
        const x = gx * step + (rnd() - 0.5) * 0.7,
          z = gz * step + (rnd() - 0.5) * 0.7,
          leaf = rnd(),
          t = rnd(),
          tall = rnd(),
          k = Math.floor(rnd() * 1000),
          square = Math.max(Math.abs(x), Math.abs(z)),
          w = step * 0.72;
        /* round the campus the town stands in blocks, below */
        if (mine && inside(mine, x, z)) continue;
        if (square < R + 2.6 + w / 2 || !inside(cell, x, z) || nearLine(cell, x, z, true) < w / 2 + 0.5) continue;
        if (Math.hypot(x - s.x, z - s.z) < 7.4 || Math.hypot(x - L.lm[0], z - L.lm[1]) < 7.6) continue;
        if (keep.some(([a, b, c]) => Math.hypot(x - a, z - b) < c)) continue;
        if (L.lakes.some((l) => inside(l.p, x, z) || nearLine(l.p, x, z, true) < w / 2 + 1)) continue;
        if (L.sea.length && (inside(L.sea, x, z) || nearLine(L.sea, x, z, true) < w / 2 + 1.6)) continue;
        if (L.river.length && nearLine(L.river, x, z) < WIDE + w / 2 + 0.8) continue;
        if (leaf < LEAF[s.style]) {
          trees.push({ x, z, s: 0.8 + tall * 0.6, k });
          continue;
        }
        const at = mine && inside(mine, x, z) ? home : i;
        /* the lane round the home streets is left clear */
        if (mine && Math.abs(nearLine(mine, x, z, true)) < w / 2 + 0.5 && i !== home) continue;
        const own = L.hoods.find((o) => o.i === at && o.style && Math.hypot(o.x - x, o.z - z) < 7),
          style = own?.style || L.sites[at].style;
        /* towers stand back from the campus, so nothing hides what the player built */
        const back = 1 + Math.floor((square - R) / 4.5),
          floors = style === 'glass' ? (tall < 0.45 ? 4 + Math.floor(tall * 15) : 1 + Math.floor(tall * 2.4)) : style === 'old' ? 1 + Math.floor(tall * 1.7) : style === 'mid' ? 1 + Math.floor(tall * 3.6) : 1 + Math.floor(tall * 2);
        homes.push({ x, z, w, d: step * (0.62 + (k % 10) * 0.012), floors: Math.min(floors, back), i: at, style, t, k });
      }
  });
  const paved: [number, number, number, number][] = [];
  if (mine) {
    /* the same grid of streets as the campus, and the same four plots to a block: one house on each, or a little park */
    const style = L.sites[home].style, n = Math.ceil((R + LOT) / LINE) + 1, wet = (x: number, z: number, r: number) => L.lakes.some((l) => inside(l.p, x, z) || nearLine(l.p, x, z, true) < r) || (L.sea.length > 0 && (inside(L.sea, x, z) || nearLine(L.sea, x, z, true) < r + 0.6)) || (L.river.length > 0 && nearLine(L.river, x, z) < WIDE + r);
    for (let bx = -n; bx <= n; bx++) for (let bz = -n; bz <= n; bz++) {
      if (bx % 2 || bz % 2) continue;
      let h = (bx * 7349 + bz * 9151 + home * 131 + 100003) % 233280;
      const rnd = () => (h = (h * 9301 + 49297) % 233280) / 233280, park = rnd() < 0.16;
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
        const x = bx * LINE + (dx * PITCH) / 2, z = bz * LINE + (dz * PITCH) / 2, t = rnd(), tall = rnd(), k = Math.floor(rnd() * 1000), square = Math.max(Math.abs(x), Math.abs(z)), w = TILE - 0.12;
        if (square < R + 1.7 + w / 2 || !inside(mine, x, z) || nearLine(mine, x, z, true) < w / 2 + 0.2 || keep.some(([a, b, c]) => Math.hypot(x - a, z - b) < c) || wet(x, z, w / 2 + 1)) continue;
        if (Math.hypot(x - L.sites[home].x, z - L.sites[home].z) < 7.4 || Math.hypot(x - L.lm[0], z - L.lm[1]) < 7.6) continue;
        paved.push([bx * LINE, bz * LINE, dx, dz]);
        if (park || (style === 'green' && tall < 0.25)) { trees.push({ x, z, s: 0.75 + tall * 0.5, k }); continue; }
        /* low beside the avenue, taller a street further back, so nothing hides what the player built */
        const back = square < R + 5 ? 1 + Math.round(tall) : 2 + Math.floor((square - R - 5) / 3), floors = 1 + Math.floor(tall * (style === 'glass' ? 6 : style === 'old' || style === 'hill' ? 2.4 : 4));
        homes.push({ x, z, w, d: TILE - 0.12 - (k % 10) * 0.03, floors: Math.min(floors, back), i: home, style, t, k, by: true });
      }
    }
  }
  return { homes, trees, paved };
}

/** The view from far away: how the board is turned and tilted when it opens. */
export const VIEW = { yaw: 0.22, pitch: 0.92, x: -6, z: 12, near: 222, far: 580 };
export type Name = { n: string; w: number; h: number; x: number; y: number; z: number };
/** Where a name is seen: across and down the screen, and how much larger it is for being nearer. */
export const seen = (o: { x: number; y: number; z: number }) => {
  const x = o.x - VIEW.x, z = o.z - VIEW.z, u = x * Math.cos(VIEW.yaw) - z * Math.sin(VIEW.yaw), t = x * Math.sin(VIEW.yaw) + z * Math.cos(VIEW.yaw),
    s = VIEW.near / (VIEW.near - t * Math.cos(VIEW.pitch) - o.y * Math.sin(VIEW.pitch));
  return { u: u * s, v: (t * Math.sin(VIEW.pitch) - o.y * Math.cos(VIEW.pitch)) * s, s };
};
/** How far two names run into each other, across and down. Both above zero: one covers the other. */
export const over = (a: Name, b: Name) => {
  const p = seen(a), q = seen(b);
  return { du: (a.w * p.s + b.w * q.s) / 2 - Math.abs(p.u - q.u), dv: (a.h * p.s + b.h * q.s) / 2 - Math.abs(p.v - q.v), left: p.u < q.u, up: p.v < q.v };
};
/** Moves the small names off each other and off the big ones, by as little as it takes, so all of them can be read. */
export function settle(small: Name[], big: Name[]): Name[] {
  const out = small.map((o) => ({ ...o }));
  for (let r = 0; r < 320; r++) {
    let moved = false;
    out.forEach((a, i) => {
      for (const b of [...big, ...out.slice(0, i)]) {
        const o = over(a, b);
        if (o.du <= 0 || o.dv <= 0) continue;
        moved = true;
        const fixed = big.includes(b), k = fixed ? 1 : 0.5, side = o.du < o.dv * 0.8 && r < 90, up = r < 90 ? o.up : r < 200 && !fixed ? o.up : false, by = (side ? o.du : o.dv) + 0.05,
          du = side ? (o.left ? -by : by) : 0, /* two names that keep pushing it back and forth: from then on it only goes down, where there is room */
          dg = side ? 0 : (up ? -by : by) / Math.sin(VIEW.pitch);
        const go = (t: Name, f: number) => { t.x += (du * Math.cos(VIEW.yaw) + dg * Math.sin(VIEW.yaw)) * f; t.z += (dg * Math.cos(VIEW.yaw) - du * Math.sin(VIEW.yaw)) * f; };
        go(a, k);
        if (!fixed) go(b, -k);
      }
    });
    if (!moved) break;
  }
  return out;
}
/** About how wide a name is when its letters are drawn `h` high (city-map.ts measures the real one). */
export const nameWidth = (n: string, h: number, pad = 0) => n.length * h * 0.33 + pad;
/** How far back the camera stands to see the whole board, by the shape of the screen: a tall phone has to stand further back. */
export const standBack = (aspect: number) => Math.min(VIEW.far, Math.max(VIEW.near, (NEAR + 41) / (0.344 * Math.max(0.3, aspect))));
