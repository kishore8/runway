/*
 * The campus. Every building costs money up front, takes weeks to finish, and costs rent and running money each
 * month. Desks decide how many people you can employ; chain buildings add capacity for the business.
 * Costs are Bengaluru 2025-26: coworking ₹8,000-12,000 a desk; office fit-out ₹3,500-5,000 a sq ft at about
 * 100 sq ft a seat; dark store set-up ₹30-50 lakh; a small commercial roaster and fit-out ₹40-60 lakh.
 */
export type BuildingId = 'home' | 'cafe' | 'house' | 'cowork' | 'office' | 'darkstore' | 'roastery' | 'kitchen' | 'studio' | 'factory' | 'satellite' | 'gpu' | 'lab' | 'charger' | 'packhouse' | 'plant';

export type Level = { cost: number; weeks: number; monthly: number; desks?: number; capacity?: number; boost?: number };
export type BuildingDef = {
  id: BuildingId;
  name: string;
  what: string;
  /** Several of the same building can stand (dark stores, kitchens); others have one copy with levels. */
  many: boolean;
  levels: Level[];
  sectors?: string[]; // only for these businesses
};

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  home: { id: 'home', name: 'Your flat', what: 'Where it starts: a laptop on the dining table.', many: false,
    levels: [{ cost: 0, weeks: 0, monthly: 0, desks: 2 }] },
  cafe: { id: 'cafe', name: 'Café corner table', what: 'A laptop and endless filter coffee. Cheap, noisy, and you meet people.', many: false,
    levels: [{ cost: 0, weeks: 0, monthly: 6000, desks: 1 }] },
  house: { id: 'house', name: 'Rented house', what: 'A small independent house: three months\' deposit, room for a first team.', many: false,
    // a 2BHK in HSR Layout or Koramangala: about ₹35,000 a month and a 3-month deposit
    levels: [{ cost: 105000, weeks: 0, monthly: 35000, desks: 5 }] },
  cowork: { id: 'cowork', name: 'Coworking desks', what: 'Rent desks by the month. Quick, flexible, dear per desk.', many: false,
    levels: [
      { cost: 20000, weeks: 1, monthly: 60000, desks: 6 },
      { cost: 20000, weeks: 1, monthly: 120000, desks: 12 },
      { cost: 40000, weeks: 1, monthly: 200000, desks: 20 },
    ] },
  office: { id: 'office', name: 'Office', what: 'Your own office. Fit-out takes weeks, but each desk costs far less.', many: false,
    levels: [
      { cost: 1800000, weeks: 6, monthly: 300000, desks: 35 },
      { cost: 5500000, weeks: 10, monthly: 800000, desks: 90 },
      { cost: 18000000, weeks: 16, monthly: 2000000, desks: 220 },
      { cost: 60000000, weeks: 30, monthly: 5500000, desks: 650 },
    ] },
  darkstore: { id: 'darkstore', name: 'Dark store', what: 'A small warehouse where orders are packed in two minutes.', many: true, sectors: ['qcom'],
    levels: [{ cost: 3500000, weeks: 6, monthly: 550000, capacity: 8000 }] },
  roastery: { id: 'roastery', name: 'Roastery', what: 'Your own roasting line: better coffee, lower cost per pack.', many: false, sectors: ['coffee'],
    levels: [
      { cost: 4500000, weeks: 10, monthly: 250000, capacity: 12000 },
      { cost: 6000000, weeks: 8, monthly: 400000, capacity: 30000 },
      { cost: 12000000, weeks: 12, monthly: 700000, capacity: 80000 },
    ] },
  kitchen: { id: 'kitchen', name: 'Kitchen', what: 'A delivery-only kitchen with its own cooks.', many: true, sectors: ['kitchen'],
    levels: [{ cost: 1800000, weeks: 6, monthly: 350000, capacity: 4000 }] },
  factory: { id: 'factory', name: 'Drone factory', what: 'Assembly, testing range and a secure store for defence orders.', many: false, sectors: ['defence'],
    levels: [
      { cost: 30000000, weeks: 20, monthly: 1500000, capacity: 20 },
      { cost: 60000000, weeks: 24, monthly: 3000000, capacity: 50 },
    ] },
  satellite: { id: 'satellite', name: 'Satellite', what: 'A 100 kg imaging satellite, built in your clean room and launched on the rideshare you signed.', many: true, sectors: ['space'],
    // a small earth-observation satellite: ₹20-40 crore to build and launch (Pixxel and Digantara public figures)
    levels: [{ cost: 250000000, weeks: 40, monthly: 1500000, capacity: 120 }] },
  gpu: { id: 'gpu', name: 'GPU cluster', what: 'Racks of GPUs in a Mumbai data centre: about 64 H100s per level.', many: false, sectors: ['ai'],
    // an H100 costs about ₹30 lakh in India; 64 with networking and storage is about ₹22 crore
    levels: [
      { cost: 220000000, weeks: 16, monthly: 4000000, capacity: 80 },
      { cost: 440000000, weeks: 20, monthly: 8000000, capacity: 200 },
    ] },
  studio: { id: 'studio', name: 'Studio', what: 'A recording studio for classes and demos: the product improves faster.', many: false, sectors: ['edtech', 'saas'],
    levels: [
      { cost: 1200000, weeks: 4, monthly: 100000, boost: 0.6 },
      { cost: 3000000, weeks: 6, monthly: 250000, boost: 1.2 },
    ] },
  lab: { id: 'lab', name: 'Pathology lab', what: 'Your own diagnostics lab with analysers and pathologists.', many: false, sectors: ['diag'],
    // a mid-size automated lab: ₹2-4 crore of analysers and fit-out
    levels: [
      { cost: 25000000, weeks: 12, monthly: 1200000, capacity: 15000 },
      { cost: 45000000, weeks: 14, monthly: 2200000, capacity: 40000 },
    ] },
  charger: { id: 'charger', name: 'Charging hub', what: 'Ten fast chargers on leased land, for fleet vehicles.', many: true, sectors: ['ev'],
    // a 10-gun DC fast-charging hub: ₹50-80 lakh with transformer and civil work
    levels: [{ cost: 6500000, weeks: 10, monthly: 180000, capacity: 150 }] },
  packhouse: { id: 'packhouse', name: 'Packhouse and cold room', what: 'Sort, grade and chill produce near the farms.', many: false, sectors: ['agri'],
    levels: [
      { cost: 8000000, weeks: 10, monthly: 300000, capacity: 400 },
      { cost: 16000000, weeks: 12, monthly: 600000, capacity: 1200 },
    ] },
  plant: { id: 'plant', name: 'Formulation plant', what: 'Your own skincare line in Baddi: mixing, filling and a QC lab.', many: false, sectors: ['skin'],
    levels: [
      { cost: 30000000, weeks: 16, monthly: 900000, capacity: 40000 },
      { cost: 50000000, weeks: 18, monthly: 1600000, capacity: 120000 },
    ] },
};

