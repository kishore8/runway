/*
 * Founder's day: short pieces of real founder work to do between game months.
 * A sales call, a customer call, a job interview, a coffee with an investor. Each is two quick
 * choices. Answer well and something small and real happens (a deal, a saved customer, a cheaper
 * hire, a warm intro), and the next month comes a little sooner.
 *
 * Each question: q, three answers a, the best answer b, an acceptable one ok, and why.
 * x: { co, city, U (what customers are called), you (founder first name) }.
 */
export const DAYJOB_KINDS = {
  sales: { n: 'Sales call', icon: '📞' },
  customer: { n: 'Customer call', icon: '🎧' },
  interview: { n: 'Job interview', icon: '🤝' },
  investor: { n: 'Investor coffee', icon: '☕' },
};

export const DAYJOBS = [
  // ---------- sales ----------
  { k: 'sales', id: 's_budget', who: 'Head of operations at a mid-size company', title: '"We like it, but there is no budget"',
    setup: (x: any) => `A promising lead has used your free trial for two weeks. On the call they say they like ${x.co}, but there is no budget this quarter.`,
    qs: [
      { q: 'What do you ask first?', a: ['"What would it take to find budget?"', '"What problem made you start the trial?"', '"Can I offer 30% off?"'], b: 1, ok: 0, why: 'Go back to the pain. If the problem is big enough, budget appears; a discount before you know that just lowers your price.' },
      { q: 'They say the problem costs them about two people\'s time every week. Now?', a: ['Show them the cost of doing nothing versus your price', 'Send a proposal and wait', 'Offer a free extra month'], b: 0, ok: 1, why: 'Turn their pain into numbers. "Two people a week" is a cost they already pay; your price is smaller.' },
    ] },
  { k: 'sales', id: 's_rival', who: 'Founder of a growing business', title: '"Your rival is cheaper"',
    setup: (x: any) => 'A lead says your biggest rival quoted 25% less and asks you to match it.',
    qs: [
      { q: 'Your first reply?', a: ['Match the price to win the deal', '"What made you talk to us as well?"', 'Point out everything wrong with the rival'], b: 1, ok: 0, why: 'If they only cared about price, they would have signed already. Find out what they value that the rival lacks.' },
      { q: 'They worry about support when something breaks. You...', a: ['Promise 24/7 support you do not have', 'Offer a named contact and a 4-hour response for the first three months', 'Say every customer gets the same support'], b: 1, ok: 2, why: 'A specific, keepable promise beats a discount, and beats a big promise you cannot keep.' },
    ] },
  { k: 'sales', id: 's_pilot', who: 'Manager at a large company', title: 'A big company wants a "free pilot"',
    setup: (x: any) => 'A large company wants a three-month free pilot before deciding. It would take one of your best people full time.',
    qs: [
      { q: 'How do you answer?', a: ['Yes, free, whatever they need', 'A paid pilot with clear success goals and a date to decide', 'No pilots, sign or walk'], b: 1, ok: 0, why: 'Free pilots drift for months. A small fee and a written goal make both sides take it seriously.' },
      { q: 'Who must be in the room when the pilot is agreed?', a: ['Just the manager who asked', 'The person who signs the cheque', 'Their IT team'], b: 1, ok: 2, why: 'If the person with the budget never saw the pilot, a "successful" pilot can still end with no deal.' },
    ] },
  // ---------- customer ----------
  { k: 'customer', id: 'c_angry', who: 'A customer since your early days', title: 'An angry customer wants to leave',
    setup: (x: any) => `One of your earliest ${x.U} writes that the last update broke what they use every day, and they are leaving.`,
    qs: [
      { q: 'What do you do first?', a: ['Call them today, yourself', 'Send a polite email template', 'Offer a refund straight away'], b: 0, ok: 2, why: 'A founder calling the same day turns many angry customers into loyal ones. Templates make it worse.' },
      { q: 'On the call they explain the problem. You...', a: ['Defend the update: most people like it', 'Listen, repeat it back, and give a date for a fix', 'Promise everything they ask for'], b: 1, ok: 2, why: 'Show you understood, and give a date you can keep. Arguing wins the point and loses the customer.' },
    ] },
  { k: 'customer', id: 'c_feature', who: 'Your biggest customer', title: 'Your biggest customer wants a special feature',
    setup: (x: any) => 'Your biggest customer asks for a feature only they would use. It would take your team a month.',
    qs: [
      { q: 'First question to them?', a: ['"When do you need it?"', '"What are you trying to get done?"', '"How much would you pay for it?"'], b: 1, ok: 2, why: 'Customers ask for solutions; you need the problem. Often a smaller change solves it.' },
      { q: 'A small change to an existing feature would solve 80% of it. You...', a: ['Build their full request anyway', 'Offer the small change now and ask if it is enough', 'Say no to custom work'], b: 1, ok: 0, why: 'Solve the real problem cheaply and keep your product one product, not a pile of special cases.' },
    ] },
  { k: 'customer', id: 'c_churn', who: 'A customer who stopped using you', title: 'Why did they stop?',
    setup: (x: any) => 'A customer who paid for six months quietly cancelled. They agreed to a 10-minute call.',
    qs: [
      { q: 'What do you try to learn?', a: ['What would win them back', 'The moment they stopped finding it useful', 'Whether price was the reason'], b: 1, ok: 0, why: 'The moment it stopped being useful tells you what to fix for everyone, not just them.' },
      { q: 'They say they forgot it existed after their champion left. You...', a: ['Shrug: people leave', 'Make sure every account has at least two people using it', 'Offer them a discount to return'], b: 1, ok: 2, why: 'One user per account is fragile. Getting a second person in is one of the best ways to stop churn.' },
    ] },
  // ---------- interview ----------
  { k: 'interview', id: 'i_star', who: 'A candidate from a big company', title: 'The impressive candidate',
    setup: (x: any) => 'A candidate from a famous company has a great CV. They want a 40% raise over their current salary.',
    qs: [
      { q: 'What do you ask?', a: ['"Tell me about something you built from nothing"', '"Why do you want to leave?"', '"Can you start next week?"'], b: 0, ok: 1, why: 'Big-company people often had a team and tools around them. You need someone who can build with very little.' },
      { q: 'They ask for the raise in cash only. You...', a: ['Pay it to land them', 'Offer a smaller cash raise plus ESOPs, and explain the upside', 'Walk away'], b: 1, ok: 2, why: 'Cash is your scarcest thing. People who believe in the company take part of the reward in ownership.' },
    ] },
  { k: 'interview', id: 'i_friend', who: 'Your friend from college', title: 'Hiring a friend',
    setup: (x: any) => 'An old friend asks for a job. They are kind and smart, but have never done this kind of work.',
    qs: [
      { q: 'How do you decide?', a: ['Hire them: trust matters most', 'Interview them like anyone else, with the same test', 'Say no to friends, always'], b: 1, ok: 2, why: 'Same bar for everyone. It protects the friendship too: if they get the job, nobody doubts why.' },
      { q: 'They do well on the test. One more step?', a: ['Agree now how you will give each other hard feedback', 'None, just start', 'Give them a senior title to be nice'], b: 0, ok: 1, why: 'Talk about hard feedback before you need it. Inflated titles are hard to take back.' },
    ] },
  { k: 'interview', id: 'i_quiet', who: 'A quiet engineer', title: 'The quiet candidate',
    setup: (x: any) => 'A candidate was nervous and quiet in the interview, but their take-home work was the best you have seen.',
    qs: [
      { q: 'What matters most here?', a: ['How confident they were in the room', 'The quality of the work they did', 'Whether the team liked them in five minutes'], b: 1, ok: 2, why: 'You are hiring for the work. Interview confidence and job skill are different things.' },
      { q: 'Before an offer, you...', a: ['Call two people they worked with', 'Make the offer right now', 'Ask them to do a second unpaid project'], b: 0, ok: 1, why: 'References from real colleagues tell you how someone works. Long unpaid tests drive good people away.' },
    ] },
  // ---------- investor ----------
  { k: 'investor', id: 'v_coffee', who: 'A partner at a seed fund', title: 'Coffee with an investor',
    setup: (x: any) => 'A partner from a well-known fund agreed to a 20-minute coffee. You are not raising yet.',
    qs: [
      { q: 'How do you open?', a: ['Pitch the full deck', 'Share one number that is moving and what you learned from it', 'Ask how much they usually invest'], b: 1, ok: 0, why: 'You are building a relationship. One real number and an honest lesson is more memorable than a deck.' },
      { q: 'They ask what worries you most. You...', a: ['"Nothing, it is going great"', 'Name the real risk and what you are doing about it', 'Change the subject'], b: 1, ok: 2, why: 'Investors back founders who see risks clearly. "Nothing worries me" is a red flag.' },
    ] },
  { k: 'investor', id: 'v_update', who: 'Your existing angel investor', title: 'A monthly update to your investors',
    setup: (x: any) => 'It was a bad month: growth stalled and a key person left. Your investor update is due.',
    qs: [
      { q: 'What do you send?', a: ['Skip this month\'s update', 'The numbers, the bad news first, and one specific ask', 'Only the good news'], b: 1, ok: 2, why: 'Investors hate surprises more than bad news. A clear ask turns them into help.' },
      { q: 'Your ask is...', a: ['"Any help is welcome"', '"Intros to two heads of sales you would trust"', '"More money, soon"'], b: 1, ok: 0, why: 'Specific asks get answered. Vague ones get a thumbs-up and nothing else.' },
    ] },
  { k: 'investor', id: 'v_terms', who: 'An angel investor', title: 'A quick offer over coffee',
    setup: (x: any) => 'An angel loves your story and offers money on the spot, but wants 25% of the company for a small cheque.',
    qs: [
      { q: 'Your reply?', a: ['Accept: money in the bank', '"Thank you. That is more than we are giving for this amount. Could we talk about 5 to 8%?"', 'Walk out'], b: 1, ok: 2, why: 'Too much equity early makes the company hard to fund later. Stay polite and say what is normal.' },
      { q: 'They say others will invest if they do. You...', a: ['Ask who, and check with those people', 'Trust them', 'Ask for the money today'], b: 0, ok: 1, why: 'Check claims about other investors. A "lead" nobody follows is common.' },
    ] },
];

/** The kinds available in a phase: no interviews before the campus, where there is no hiring yet. */
export const dayKinds = (phase: any) => (phase === 'hq' ? ['sales', 'customer', 'interview', 'investor'] : ['sales', 'customer', 'investor']);
