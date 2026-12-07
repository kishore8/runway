// Who the founder was before. Sets savings and a little starting context.
export type OriginId = 'laidoff' | 'quit' | 'student' | 'heir' | 'returnee' | 'serial';
export const ORIGINS: Record<OriginId, { name: string; savings: number; hype: number; line: string }> = {
  laidoff: { name: 'Laid off', savings: 800_000, hype: 10, line: 'A pink slip on a Tuesday, three months of severance, and an idea you never had time for.' },
  quit: { name: 'Quit a good job', savings: 1_200_000, hype: 10, line: 'You resigned from a safe job. Your manager said the door is always open.' },
  student: { name: 'Fresh graduate', savings: 200_000, hype: 12, line: 'No savings, no mortgage, no fear. Your hostel room is the office.' },
  heir: { name: 'Family business', savings: 4_000_000, hype: 8, line: 'Your family will fund you, and they will have opinions.' },
  returnee: { name: 'Back from abroad', savings: 2_500_000, hype: 14, line: 'Ten years abroad, then a flight home with a plan.' },
  serial: { name: 'Second-time founder', savings: 1_500_000, hype: 22, line: 'Your first company did not make it. You know what not to do.' },
};
