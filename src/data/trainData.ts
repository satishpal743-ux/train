export type TrainClassCode = 'SL' | '3A' | '2A' | '1A' | 'CC';
export type ViewMode = 'sea' | 'train' | 'coach' | 'inside' | 'form' | 'ticket';
export type HourKey = 'morning' | 'sunset' | 'blue' | 'night';
export type BerthKind = 'Lower' | 'Middle' | 'Upper' | 'Side lower' | 'Side upper' | 'Window' | 'Aisle';
export type Gender = 'Female' | 'Male' | 'Other';

export interface ClassSpec {
  code: TrainClassCode;
  name: string;
  shortName: string;
  baseFare: number;
  reservationFee: number;
  gst: number;
  totalFare: number;
  totalBerths: number;
  bays: number;
  berthsPerBay: number;
}

export const CLASS_SPECS: Record<TrainClassCode, ClassSpec> = {
  SL: {
    code: 'SL',
    name: 'Sleeper',
    shortName: 'Sleeper',
    baseFare: 375,
    reservationFee: 20,
    gst: 20,
    totalFare: 415,
    totalBerths: 72,
    bays: 9,
    berthsPerBay: 8,
  },
  '3A': {
    code: '3A',
    name: 'AC 3 Tier',
    shortName: '3 Tier',
    baseFare: 1025,
    reservationFee: 40,
    gst: 53,
    totalFare: 1118,
    totalBerths: 72,
    bays: 9,
    berthsPerBay: 8,
  },
  '2A': {
    code: '2A',
    name: 'AC 2 Tier',
    shortName: '2 Tier',
    baseFare: 1470,
    reservationFee: 50,
    gst: 76,
    totalFare: 1596,
    totalBerths: 48,
    bays: 8,
    berthsPerBay: 6,
  },
  '1A': {
    code: '1A',
    name: 'AC First',
    shortName: 'First Class',
    baseFare: 2495,
    reservationFee: 60,
    gst: 128,
    totalFare: 2683,
    totalBerths: 24,
    bays: 6,
    berthsPerBay: 4,
  },
  CC: {
    code: 'CC',
    name: 'Chair Car',
    shortName: 'Chair Car',
    baseFare: 840,
    reservationFee: 40,
    gst: 44,
    totalFare: 924,
    totalBerths: 75,
    bays: 15,
    berthsPerBay: 5,
  },
};

export const CLASS_ORDER: TrainClassCode[] = ['SL', '3A', '2A', '1A', 'CC'];

export interface TrainSchedule {
  id: string;
  number: string;
  name: string;
  hourKey: HourKey;
  hourValue: number; // 0 = morning, 1 = sunset, 2 = blue, 3 = night
  departs: string;
  arrives: string;
  arrivesNextDay: boolean;
  bridgeTime: string;
  /** Optional class override status when a class is full on this train */
  fullOverrides: Partial<Record<TrainClassCode, { status: 'RAC' | 'WL'; count: number }>>;
}

export const TRAINS: TrainSchedule[] = [
  {
    id: 'morning',
    number: 'TL 101',
    name: 'Morning',
    hourKey: 'morning',
    hourValue: 0,
    departs: '22:40',
    arrives: '10:50',
    arrivesNextDay: true,
    bridgeTime: '10:20',
    fullOverrides: {},
  },
  {
    id: 'sunset',
    number: 'TL 102',
    name: 'Sunset',
    hourKey: 'sunset',
    hourValue: 1,
    departs: '05:45',
    arrives: '17:55',
    arrivesNextDay: false,
    bridgeTime: '17:25',
    fullOverrides: {
      '1A': { status: 'RAC', count: 2 },
    },
  },
  {
    id: 'blue',
    number: 'TL 103',
    name: 'Blue hour',
    hourKey: 'blue',
    hourValue: 2,
    departs: '07:10',
    arrives: '19:20',
    arrivesNextDay: false,
    bridgeTime: '18:50',
    fullOverrides: {
      '1A': { status: 'WL', count: 3 },
      '2A': { status: 'RAC', count: 4 },
    },
  },
  {
    id: 'night',
    number: 'TL 104',
    name: 'Night',
    hourKey: 'night',
    hourValue: 3,
    departs: '10:00',
    arrives: '22:10',
    arrivesNextDay: false,
    bridgeTime: '21:40',
    fullOverrides: {
      SL: { status: 'RAC', count: 7 },
    },
  },
];

