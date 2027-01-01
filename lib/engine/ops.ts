/*
 * Operations: the department that keeps the promise you make to customers. Each business type
 * measures it differently (delivery minutes, uptime, payment success, orders on time, in-stock,
 * defect rate, appointment wait, classes on time, ticket days) and has its own words for the
 * people and places involved. The engine works out a health score (0-100) from how stretched the
 * company is; this file turns it into the number a real ops lead would watch, and describes the
 * day's problem in that business's language.
 */
import { buildIt } from './business.ts';
const isAre = (o: { metric: string }) => (/^(Products|Orders|Classes) /.test(o.metric) ? 'are at' : 'is');
export const OPS = {
  marketplace: { metric: 'Average delivery time', fmt: (h: any) => `${Math.round(15 + (100 - h) * 0.4)} min`, good: 'under 25 min', unit: 'order', units: 'orders', crew: 'riders', site: 'dark store', thing: 'delivery' },
  software: { metric: 'Uptime this month', fmt: (h: any) => `${(99.99 - (100 - h) * 0.02).toFixed(2)}%`, good: 'above 99.9%', unit: 'request', units: 'requests', crew: 'on-call engineers', site: 'server cluster', thing: 'service' },
  fintech: { metric: 'Payment success rate', fmt: (h: any) => `${(99.6 - (100 - h) * 0.06).toFixed(1)}%`, good: 'above 99%', unit: 'payment', units: 'payments', crew: 'operations analysts', site: 'payment gateway', thing: 'payments' },
  food: { metric: 'Orders on time', fmt: (h: any) => `${Math.round(98 - (100 - h) * 0.5)}%`, good: 'above 90%', unit: 'order', units: 'orders', crew: 'kitchen staff', site: 'kitchen', thing: 'kitchen' },
  brand: { metric: 'Products in stock', fmt: (h: any) => `${Math.round(99 - (100 - h) * 0.6)}%`, good: 'above 92%', unit: 'order', units: 'orders', crew: 'warehouse staff', site: 'warehouse', thing: 'supply chain' },
  hardware: { metric: 'Defect rate', fmt: (h: any) => `${(0.5 + (100 - h) * 0.08).toFixed(1)}%`, good: 'under 2%', unit: 'unit', units: 'units', crew: 'line workers', site: 'assembly line', thing: 'production' },
  health: { metric: 'Wait for an appointment', fmt: (h: any) => `${(1 + (100 - h) * 0.15).toFixed(1)} days`, good: 'under 3 days', unit: 'appointment', units: 'appointments', crew: 'care coordinators', site: 'clinic', thing: 'care' },
  edu: { metric: 'Classes on time', fmt: (h: any) => `${Math.round(99 - (100 - h) * 0.45)}%`, good: 'above 93%', unit: 'class', units: 'classes', crew: 'teacher coordinators', site: 'studio', thing: 'teaching' },
  // sectors that share a business type but not its operations: agritech borrows the food mechanics, but it buys from farms, it does not cook
  agri: { metric: 'Orders on time', fmt: (h: any) => `${Math.round(98 - (100 - h) * 0.5)}%`, good: 'above 90%', unit: 'order', units: 'orders', crew: 'field staff', site: 'collection centres', thing: 'supply chain' },
  property: { metric: 'Days to fix a tenant issue', fmt: (h: any) => `${(1.5 + (100 - h) * 0.12).toFixed(1)} days`, good: 'under 3 days', unit: 'request', units: 'requests', crew: 'facility technicians', site: 'site office', thing: 'maintenance' },
};

/*
 * The day's problem, from its cause. x: {o: OPS entry, metric, util %, stretch, season, cost per unit
 * share, money(), co, hire: cost of one ops hire, build: name of the capacity building}.
 * Every fix is a real trade-off; the last choice is what happens if nobody decides.
 * Extra keys the engine understands on a choice: ops (+health for a few months), crew (temporary
 * staff for 3 months, paid monthly as opsPct), slow (spend less on growth for a while), build (opens Build).
 */
