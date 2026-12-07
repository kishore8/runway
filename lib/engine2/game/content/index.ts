// All written content in one list. Add a file here to add stories; the engine needs no change.
import type { Story } from './schema.ts';
import { GARAGE } from './garage.ts';
import { COMPANY } from './company.ts';
import { ARCS } from './arcs.ts';
import { SECTOR_STORIES } from './sectors.ts';
import { MORE } from './more.ts';
export { CAST } from './cast.ts';
export * from './schema.ts';

export const STORIES: Story[] = [...GARAGE, ...COMPANY, ...ARCS, ...SECTOR_STORIES, ...MORE];
export const storyById = (id: string) => STORIES.find((s) => s.id === id);
