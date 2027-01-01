/*
 * board meetings, cash crunch, debt
 *
 * A part of the engine that used to be a section of core.ts. It reads the shared state from ../state.ts and calls the
 * rest of the engine through ../core.ts; core.ts imports what it needs back. Nothing here runs when the file loads.
 */
import { cameBack } from './came-back.ts';
import { S, setM, M } from '../state.ts';
import * as BD from '../board.ts';
import * as Bail from '../bailout.ts';
import { LOAN_RATE } from '../economy.ts';
import { paymentDue } from '../cash-horizon.ts';
import {
  OUT,
  burnMult,
  clamp,
  done,
  hbNudge,
  heads,
  lastM,
  lev,
  log,
  money,
  mrr,
  netBurn,
  payroll,
  rnd,
  runwayM,
} from '../core.ts';

/* months of cash left, as the board says it: never "1 months" or "0 months" */
export function runwayPhrase(run: number) {
  if (!(run < 99)) return 'not needed (profitable)';
  const n = Math.round(run);
  return run < 1 ? 'under a month' : n === 1 ? '1 month' : n + ' months';
}
export function boardMeeting() {
  S.boardAt = S.clock + 360;
  const h = S.hist,
    q = h.length > 3 ? h[h.length - 1] / Math.max(1, h[h.length - 4]) - 1 : 0,
    r = lastM(),
    /* a building or a fee paid once is not a loss that comes back every month */
    lost = r ? Math.min(0, r.net - Math.min(0, r.oneoff || 0)) : 0,
    burnV = Math.round(Math.max(-lost, netBurn() > mrr() * 0.05 ? netBurn() : 0)),
    run = burnV ? S.cash / burnV : 99,
    bm =
      burnMult(); /* the same burn the top bar shows: last month's loss, or this month's if costs have since jumped */
  const good = q > 0.15 && run > 9,
    bad = q < 0.03 || run < 4;
  S.boardConf = clamp((S.boardConf || 0) + (good ? 8 : bad ? -10 : 0), -30, 30);
  const who = S.flags.meera === 'investor' ? 'Meera' : 'Rohan';
  /* boards remember what you told them last quarter, and check */ let said = '',
    brokeP = false;
  {
    const p = S.bp;
    S.bp = null;
    if (p && (S.mi || 0) > p.mi) {
      const rev = h.length ? h[h.length - 1] : 0,
        gr = p.rev > 0 ? rev / p.rev - 1 : 0,
        bud = lev().budget;
      let kept = null,
        how = '';
      if (p.k === 'growth') {
        kept = gr >= 0.05 && bud >= p.b * 0.8;
        how = kept
          ? `revenue is up ${Math.round(gr * 100)}% since then`
          : bud < p.b * 0.8
            ? 'then marketing was cut'
            : Math.round(gr * 100) < 0
              ? `revenue fell ${-Math.round(gr * 100)}%`
              : Math.round(gr * 100) === 0
                ? 'revenue did not move'
                : `revenue moved only ${Math.round(gr * 100)}%`;
      } else if (p.k === 'profit') {
        kept = !burnV || burnV <= p.burn * 0.85;
        how = kept
          ? burnV
            ? `burn is down ${Math.round((1 - burnV / Math.max(1, p.burn)) * 100)}%`
            : p.burn > 0
              ? 'the company now makes a profit'
              : 'the company is still profitable'
          : `burn is ${burnV >= p.burn ? 'higher' : 'about the same'}`;
      }
      if (kept != null) {
        brokeP = !kept;
        hbNudge('promise', kept ? 1 : 0, 0.35);
        S.boardConf = clamp((S.boardConf || 0) + (kept ? 5 : -8), -30, 30);
        S.bpKept = (S.bpKept || 0) + (kept ? 1 : 0);
        S.bpBroke = (S.bpBroke || 0) + (kept ? 0 : 1);
        said = kept
          ? `Last quarter you told us you would ${p.k === 'growth' ? 'push for growth' : 'get to profitability'}, and ${how}. ${who}: "You do what you say. That is rare." `
          : `Last quarter you told us you would ${p.k === 'growth' ? 'push for growth' : 'get to profitability'}, but ${how}. ${who}: "We need to be able to trust what you tell us." `;
      }
    }
  }
  /* the board meets every quarter, but only interrupts you when there is something to decide: a bad quarter, a broken promise, unpaid bills. Otherwise the minutes go in the log. */
  /* and "something to decide" means something has changed since the board last called you in: a new kind of trouble, a broken promise, the same trouble clearly worse, or long enough that it is fair to ask again (board.ts) */
  const Q = { mi: S.mi || 0, growth: q, runway: run, overdue: S.ap >= 1, brokePromise: brokeP },
    why = BD.reason(Q),
    stop = BD.convene(Q, S.boardLast);
  if (stop) S.boardLast = BD.meeting(Q, S.boardLast);
  else if (!why && S.boardLast?.why === 'stall') delete S.boardLast;
  if (!stop) {
    log(
      `Board meeting: revenue ${q >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(q * 100))}% this quarter, runway ${burnV && run >= 99 ? 'over 8 years' : runwayPhrase(run)}. ${said ? said.replace(/\s+$/, '') + ' ' : ''}${good ? 'A strong quarter; nothing to decide.' : why ? 'Nothing has changed since the board last raised this; the minutes are in the log.' : 'Nothing to decide this time.'}`,
      good ? 'good' : '',
    );
    return;
  }
  setM({
    k: 'event',
    e: {
      board: 1,
      /* the title says what this meeting is about, so two meetings in a year do not read as the same card */ title:
        'Quarterly board meeting: ' +
        ({ bills: 'unpaid bills', promise: 'a broken promise', cash: 'cash', stall: 'growth' } as any)[why],
      text: `${said}This quarter: revenue ${q >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(q * 100))}%, runway ${burnV && run >= 99 ? 'over 8 years' : runwayPhrase(run)}${burnV && bm != null && bm > 0 ? `, burn multiple ${bm}` : ''}. ${who}: "${S.ap >= 1 ? `We still owe ${money(S.ap)} in overdue salaries and bills. Clear that before anything else.` : good ? 'This is the kind of quarter that makes the next round easy.' : bad ? (run < 4 && q >= 0.1 ? `Growth is strong, but we have ${Math.max(1, Math.round(run))} month${Math.round(run) > 1 ? 's' : ''} of cash. Either we raise now or the burn comes down, this month.` : run < 4 ? 'We are running out of cash and growth has stalled. I need a plan this month.' : 'I need a plan. Either growth comes back or the burn comes down.') : 'Solid. Now show us the next gear.'}"`,
      c: boardChoices(q, run, good, bad, brokeP, who),
      ...(why === 'stall' ? cameBack('stall') : {}),
    },
  });
}
/* what the board can decide depends on the quarter: unpaid bills, a cash cliff, a broken promise or a stall each get their own options */
function boardChoices(q: number, run: number, good: boolean, bad: boolean, brokeP: boolean, who: string) {
  const pr = payroll(),
    P = [];
  const profit = {
      l: 'Commit to a profitability plan',
      fx: { hype: -3, morale: -2 },
      board: 6,
      levB: 0.6,
      bp: 'profit',
      t: 'The board likes the discipline. Marketing gets trimmed by 40%.',
    },
    growth = {
      l: 'Push for growth and raise sooner',
      fx: { hype: 5 },
      board: -3,
      bp: 'growth',
      t: 'The board backs you, with a few nervous looks.',
    },
    intros = {
      l: 'Ask the board for customer intros',
      fx: { usersPct: 3 },
      board: 2,
      t: 'Two board members open their contacts. New customers trickle in.',
    };
  if (S.ap >= 1) {
    P.push(profit);
    P.push({
      l: `Pay the overdue bills first (${money(S.ap)})`,
      fx: { cash: -Math.min(S.ap, Math.max(0, S.cash)), morale: 3 },
      board: 5,
      bp: 'profit',
      t: 'Vendors and staff are paid. The board relaxes a little.',
    });
    if (Bail.open(S))
      P.push({
        l: `Ask for a small bridge note (${money(pr * 3)})`,
        ...rescue(pr * 3),
        board: -2,
        t: `${who} agrees, and reminds you it costs equity.`,
      });
    return P;
  }
  if (run < 4) {
    if (q >= 0.1)
      P.push({
        l: 'Start raising this month, while growth is strong',
        fx: { hype: 4 },
        board: 1,
        bp: 'growth',
        t: 'The board lines up investor meetings for you.',
      });
    P.push({
      l: 'Freeze hiring and cut marketing hard',
      fx: { morale: -6, hype: -4, opsPct: -4 },
      board: 5,
      levB: 0.4,
      bp: 'profit',
      t: 'Painful, but the runway stretches.',
    });
    if (Bail.open(S))
      P.push({
        l: `Ask existing investors for a bridge (${money(pr * 4)})`,
        ...rescue(pr * 4),
        board: -3,
        t: 'They wire it, with a little equity attached.',
      });
    else P.push(intros);
    return P.slice(0, 3);
  }
  if (brokeP) {
    P.push(
      {
        l: 'Own the miss and commit to profitability',
        fx: { morale: 2 },
        board: 4,
        levB: 0.7,
        bp: 'profit',
        t: `${who}: "Thank you for not spinning it."`,
      },
      { l: 'Blame the market', fx: {}, board: -5, pro: ['no cuts and no new target'], t: 'Nobody at the table believes it.' },
      rnd(2) ? profit : growth,
    );
    return P;
  }
  if (good)
    return [
      {
        l: 'Raise now, from strength',
        fx: { hype: 6 },
        board: 2,
        bp: 'growth',
        t: 'Term sheets get easier when the numbers speak.',
      },
      {
        l: 'Bank the cash and keep compounding',
        fx: { morale: 3 },
        board: 3,
        bp: 'profit',
        t: 'Quiet confidence. The board likes it.',
      },
      intros,
    ];
  const extra = [
    {
      l: 'Bring in an experienced operator as adviser (1% equity)',
      fx: { own: -1, morale: 2 },
      board: 4,
      t: 'A former COO joins as adviser. Meetings get shorter and sharper.',
    },
    {
      l: 'Cut one product line and focus',
      fx: { morale: -2, usersPct: -3, opsPct: -6 },
      board: 3,
      t: 'Less to run, clearer story.',
    },
    {
      l: 'Raise prices for new customers',
      fx: { usersPct: -2 },
      board: 2,
      lev: { price: Math.round(Math.max(1, lev().price) * 110) / 100 },
      t: 'A few drop off. Margins improve.',
    },
  ];
  return [profit, growth, extra[rnd(extra.length)]];
}
/* Runway check: when cash will run out within three months, stop and lay out the real options
   (borrow, cut, charge more, ask for a bridge), with what each one costs. At most every six months. */
