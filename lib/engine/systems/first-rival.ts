// Pick the same personality the campus simulation uses, without drawing another random number.
export const styles = ['cutter', 'copycat', 'deep', 'poacher'] as const;
const founders = [
  ['Rhea Bose', 'opsl'],
  ['Kabir Rao', 'vikram'],
  ['Leena Roy', 'meera'],
  ['Ishan Shah', 'you'],
  ['Sana Ali', 'opsl'],
  ['Dev Nair', 'you'],
  ['Tara Sen', 'meera'],
  ['Vinay Das', 'vikram'],
] as const;
const lines = {
  cutter: 'I can hold that price for another month. Can you?',
  copycat: 'I tried your product on Friday. I liked it enough to build my own.',
  deep: 'My board gave me a year to win this city. How long did yours give you?',
  poacher: 'I’m hiring. Who took care of your first customer?',
};
const replies = {
  service: 'You got on the phone when we cut prices.',
  price: 'You matched our first offer.',
  ignore: 'You kept building through our first discount.',
};
export function challenger(s: any, hash: (tag: string) => number) {
  if (!s.rival?.n || s.rival.fr || s.frRival || !s.clim) return;
  const style = styles[hash('rp') % styles.length];
  const [name, face] = founders[hash('founder|' + s.rival.n) % founders.length];
  return { name, face, style, company: s.rival.n, quote: lines[style] };
}

export function originalRival(s: any) {
  const r = s.rival;
  if (!r?.opening || r.fr || s.frRival || r.opening.company !== r.n || (r.p && r.p !== r.opening.style)) return;
  return r.opening;
}

// A written playbook stays usable for the lifetime of the offer even if its author leaves.
// Keep the timeout choice last and the default first choice untouched.
export function answerRival(s: any, move: { k: string; text: string; c: any[] }) {
  const founder = originalRival(s);
  const memory = replies[s.flags?.rivalMet as keyof typeof replies];
  if (!founder || !memory) return;
  const hire = s.firstHireId && s.ppl?.find((p: any) => p.id === s.firstHireId && !p.gone);
  const launch = hire?.career?.kept || s.storyPages?.some((p: any) => p.id === 'first-launch');
  const shift = s.flags.crisisMet === 'hands' && s.flags.backlogHelper === hire?.n;
  const trusted = hire && hire.trust >= 60 && (launch || shift) && hire.career?.kept !== false;
  const line = s.rival.knows?.length
    ? 'I thought I knew how you’d respond. Your team may surprise me.'
    : memory + ' ' + (trusted ? 'I still remember your team.' : 'Let’s see how you answer this time.');
  const choices = move.c.slice();
  const plan =
    move.k === 'care'
      ? 'team rotation'
      : ['craft', 'reply', 'disc'].includes(move.k)
        ? 'customer call list'
        : 'private preview';
  if (
    trusted &&
    s.hype >= 3 &&
    !s.flags.rivalPlaybook &&
    !s.inbox?.some((m: any) => !m.res && m.c?.some((c: any) => c.playbook))
  ) {
    const reason = shift ? 'first crisis' : 'kept promise';
    const result =
      plan === 'team rotation'
        ? 'The team shares the late shifts. The recruiters get fewer replies.'
        : plan === 'customer call list'
          ? 'Your regulars tell you exactly what the rival offered.'
          : 'Customers see the next release in private. Your rival misses the invitation.';
    choices.splice(-1, 0, {
      l: hire.n + '’s ' + plan + ' · ' + reason + ' · −3 hype, −2 pts rival strength',
      fx: { hype: -3 },
      rv: -0.02,
      flag: { rivalPlaybook: true },
      playbook: { name: hire.n, rival: founder.company, plan },
      t: result + ' You give up publicity to make it work.',
    });
  }
  return { from: founder.name + ' · ' + founder.company, text: '“' + line + '” ' + move.text, c: choices };
}

// The offer is time-limited and belongs to the original opponent, even after a reload.
export function validRivalChoice(s: any, choice: any) {
  return !choice.playbook || (!s.flags?.rivalPlaybook && originalRival(s)?.company === choice.playbook.rival);
}