export const OPS_PROBLEMS = {
  capacity: (x: any) => ({
    title: `${cap(x.o.thing)} is at ${x.util}% of capacity`,
    text: `Demand has outgrown your ${x.o.site}. ${x.o.metric} ${isAre(x.o)} ${x.metric} (${x.o.good} is normal). Customers are starting to notice.`,
    c: [
      { l: `Build more capacity (${x.build})`, build: true, ops: 6, t: 'Your team starts planning the expansion. It helps as soon as it is built.' },
      { l: 'Slow down marketing until capacity catches up', slow: 0.6, ops: 10, t: 'Fewer new customers for now, but the ones you have get a better service.' },
      { l: 'Push the team to work through it', fx: { morale: -6 }, ops: 4, t: 'Overtime gets you through the week. The team is tired.' },
    ],
  }),
  stretch: (x: any) => ({
    title: `Your ${x.o.crew} are stretched thin`,
    text: `Each person is handling about ${x.stretch}× the ${x.o.units} they can do well. ${x.o.metric} slipped to ${x.metric}.`,
    c: [
      { l: `Hire temporary ${x.o.crew} for three months`, crew: 3, opsPct: 4, ops: 12, t: 'Temporary staff arrive within days. Costs go up for three months.' },
      { l: `Hire a permanent ops person (${x.money(x.hire)})`, hireOps: true, ops: 8, t: 'The hire starts after their notice period.' },
      { l: 'Ask the team to cover it for now', fx: { morale: -5 }, ops: 2, t: 'They cover it, for now.' },
    ],
  }),
  spike: (x: any) => ({
    title: `${x.season} is hitting your ${x.o.thing}`,
    text: `${x.o.units[0].toUpperCase() + x.o.units.slice(1)} are up sharply this month. ${x.o.metric} ${isAre(x.o)} ${x.metric}.`,
    c: [
      { l: `Bring in extra ${x.o.crew} for the rush`, crew: 2, opsPct: 3, ops: 12, t: 'The rush gets handled. Customers barely notice.' },
      { l: 'Limit new orders during the peak', slow: 0.7, ops: 8, t: 'You turn some customers away, politely.' },
      { l: 'Let it ride', fx: { hype: -3 }, ops: 0, t: 'Some customers wait a long time, and some do not come back.' },
    ],
  }),
  supply: (x: any) => ({
    title: `A supplier let you down`,
    text: `Your main supplier delivered late and short this week. Without a ${x.o.site} buffer, ${x.o.units} are going unfilled.`,
    c: [
      { l: 'Pay a backup supplier 15% more', opsPct: 2, ops: 10, t: 'The gap is filled. Margins are thinner this month.' },
      { l: `${buildIt(x.build)} as a buffer`, build: true, ops: 4, t: 'Next time, you will have stock to fall back on.' },
      { l: 'Wait for the main supplier', fx: { usersPct: -2 }, ops: 0, t: 'Some customers try a rival while you wait.' },
    ],
  }),
  cost: (x: any) => ({
    title: `Each ${x.o.unit} is costing too much`,
    text: `Running costs are ${x.costShare}% of revenue. Waste and rushed work are eating your margin.`,
    c: [
      { l: 'Run a two-week cost review', fx: { morale: -2 }, opsCut: 4, ops: 4, t: 'You find waste in three places. Costs come down.' },
      { l: 'Renegotiate with your biggest vendors', odds: 0.6, win: { opsCut: 6, t: 'They agree to better terms.' }, lose: { t: 'They will not move. You lose a week.' } },
      { l: 'Leave it for now', fx: {}, ops: 0, t: 'Margins stay where they are.' },
    ],
  }),
  // small daily problems when nothing big is wrong
  minor: [
    (x: any) => ({ title: `One of your ${x.o.crew} called in sick during the rush`, text: `It is a busy day and you are one person short.`, c: [{ l: 'Cover it yourself for the day', fx: { morale: 1, hype: -2 }, ops: 3, t: 'You learn a lot about how the work really happens, and miss the sales call you had booked.' }, { l: 'Ask the others to stay late', fx: { morale: -3 }, ops: 1, t: 'The work gets done by nine. Two of them had plans.' }, { l: 'Let the queue build up', fx: { morale: 1 }, ops: -2, t: 'A slower day, and everybody goes home on time. A few complaints.' }] }),
    (x: any) => ({ title: `A process keeps breaking`, text: `The same ${x.o.thing} step failed three times this week. Everyone works around it.`, c: [{ l: 'Stop for a week and rebuild the step', fx: { usersPct: -2 }, ops: 5, t: 'It takes the team a week, and orders slow while they rebuild the step. It never breaks again.' }, { l: 'Put two people on catching it by hand', opsPct: 2, ops: 1, t: 'It gets caught every time. Two salaries now go into a step that should not need them.' }, { l: 'Keep working around it', fx: { usersPct: 1 }, ops: -4, t: 'Every order goes out on time. The workaround becomes the process.' }] }),
    (x: any) => ({ title: `A customer posted about a bad ${x.o.unit}`, text: `It is one bad experience, but it is getting shared.`, c: [{ l: 'Spend the afternoon on the phone with them', fx: { hype: 2, cash: -20000, morale: -2 }, ops: 2, t: 'A refund, a free replacement and an update thanking you. The team waited all afternoon for a decision only you could make.' }, { l: 'Reply with the standard message', fx: { morale: 1 }, ops: -1, t: 'You get on with the day. The thread goes quiet, slowly.' }] }),
    (x: any) => ({ title: `Your ${x.o.site} needs maintenance`, text: `Something small is wearing out. Fixing it now means a short pause in ${x.o.thing}.`, c: [{ l: 'Close for an evening and repair it', fx: { cash: -50000, usersPct: -1 }, ops: 4, t: 'You turn orders away for one evening. It will last the year.' }, { l: 'Run it through the busy weeks first', fx: { usersPct: 1 }, ops: -4, t: 'You keep every order this month. The noise gets louder.' }] }),
  ],
};

const cap = (s: any) => s[0].toUpperCase() + s.slice(1);