export interface CoachDefinition {
  id: string;
  label: string;
  classCode: TrainClassCode | 'PC' | 'V1';
  bookable: boolean;
  /** Index along rake from rear (left, -X) to engine (right, +X) */
  rakeIndex: number;
  /** Exact target free counts on the morning train matching screenshot 05 & 06 */
  morningFree: number;
}

export const COACH_DEFS: CoachDefinition[] = [
  { id: 'V1', label: 'V1', classCode: 'V1', bookable: false, rakeIndex: 0, morningFree: 0 },
  { id: 'C1', label: 'C1', classCode: 'CC', bookable: true, rakeIndex: 1, morningFree: 23 },
  { id: 'H1', label: 'H1', classCode: '1A', bookable: true, rakeIndex: 2, morningFree: 3 },
  { id: 'A1', label: 'A1', classCode: '2A', bookable: true, rakeIndex: 3, morningFree: 22 },
  { id: 'B3', label: 'B3', classCode: '3A', bookable: true, rakeIndex: 4, morningFree: 7 },
  { id: 'B2', label: 'B2', classCode: '3A', bookable: true, rakeIndex: 5, morningFree: 28 },
  { id: 'B1', label: 'B1', classCode: '3A', bookable: true, rakeIndex: 6, morningFree: 31 },
  { id: 'PC', label: 'PC', classCode: 'PC', bookable: false, rakeIndex: 7, morningFree: 0 },
  { id: 'S4', label: 'S4', classCode: 'SL', bookable: true, rakeIndex: 8, morningFree: 8 },
  { id: 'S3', label: 'S3', classCode: 'SL', bookable: true, rakeIndex: 9, morningFree: 9 },
  { id: 'S2', label: 'S2', classCode: 'SL', bookable: true, rakeIndex: 10, morningFree: 17 },
  { id: 'S1', label: 'S1', classCode: 'SL', bookable: true, rakeIndex: 11, morningFree: 8 },
];

export const COACH_PITCH = 21.65; // center-to-center spacing along X
export const COACH_LENGTH = 20.5;
export const COACH_WIDTH = 3.22;
export const COACH_FLOOR_Y = 1.48; // above rail top (y = 0)
export const COACH_ROOF_Y = 4.22;
export const LOCO_X = 64.5; // Engine parked cleanly at +X front

/** X center coordinate of a coach inside the train group */
export function getCoachX(rakeIndex: number): number {
  const s1X = LOCO_X - 20.2; // S1 right behind locomotive
  return s1X - (11 - rakeIndex) * COACH_PITCH;
}

export interface BerthInfo {
  number: number;
  kind: BerthKind;
  shortCode: string; // LB, MB, UB, SL, SU, WS, MS, AS
  bayIndex: number; // 0-based bay/cabin/row
  /** Local coordinates inside coach group: x along length, y height above rail top, z across width (+Z near viewer/sea, -Z far sea) */
  localX: number;
  localY: number;
  localZ: number;
  /** Facing direction for seating/sleeping pillows (+1 faces +X, -1 faces -X) */
  facingX: number;
  isSide: boolean;
  isLowerPriority: boolean;
}