export function loanPayment(emi: number) {
  return S.clim ? Math.round(emi * ((LOAN_RATE as any)[S.clim.k] || 1)) : emi;
}
export function runwayCheck() {
  if (!S.clim || M || S.cash <= 0) return false;
  const b = netBurn() + debtLoad();
  if (!(b > 0)) return false;
  const rw = runwayM();
  const opening = S.phase === 'garage' && S.firstOrder && !S.flags?.angelMet;
  if (opening && (rw >= 1.25 || (S.card === 'arc' && S.arcCard?.beat === 'angel'))) return false;
  if (rw >= 3 || (S.mi || 0) - (S.rwAt ?? -99) < 6) return false;
  S.rwAt = S.mi || 0;
  const inc = done('incorp'),
    amt = Math.max(50000, Math.round((b * 4) / 1000) * 1000),
    r = inc ? 1.14 : 1.22,
    ch = [],
    no = lenderNo();
  if (!no) {
    const loan = { k: 'debt', amt, ...amort(amt, r - 1, 12) };
    const payment = loanPayment(loan.emi);
    ch.push({
      l: `Take a ${inc ? 'small-business' : 'personal'} loan of ${money(amt)} at ${Math.round((r - 1) * 100)}% a year · about ${money(payment)}/mo from next month · ${money(loan.left)} total repayment`,
      loan,
      t: inc
        ? 'The bank approves a working-capital loan. Repayments start next month, whatever happens.'
        : "The loan is in your name, not the company's. Repayments start next month.",
    });
  }
  if (lev().budget > 0)
    ch.push({
      l: 'Cut costs: halve marketing, cancel unused tools',
      fx: { morale: -3, hype: -3 },
      levB: 0.5,
      t: 'Growth slows a little. The cash lasts a lot longer.',
    });
  if (mrr() > 0)
    ch.push({
      l: 'Raise prices for new customers by 15%',
      lev: { price: Math.round(Math.max(1, lev().price) * 115) / 100 },
      fx: { usersPct: -4 },
      t: 'A few people complain. Most pay.',
    });
  if (!opening && S.bailAt == null)
    ch.push({
      l: 'Ask an angel for a small bridge',
      odds: Math.min(0.7, 0.2 + S.hype / 160 + (mrr() > 0 ? 0.1 : 0)),
      win: {
        fx: { cash: Math.round(b * 6), own: -5, morale: 4 },
        t: 'An angel wires six months of runway for a slice of the company.',
      },
      lose: {
        fx: { morale: -5 },
        t: 'Three meetings, three polite nos. Nobody wants to fund a company that is about to run out of money.',
      },
    });
  if (!ch.length) return false;
  const time = rw < 1 ? 'under a month' : `about ${Math.floor(rw)} month${rw < 2 ? '' : 's'}`;
  setM({
    k: 'event',
    e: {
      title: `Runway check: ${time} of cash left`,
      text: `At current sales, next month’s costs${debtLoad() ? ' including loan payments' : ''} exceed revenue by ${money(b)}. ${no ? no + ' ' : ''}${rw < 1 ? 'At this rate you cannot cover the next month. ' : ''}${opening ? 'You need to stay solvent to meet the investor. ' : ''}${mrr() > 0 ? 'A price rise affects future sales.' : ''}`,
      c: ch,
    },
  });
  return true;
}
/* loans are priced like real ones: an equal monthly instalment (EMI) that pays interest on what is still owed */
export function amort(P: number, rate: number, n: number) {
  const r = rate / 12,
    emi = Math.round(r > 0 ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n);
  return { emi, left: emi * n };
}
/* what the company already owes each month; lenders look at this before lending more */
export function debtLoad() {
  return (S.loans || []).reduce((s: number, l: any) => s + paymentDue(l, mrr()), 0);
}
/* a bridge, and what it costs at today's sales (../bailout.ts) */
const rescue = (amt: number) => ({ bridge: amt, bridgeP: Bail.share(amt, mrr() * 12) });
function lenderNo() {
  const n = (S.loans || []).length,
    d = debtLoad(),
    m = mrr();
  if (n >= 3) return `Lenders said no: ${S.co} is already repaying ${n} loans.`;
  if (d > 0 && d > Math.max(m * 0.35, payroll() * 0.25))
    return `Lenders said no: you already repay ${money(d)} a month, too much for your revenue.`;
  return '';
}
export function cashCrunch() {
  S.crunchAt = S.clock;
  const pr = payroll(),
    m = mrr(),
    ch = [];
  const asked = S.goal >= 1 && !Bail.open(S);
  if (Bail.open(S))
    ch.push({
      l: `Bridge round from existing investors (${money(pr * 6)})`,
      ...rescue(pr * 6),
      t: 'Your investors wire money as a convertible note. It will cost you a little equity at the next round.',
    });
  const no = lenderNo();
  if (!no)
    ch.push({
      l: `Venture debt (${money(pr * 6)}, about 18% a year over 2 years)`,
      loan: { k: 'debt', amt: pr * 6, ...amort(pr * 6, 0.18, 24) },
      t: 'A venture debt fund lends against your revenue. Monthly repayments start next month.',
    });
  if (m > 0 && !no && !(S.loans || []).some((l: any) => l.k === 'rbf'))
    ch.push({
      l: `Revenue-based financing (${money(m * 4)}, repay 8% of revenue)`,
      loan: { k: 'rbf', amt: m * 4, share: 0.08, left: Math.round(m * 4 * 1.3) },
      t: 'You get cash now and repay 8% of revenue each month until 1.3x is paid back.',
    });
  /* nobody is coming: the choice is between the people and the promises */
  if (asked && heads() >= 4)
    ch.push({
      l: 'Let a third of the team go this week',
      fx: { layoff: 33, morale: -10 },
      t: 'You tell them yourself, one at a time. The costs fall before the month is out.',
    });
  ch.push({
    l: 'Founders skip salary, delay vendors',
    fx: { morale: -12, cash: Math.round(pr) },
    t: 'You buy a month. The team can tell things are tight.',
  });
  setM({
    k: 'event',
    e: {
      title: 'Payroll is due and the account is nearly empty',
      /* the balance itself is on the line above the card and in the top bar, where it is always today's */
      text: `Salaries of ${money(pr)} go out on the 1st, and the account will not cover them for long.${asked ? ' ' + Bail.NO : ''}${no ? ' ' + no : ''}`,
      c: ch,
    },
  });
}
export function payLoans(rev: any) {
  if (!S.loans || !S.loans.length) return 0;
  let tot = 0;
  S.loans = S.loans.filter((l: any) => {
    const pay = paymentDue(l, rev);
    S.cash -= OUT(
      pay,
      'debt',
      l.k === 'debt'
        ? 'Venture debt repayment'
        : l.k === 'rbf'
          ? 'Revenue-based financing repayment'
          : `${l.k} repayment`,
    );
    l.left -= pay;
    tot += pay;
    if (l.left <= 0) {
      log(`${l.k === 'debt' ? 'Venture debt' : 'Revenue-based financing'} fully repaid.`, 'good');
      return false;
    }
    return true;
  });
  return tot;
}
