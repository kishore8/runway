import { z } from 'zod';
import { PLOT } from '../engine/core.ts';

// City indices use the same 0–99 range as city hiring and leadership.
const CITY_LIMIT = 100;

// Every action is a small, flat object. The engine validates the meaning; this validates the shape.
export const Action = z
  .object({
    type: z.string().min(1).max(20).regex(/^[a-zA-Z]+$/),
    i: z.number().int().min(0).max(PLOT * CITY_LIMIT - 1).optional(),
    k: z.number().int().min(0).max(CITY_LIMIT - 1).optional(),
    p: z.number().int().min(0).max(100).optional(),
    v: z.union([z.number().int().min(0).max(5), z.enum(['pvt', 'llp'])]).optional(),
    t: z.string().max(10).optional(),
    r: z.string().max(10).optional(),
    id: z.string().max(10).optional(),
    on: z.boolean().optional(),
    pilot: z.boolean().optional(), // 'next' month: take the paid pilot contract (engine next action)
    // CFO levers: price multiplier, launch discount %, monthly marketing budget, channel mix %
    price: z.number().min(0.5).max(2).optional(),
    disc: z.number().int().min(0).max(50).optional(),
    budget: z.number().int().min(0).max(1e9).optional(),
    // a standing plan: marketing as a percent of last month's revenue (0 = a fixed amount)
    share: z.number().int().min(0).max(30).optional(),
    mix: z.array(z.number().int().min(0).max(100)).length(3).optional(),
    // the daily founder case: one answer (0-2) per question
    ans: z.array(z.number().int().min(0).max(2)).min(2).max(3).optional(),
    // while you wait: a sprint plan (backlog items) or a project team (two candidates)
    pick: z.array(z.number().int().min(0).max(9)).min(1).max(6).optional(),
    // your brand: colour and mark
    c: z.number().int().min(0).max(7).optional(),
    e: z.number().int().min(0).max(5).optional(),
    // how long a story was read before answering, and how long a skill-game answer took (milliseconds)
    // a quick game's points (the score is sent as p, 0-100)
    pts: z.number().int().min(0).max(5000).optional(),
    rt: z.number().min(0).max(36e5).optional(),
    ms: z.number().min(0).max(36e5).optional(),
    // taps since the last send, by kind (money, inbox, team, building, market, learning, advice, other)
    tc: z.array(z.number().int().min(0).max(999)).length(8).optional(),
    // your group of companies: a new venture's sector, paying for an acquisition in cash or shares, the group's new name
    sector: z.string().max(20).regex(/^[a-z0-9]+$/).optional(),
    pay: z.enum(['cash', 'stock']).optional(),
    name: z.string().max(40).optional(),
    // the founder's fortnight: what to do, which action (by its id), the half-day it starts in, the plan it was looking at,
    // and by: 1 when the founder hands their part of it to the lead
    do: z.enum(['add', 'move', 'drop', 'begin', 'go', 'recommit', 'withdraw']).optional(),
    a: z.string().max(30).regex(/^[a-z][a-z-]*$/).optional(),
    s: z.number().int().min(0).max(19).optional(),
    rev: z.number().int().min(0).max(1e6).optional(),
    by: z.literal(1).optional(),
  })
  .strict()
  // Plot IDs span multiple campuses. The engine validates ownership against the loaded company.
  .refine(a => a.i == null || a.i <= 999 || ['build', 'upgrade', 'unbuild', 'collect'].includes(a.type))
  .refine(a => a.k == null || a.k <= 9 || a.type === 'land');

// Several quick actions sent together: build, upgrade, collect, hire and so on. Applied in order, saved once.
export const Batch = z.object({ batch: z.array(Action).min(1).max(25) }).strict();