/** Deterministic PRNG for repeatable coach availability */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildCoachBerths(classCode: TrainClassCode): BerthInfo[] {
  const berths: BerthInfo[] = [];
  const innerLen = COACH_LENGTH - 3.6; // ~16.9m usable saloon between end vestibules
  const startX = -innerLen / 2;

  if (classCode === 'SL' || classCode === '3A') {
    const bays = 9;
    const bayLen = innerLen / bays;
    for (let b = 0; b < bays; b++) {
      const bx0 = startX + b * bayLen;
      const leftX = bx0 + 0.34;
      const rightX = bx0 + bayLen - 0.34;
      const mainZ = -0.58; // far sea side transverse bays
      const sideZ = 1.12; // near sea side longitudinal berths

      const makeTrans = (num: number, kind: BerthKind, code: string, sideRight: boolean, tierY: number) => ({
        number: num,
        kind,
        shortCode: code,
        bayIndex: b,
        localX: sideRight ? rightX : leftX,
        localY: tierY,
        localZ: mainZ,
        facingX: sideRight ? -1 : 1,
        isSide: false,
        isLowerPriority: kind === 'Lower',
      });

      const base = b * 8;
      berths.push(makeTrans(base + 1, 'Lower', 'LB', false, COACH_FLOOR_Y + 0.44));
      berths.push(makeTrans(base + 2, 'Middle', 'MB', false, COACH_FLOOR_Y + 1.12));
      berths.push(makeTrans(base + 3, 'Upper', 'UB', false, COACH_FLOOR_Y + 1.78));
      berths.push(makeTrans(base + 4, 'Lower', 'LB', true, COACH_FLOOR_Y + 0.44));
      berths.push(makeTrans(base + 5, 'Middle', 'MB', true, COACH_FLOOR_Y + 1.12));
      berths.push(makeTrans(base + 6, 'Upper', 'UB', true, COACH_FLOOR_Y + 1.78));

      berths.push({
        number: base + 7,
        kind: 'Side lower',
        shortCode: 'SL',
        bayIndex: b,
        localX: bx0 + bayLen * 0.5,
        localY: COACH_FLOOR_Y + 0.44,
        localZ: sideZ,
        facingX: 1,
        isSide: true,
        isLowerPriority: true,
      });
      berths.push({
        number: base + 8,
        kind: 'Side upper',
        shortCode: 'SU',
        bayIndex: b,
        localX: bx0 + bayLen * 0.5,
        localY: COACH_FLOOR_Y + 1.66,
        localZ: sideZ,
        facingX: 1,
        isSide: true,
        isLowerPriority: false,
      });
    }
  } else if (classCode === '2A') {
    const bays = 8;
    const bayLen = innerLen / bays;
    for (let b = 0; b < bays; b++) {
      const bx0 = startX + b * bayLen;
      const leftX = bx0 + 0.38;
      const rightX = bx0 + bayLen - 0.38;
      const mainZ = -0.58;
      const sideZ = 1.12;
      const base = b * 6;

      berths.push({
        number: base + 1,
        kind: 'Lower',
        shortCode: 'LB',
        bayIndex: b,
        localX: leftX,
        localY: COACH_FLOOR_Y + 0.46,
        localZ: mainZ,
        facingX: 1,
        isSide: false,
        isLowerPriority: true,
      });
      berths.push({
        number: base + 2,
        kind: 'Upper',
        shortCode: 'UB',
        bayIndex: b,
        localX: leftX,
        localY: COACH_FLOOR_Y + 1.56,
        localZ: mainZ,
        facingX: 1,
        isSide: false,
        isLowerPriority: false,
      });
      berths.push({
        number: base + 3,
        kind: 'Lower',
        shortCode: 'LB',
        bayIndex: b,
        localX: rightX,
        localY: COACH_FLOOR_Y + 0.46,
        localZ: mainZ,
        facingX: -1,
        isSide: false,
        isLowerPriority: true,
      });
      berths.push({
        number: base + 4,
        kind: 'Upper',
        shortCode: 'UB',
        bayIndex: b,
        localX: rightX,
        localY: COACH_FLOOR_Y + 1.56,
        localZ: mainZ,
        facingX: -1,
        isSide: false,
        isLowerPriority: false,
      });
      berths.push({
        number: base + 5,
        kind: 'Side lower',
        shortCode: 'SL',
        bayIndex: b,
        localX: bx0 + bayLen * 0.5,
        localY: COACH_FLOOR_Y + 0.46,
        localZ: sideZ,
        facingX: 1,
        isSide: true,
        isLowerPriority: true,
      });
      berths.push({
        number: base + 6,
        kind: 'Side upper',
        shortCode: 'SU',
        bayIndex: b,
        localX: bx0 + bayLen * 0.5,
        localY: COACH_FLOOR_Y + 1.58,
        localZ: sideZ,
        facingX: 1,
        isSide: true,
        isLowerPriority: false,
      });
    }
  } else if (classCode === '1A') {
    // 6 wood-paneled cabins (A-F) of 4 berths each; odd = Lower, even = Upper
    const cabins = 6;
    const cabLen = innerLen / cabins;
    for (let c = 0; c < cabins; c++) {
      const cx0 = startX + c * cabLen;
      const leftX = cx0 + 0.48;
      const rightX = cx0 + cabLen - 0.48;
      const cabinZ = -0.34;
      const base = c * 4;

      berths.push({
        number: base + 1,
        kind: 'Lower',
        shortCode: 'LB',
        bayIndex: c,
        localX: leftX,
        localY: COACH_FLOOR_Y + 0.48,
        localZ: cabinZ,
        facingX: 1,
        isSide: false,
        isLowerPriority: true,
      });
      berths.push({
        number: base + 2,
        kind: 'Upper',
        shortCode: 'UB',
        bayIndex: c,
        localX: leftX,
        localY: COACH_FLOOR_Y + 1.58,
        localZ: cabinZ,
        facingX: 1,
        isSide: false,
        isLowerPriority: false,
      });
      berths.push({
        number: base + 3,
        kind: 'Lower',
        shortCode: 'LB',
        bayIndex: c,
        localX: rightX,
        localY: COACH_FLOOR_Y + 0.48,
        localZ: cabinZ,
        facingX: -1,
        isSide: false,
        isLowerPriority: true,
      });
      berths.push({
        number: base + 4,
        kind: 'Upper',
        shortCode: 'UB',
        bayIndex: c,
        localX: rightX,
        localY: COACH_FLOOR_Y + 1.58,
        localZ: cabinZ,
        facingX: -1,
        isSide: false,
        isLowerPriority: false,
      });
    }
  } else {
    // Chair Car (CC): 15 rows of 5 (3 on far side, aisle, 2 on near side)
    const rows = 15;
    const rowLen = innerLen / rows;
    const zPositions = [-1.14, -0.62, -0.1, 0.64, 1.16];
    const kinds: BerthKind[] = ['Window', 'Middle', 'Aisle', 'Aisle', 'Window'];
    const codes = ['WS', 'MS', 'AS', 'AS', 'WS'];
    for (let r = 0; r < rows; r++) {
      const rx = startX + r * rowLen + rowLen * 0.5;
      for (let s = 0; s < 5; s++) {
        berths.push({
          number: r * 5 + s + 1,
          kind: kinds[s],
          shortCode: codes[s],
          bayIndex: r,
          localX: rx,
          localY: COACH_FLOOR_Y + 0.46,
          localZ: zPositions[s],
          facingX: 1,
          isSide: s >= 3,
          isLowerPriority: s === 0 || s === 4,
        });
      }
    }
  }

  return berths;
}

const berthCache = new Map<TrainClassCode, BerthInfo[]>();
export function getCoachBerths(classCode: TrainClassCode): BerthInfo[] {
  let list = berthCache.get(classCode);
  if (!list) {
    list = buildCoachBerths(classCode);
    berthCache.set(classCode, list);
  }
  return list;
}

/** Generate taken-berth Sets for all coaches on a specific train + date */
export function generateAvailability(train: TrainSchedule, dateStr: string): Record<string, Set<number>> {
  const result: Record<string, Set<number>> = {};
  for (const coach of COACH_DEFS) {
    if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') {
      result[coach.id] = new Set();
      continue;
    }
    const berths = getCoachBerths(coach.classCode);
    const total = berths.length;

    const fullInfo = train.fullOverrides[coach.classCode];
    if (fullInfo) {
      // Every berth is taken when class is on RAC or WL
      result[coach.id] = new Set(berths.map((b) => b.number));
      continue;
    }

    // Target free count varies gently by train & date while keeping Morning crisp like screenshots
    let targetFree = coach.morningFree;
    if (train.id !== 'morning') {
      const rng0 = mulberry32(hashString(`${train.id}-${coach.id}-${dateStr}`));
      const factor = 0.65 + rng0() * 0.72;
      targetFree = Math.max(2, Math.min(total - 8, Math.round(coach.morningFree * factor)));
    }

    const freeSet = new Set<number>();
    const rng = mulberry32(hashString(`free-${train.id}-${coach.id}-${dateStr}`));

    // On morning train seed iconic hero berths so views look rich right away
    const preferredSeeds: Record<string, number[]> = {
      B1: [36, 31, 24, 25, 28, 35, 37, 38, 40, 41, 42, 43, 44, 45, 46, 48, 51, 53, 55, 57, 58, 60, 61, 64, 67, 72, 7, 12, 13, 22, 26],
      H1: [14, 12, 20],
      C1: [46, 35, 3, 8, 9, 11, 17, 22, 24, 29, 37, 47, 48, 51, 53, 54, 59, 60, 63, 64, 67, 69, 73, 74],
      A1: [22, 21, 17, 18, 19, 20, 23, 24, 29, 30, 11, 12, 13, 14, 7, 8, 5, 33, 35, 36, 41, 42],
      S2: [27, 25, 28, 31, 32, 33, 36, 39, 40, 17, 18, 22, 23, 47, 48, 55, 63],
    };

    if (train.id === 'morning' && preferredSeeds[coach.id]) {
      for (const n of preferredSeeds[coach.id]) {
        if (freeSet.size >= targetFree) break;
        if (n >= 1 && n <= total) freeSet.add(n);
      }
    }

    const candidates = berths.map((b) => b.number);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (const num of candidates) {
      if (freeSet.size >= targetFree) break;
      freeSet.add(num);
    }

    const taken = new Set<number>();
    for (const b of berths) {
      if (!freeSet.has(b.number)) taken.add(b.number);
    }
    result[coach.id] = taken;
  }
  return result;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatBayTitle(classCode: TrainClassCode, bayIndex: number): string {
  if (classCode === '1A') {
    const letters = 'ABCDEF';
    return `Cabin ${letters[bayIndex] ?? bayIndex + 1}`;
  }
  if (classCode === 'CC') {
    return 'Your row';
  }
  return `Bay ${bayIndex + 1}`;
}

export function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function defaultTravelDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function suggestBerths(
  coach: CoachDefinition,
  takenSet: Set<number>,
  count: number
): number[] {
  if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') return [];
  const berths = getCoachBerths(coach.classCode);
  const free = berths.filter((b) => !takenSet.has(b.number));
  if (free.length === 0) return [];

  // Score berths: prefer middle-of-coach bays, lower/window berths first, and contiguous bay grouping
  const midBay = (CLASS_SPECS[coach.classCode].bays - 1) / 2;
  const sorted = [...free].sort((a, b) => {
    const prefA = a.isLowerPriority ? 0 : a.kind === 'Side lower' ? 0.5 : a.kind === 'Upper' ? 1.5 : 1.0;
    const prefB = b.isLowerPriority ? 0 : b.kind === 'Side lower' ? 0.5 : b.kind === 'Upper' ? 1.5 : 1.0;
    const bayDistA = Math.abs(a.bayIndex - midBay) * 0.45;
    const bayDistB = Math.abs(b.bayIndex - midBay) * 0.45;
    return prefA + bayDistA - (prefB + bayDistB);
  });

  if (count === 1) {
    return [sorted[0].number];
  }

  // Try to cluster near the best berth's bay
  const anchor = sorted[0];
  const byProximity = [...free].sort((a, b) => {
    const da = Math.abs(a.bayIndex - anchor.bayIndex) * 10 + Math.abs(a.number - anchor.number);
    const db = Math.abs(b.bayIndex - anchor.bayIndex) * 10 + Math.abs(b.number - anchor.number);
    return da - db;
  });

  return byProximity.slice(0, count).map((b) => b.number).sort((a, b) => a - b);
}

export function findFreeLowerBerth(
  coach: CoachDefinition,
  takenSet: Set<number>,
  selected: number[]
): BerthInfo | null {
  if (!coach.bookable || coach.classCode === 'PC' || coach.classCode === 'V1') return null;
  const berths = getCoachBerths(coach.classCode);
  return (
    berths.find(
      (b) =>
        (b.kind === 'Lower' || b.kind === 'Side lower' || b.kind === 'Window') &&
        !takenSet.has(b.number) &&
        !selected.includes(b.number)
    ) ?? null
  );
}

export function generatePNR(): string {
  const part1 = 410 + Math.floor(Math.random() * 88);
  const part2 = String(Math.floor(1000000 + Math.random() * 8999999));
  return `${part1}-${part2}`;
}
