import { RAMADAN } from '../economy.ts';
/* Country-only content. Each country has its own garage cards (early decisions), campus events
   (later decisions), investor questions and IPO questions. India's content lives in core.ts and is
   tagged; nothing here is shown outside its own country.

   Shapes match core.ts:
     card/event: { id, title, text, grp?: 'tech' | 'goods', c: [choice, choice, ...] }
     choice:     { l, fx?, t } or { l, odds, win: { fx, t }, lose: { fx, t } }
     fx keys:    cash, cashPct, users, usersPct, hype, morale, own
   Money in fx is in game units (the engine converts to local money for display). Text avoids
   hard-coded amounts so it reads right in every currency. */

type Fx = Record<string, number>;
type Choice = { l: string; fx?: Fx; t?: string; odds?: number; win?: { fx: Fx; t: string }; lose?: { fx: Fx; t: string }; later?: string };
export type Ev = { id: string; title: string; text: string; grp?: 'tech' | 'goods'; when?: (S: any) => boolean; city?: string; c: Choice[] };
export type Q = { q: string; a: any[] };
export type Local = { cards: Ev[]; events: Ev[]; qs: Q[]; qsIpo: Q[]; stall: string; rivals: string[] };

const US: Local = {
  rivals: ['Swiftlark','Prestolane','Boltly','Cartwhistle','Zestwick Labs','Spryfoot','Dashwren','Quickly Inc','Snaptrot','Gritlane'],
  stall: 'COFFEE',
  cards: [
    { id: 'us_83b', title: 'The 30-day tax deadline', text: 'Your lawyer reminds you: you have 30 days after your founder shares are issued to file an 83(b) election with the IRS.', c: [
      { l: 'File it today, by certified mail', fx: { cash: -8000, morale: 3 }, t: 'Done. Your shares are taxed now, at almost nothing, instead of as they vest.' },
      { l: 'Sounds like paperwork. Later.', fx: { morale: -6 }, t: 'Day 31 passes. Every share that vests from now on is taxable income. Your accountant sighs.' }] },
    { id: 'us_de', title: 'Delaware or your home state?', text: 'You formed an LLC to get started. Every investor you meet asks if you are a Delaware C-corp.', c: [
      { l: 'Convert to a Delaware C-corp', fx: { cash: -250000, hype: 6 }, t: 'Clean structure, standard documents. Investors stop asking.' },
      { l: 'Stay an LLC until you raise', fx: { morale: 2, hype: -4 }, t: 'Cheaper now, but one investor says "come back when you have converted".' }] },
    { id: 'us_safe', title: 'An angel offers a SAFE', text: 'A former boss will write a cheque on a post-money SAFE, with a valuation cap you think is a little low.', c: [
      { l: 'Take it, speed matters', fx: { cash: 1200000, own: -3, morale: 4 }, t: 'Signed on a standard SAFE in ten minutes.' },
      { l: 'Ask for a higher cap', odds: .5, win: { fx: { cash: 1200000, own: -2 }, t: 'She agrees. Same cheque, less dilution.' }, lose: { fx: { hype: -3 }, t: 'She passes, politely. "Ping me next round."' } }] },
    { id: 'us_yc', title: 'An interview at a top accelerator', text: 'Ten minutes, three partners, rapid-fire questions. If you get in: money, a famous demo day, and 7% of your company.', c: [
      { l: 'Prepare hard and go', odds: .3, win: { fx: { cash: 4000000, own: -7, hype: 14 }, t: 'The call comes that evening. You are in the batch.' }, lose: { fx: { morale: -4 }, t: 'A kind rejection email. Lots of great companies got one.' } },
      { l: 'Skip it, keep building', fx: { users: 150 }, t: 'You spend the week shipping instead.' }] },
    { id: 'us_h1b', grp: 'tech', title: 'Your best candidate needs a visa', text: 'The strongest engineer you have interviewed is on a student visa and needs an H-1B, which is a lottery.', c: [
      { l: 'Sponsor her and enter the lottery', odds: .35, win: { fx: { cash: -400000, morale: 8 }, t: 'Her number came up. She starts in October.' }, lose: { fx: { cash: -250000, morale: -4 }, t: 'Not selected this year. You hire her as a remote contractor in Canada instead.' } },
      { l: 'Hire someone already authorized', fx: { morale: 1 }, t: 'A solid hire, if not quite as sharp.' }] },
    { id: 'us_tax', grp: 'goods', title: 'Sales tax in every state', text: 'You now sell enough in several states that you owe sales tax there too, not just at home.', c: [
      { l: 'Register and use sales-tax software', fx: { cash: -180000, morale: 2 }, t: 'Each state is filed automatically. Boring and safe.' },
      { l: 'Ignore it for now', odds: .5, win: { fx: { morale: 2 }, t: 'Nobody notices, yet.' }, lose: { fx: { cash: -700000, hype: -3 }, t: 'A state sends a bill for back taxes, plus penalties.' } }] },
    { id: 'us_amz', grp: 'goods', title: 'The biggest online marketplace wants you as a vendor', text: 'It offers to buy your stock wholesale and sell it under its own listing.', c: [
      { l: 'Become a vendor', fx: { users: 1500, cashPct: -4 }, t: 'Huge volume, thinner margins, and the marketplace sets the price.' },
      { l: 'Stay a third-party seller', fx: { users: 400, hype: 3 }, t: 'You keep control of price and brand.' }] },
    { id: 'us_health', title: 'Health insurance for the team', text: 'Your first two hires ask about health insurance. In the US, it is part of every serious offer.', c: [
      { l: 'Buy a small-group plan', fx: { cash: -300000, morale: 9 }, t: 'Everyone is covered. One hire says it is why she stayed.' },
      { l: 'Give a monthly stipend instead', fx: { cash: -120000, morale: 2 }, t: 'Cheaper. They shop the marketplace themselves.' }] },
  ],
  events: [
    { id: 'us_franchise', title: 'A scary Delaware tax bill', text: 'Delaware says you owe a franchise tax in the tens of thousands of dollars. Founders on forums say to recalculate.', c: [
      { l: 'Recalculate with the assumed par value method', odds: 0.8, win: { fx: { cash: -40000, morale: 2 }, t: 'The real bill is a few hundred dollars. Classic Delaware.' }, lose: { fx: { cash: -950000, morale: -3 }, t: 'A number was missing from your filing. You pay the full bill plus a late fee.' } },
      { l: 'Just pay it', fx: { cash: -900000, morale: -5 }, t: 'Your accountant later tells you it should have been a few hundred.' }] },
    { id: 'us_rd', title: 'The R&D tax credit', text: 'Your engineering salaries qualify for the federal R&D credit, which startups can set against payroll taxes.', c: [
      { l: 'Claim it with a specialist firm', fx: { cash: 600000 }, t: 'A real refund against payroll taxes, minus the firm\'s fee.' },
      { l: 'Too much paperwork', fx: { morale: 1 }, t: 'You leave the money on the table.' }] },
    { id: 'us_soc2', grp: 'tech', title: 'The enterprise deal needs SOC 2', text: 'A big company wants to sign, but its security team needs a SOC 2 report first.', c: [
      { l: 'Start the audit now', fx: { cash: -900000, users: 300, hype: 5 }, t: 'Six months of policies and evidence. The deal closes.' },
      { l: 'Send a security questionnaire instead', odds: .4, win: { fx: { users: 300 }, t: 'They accept it, this time.' }, lose: { fx: { hype: -4 }, t: 'Procurement says no report, no contract.' } }] },
    { id: 'us_troll', title: 'A patent troll writes', text: 'A company that makes nothing claims your product infringes its patent and offers to "license" it to you.', c: [
      { l: 'Fight it with a lawyer', odds: .65, win: { fx: { cash: -500000, hype: 4 }, t: 'They drop it when they see you will not fold.' }, lose: { fx: { cash: -1500000, morale: -6 }, t: 'Months of legal fees before they go away.' } },
      { l: 'Settle quietly', fx: { cash: -800000, morale: -3 }, t: 'Cheaper than a lawsuit. It still stings.' }] },
    { id: 'us_tariff', grp: 'goods', title: 'New tariffs on your imports', text: 'New tariffs hit the components you import. Your costs jump overnight.', c: [
      { l: 'Raise prices a little', fx: { cashPct: 3, usersPct: -4 }, t: 'Most customers stay. Some switch.' },
      { l: 'Find a domestic supplier', fx: { cash: -600000, morale: 3 }, t: 'Pricier at first, but no more surprises at the port.' },
      { l: 'Absorb it', fx: { cashPct: -6 }, t: 'Your margin takes the hit this quarter.' }] },
    { id: 'us_layoffs', title: 'Big Tech layoffs', text: 'A large tech company has laid off thousands. Great people are suddenly looking.', c: [
      { l: 'Hire two senior people', fx: { cash: -1200000, morale: 6 }, t: 'Experience you could never have afforded last year.' },
      { l: 'Stay lean', fx: { morale: 1 }, t: 'You watch them join your rivals.' }] },
    { id: 'us_nyc', title: 'Open in New York?', text: 'A third of your customers are in New York. A small office there could close bigger deals.', c: [
      { l: 'Open a small office', fx: { cash: -1500000, users: 600, hype: 5 }, t: 'Your first East Coast team is in a shared space in Manhattan.' },
      { l: 'Fly out once a month', fx: { cash: -200000, users: 150 }, t: 'Red-eye flights and lots of coffee.' }] },
  ],
  qs: [
    { q: '"Are you a Delaware C-corp with a clean cap table?"', a: [['Yes: Delaware, standard SAFEs, every 83(b) filed', 14], ['We are an LLC, can we fix that later?', -8]] },
    { q: '"How does this get to $100 million in revenue?"', a: [['Bottom-up: customers times price, city by city', 16], ['The market is a trillion dollars, we only need 1%', -10]] },
    { q: '"Why now?"', a: [['Show what changed in the last two years that makes this possible', 15], ['"It is a great idea"', -6]] },
  ],
  qsIpo: [
    { q: 'The SEC comments on the losses in your S-1.', a: [['Disclose everything, with a clear path to profit', 20], ['Bury it in the risk factors', -15]] },
    { q: 'Nasdaq or the New York Stock Exchange?', a: [['Pick the one whose investors know your sector', 12], ['Whichever rings the louder bell', -4]] },
  ],
};

const UK: Local = {
  rivals: ['Brisklow','Nipperkin','Sharpe & Co','Snaptrot UK','Sprightly Row','Swiftfoot','Hastings Labs','Dart','Kestrel','Zoomabout'],
  stall: 'TEA',
  cards: [
    { id: 'uk_seis', title: 'SEIS advance assurance', text: 'Angels love SEIS: they get 50% income tax relief on what they invest. HMRC can confirm you qualify before they invest.', c: [
      { l: 'Apply for advance assurance', fx: { cash: -60000, hype: 7 }, t: 'HMRC approves. Two angels commit the same week.' },
      { l: 'Raise without it', odds: .4, win: { fx: { cash: 600000, own: -3 }, t: 'One angel invests anyway.' }, lose: { fx: { hype: -4 }, t: 'Every angel asks the same question: "Is it SEIS-eligible?"' } }] },
    { id: 'uk_ch', title: 'Your Companies House confirmation statement', text: 'Companies House needs your yearly confirmation statement. It takes ten minutes and costs very little.', c: [
      { l: 'File it now', fx: { cash: -3000, morale: 1 }, t: 'Filed. Your company stays in good standing.' },
      { l: 'Forget about it', odds: .5, win: { fx: {}, t: 'You remember just in time.' }, lose: { fx: { hype: -6, morale: -4 }, t: 'A letter warns your company could be struck off the register.' } }] },
    { id: 'uk_vat', grp: 'goods', title: 'You crossed the VAT threshold', text: 'Your sales passed the VAT registration threshold. You must register and charge 20% VAT.', c: [
      { l: 'Register and raise prices', fx: { cashPct: 4, usersPct: -5 }, t: 'Prices go up. A few shoppers notice.' },
      { l: 'Register and absorb the VAT', fx: { cashPct: -8, morale: 2 }, t: 'Prices stay the same. Margins shrink.' }] },
    { id: 'uk_grant', title: 'An Innovate UK grant', text: 'Innovate UK is running a Smart grant competition. It is competitive, but the money does not cost equity.', c: [
      { l: 'Write a strong application', odds: .25, win: { fx: { cash: 2500000, hype: 6 }, t: 'Funded. Non-dilutive money for a full year of R&D.' }, lose: { fx: { morale: -3 }, t: 'A near miss. The feedback is useful.' } },
      { l: 'Skip it', fx: { users: 100 }, t: 'You spend the time selling instead.' }] },
    { id: 'uk_ir35', title: 'Is your contractor really a contractor?', text: 'Your designer works full time, only for you, on your schedule. Under IR35 rules, HMRC may see them as an employee.', c: [
      { l: 'Make them an employee', fx: { cash: -200000, morale: 6 }, t: 'PAYE, a pension and holidays. They are delighted.' },
      { l: 'Keep invoicing', odds: .6, win: { fx: {}, t: 'Nothing happens.' }, lose: { fx: { cash: -600000 }, t: 'HMRC asks for unpaid tax and National Insurance.' } }] },
    { id: 'uk_visa', grp: 'tech', title: 'A great hire needs a visa', text: 'Your top candidate needs a Skilled Worker visa. You would need a sponsor licence first.', c: [
      { l: 'Get a sponsor licence', fx: { cash: -500000, morale: 6 }, t: 'Weeks of paperwork, but she starts next quarter.' },
      { l: 'Hire locally', fx: { morale: 1 }, t: 'A good hire, though you think about the one that got away.' }] },
    { id: 'uk_strike', when: (S: any) => (S.team || 0) >= 2, title: 'Rail strike day', text: 'There is a rail strike tomorrow and half the team commutes by train.', c: [
      { l: 'Make it a remote day', fx: { morale: 4 }, t: 'Quiet focus. More gets done than usual.' },
      { l: 'Ask everyone to come in anyway', fx: { morale: -6, usersPct: 2 }, t: 'Two people spend four hours on replacement buses.' }] },
  ],
  events: [
    { id: 'uk_ni', title: 'Employer National Insurance goes up', text: 'The Budget raises the employer National Insurance rate. Every salary you pay just got more expensive.', c: [
      { l: 'Slow down hiring', fx: { morale: -2, cashPct: 2 }, t: 'Fewer hires this year.' },
      { l: 'Absorb it', fx: { cashPct: -4 }, t: 'Payroll costs rise. You keep the plan.' }] },
    { id: 'uk_rd', title: 'R&D tax relief', text: 'Your engineering work qualifies for R&D tax relief under the merged scheme.', c: [
      { l: 'Claim with an adviser', fx: { cash: 700000 }, t: 'A healthy credit, minus the adviser\'s fee.' },
      { l: 'Do it yourself', odds: .6, win: { fx: { cash: 850000 }, t: 'Your claim is accepted in full.' }, lose: { fx: { morale: -4 }, t: 'HMRC opens an enquiry. Months of questions.' } }] },
    { id: 'uk_eu', grp: 'goods', title: 'Customs paperwork for EU orders', text: 'Orders from France and Germany are stuck. Since Brexit, every parcel needs customs declarations.', c: [
      { l: 'Use an EU fulfilment partner', fx: { cash: -600000, users: 500 }, t: 'Stock ships from Rotterdam. Delivery in two days.' },
      { l: 'Stop selling to the EU for now', fx: { usersPct: -6, morale: 2 }, t: 'Simpler. Smaller.' }] },
    { id: 'uk_den', title: 'A television investor show calls', text: 'Producers want you on a show where founders pitch investors on camera.', c: [
      { l: 'Go on the show', odds: .5, win: { fx: { hype: 18, users: 800, own: -5 }, t: 'Two investors fight over you. Your website crashes.' }, lose: { fx: { hype: 6, morale: -6 }, t: 'No deal, but the episode still sends traffic.' } },
      { l: 'Decline', fx: {}, t: 'You keep your equity and your dignity.' }] },
    { id: 'uk_rates', title: 'Interest rates stay high', text: 'The Bank of England holds rates. Growth investors want profits, not just growth.', c: [
      { l: 'Cut burn by a fifth', fx: { cashPct: 4, morale: -5 }, t: 'Leaner. The board is happier.' },
      { l: 'Keep growing hard', fx: { hype: 3, cashPct: -4 }, t: 'You bet on growth.' }] },
    { id: 'uk_manc', title: 'A second office up north?', text: 'Manchester engineers cost less and the train to London is two hours.', c: [
      { l: 'Open in Manchester', fx: { cash: -1200000, morale: 4 }, t: 'A small, sharp northern team.' },
      { l: 'Stay in one office', fx: { morale: 1 }, t: 'Everyone stays in one room.' }] },
  ],
  qs: [
    { q: '"Do you have SEIS and EIS advance assurance?"', a: [['Yes, both approved by HMRC', 14], ['What is that?', -10]] },
    { q: '"Why not build this in the US instead?"', a: [['Win the UK and Europe first, then go to the US with proof', 15], ['"We will move to San Francisco soon"', -6]] },
    { q: '"How do you win in Europe?"', a: [['One market at a time, starting with the closest fit', 14], ['"Europe is basically one market"', -9]] },
  ],
  qsIpo: [
    { q: 'The FCA reviews your prospectus and asks about the losses.', a: [['Disclose everything, with a clear path to profit', 20], ['Bury it in the risk factors', -15]] },
    { q: 'List in London or New York?', a: [['Make the case for London, where your customers are', 12], ['"Whichever gives the highest valuation"', 0, .5, 15, -12]] },
  ],
};

const SG: Local = {
  rivals: ['Kancheong Labs','Lepak','Swee','Steady Lah','Zoomlah','Bojio Labs','Merli','Kampong Co','Kuai Lane','Sedap'],
  stall: 'KOPI',
  cards: [
    // only with a co-founder (Priya, she). A returnee's Priya is a local founder, so she needs no pass.
    { id: 'sg_ep', when: (S: any) => S.flags?.priya === 'cofounder' && S.origin !== 'returnee', title: 'Your co-founder needs an EntrePass', text: 'Your co-founder is not a citizen or resident. To run the company here, she needs an EntrePass.', c: [
      { l: 'Apply with a strong business plan', odds: .7, win: { fx: { morale: 8 }, t: 'Approved. She moves over next month.' }, lose: { fx: { morale: -6 }, t: 'Rejected. You reapply with more traction.' } },
      { l: 'She works remotely for now', fx: { morale: -2 }, t: 'Time zones and video calls.' }] },
    { id: 'sg_grant', title: 'A government startup grant', text: 'Startup SG matches early founders\' money with a small grant and mentoring.', c: [
      { l: 'Apply through an approved partner', odds: .5, win: { fx: { cash: 1200000, hype: 4 }, t: 'Approved. Matched money and a mentor.' }, lose: { fx: { morale: -2 }, t: 'Not this round.' } },
      { l: 'Skip it', fx: { users: 100 }, t: 'You stay focused on customers.' }] },
    { id: 'sg_cpf', title: 'CPF for your first hires', text: 'Your first local hires are on payroll. You must pay employer CPF contributions on top of their salaries.', c: [
      { l: 'Set up payroll properly', fx: { cash: -150000, morale: 5 }, t: 'Payslips, CPF and leave, all automatic.' },
      { l: 'Pay them as freelancers', odds: .5, win: { fx: {}, t: 'For now, nobody asks.' }, lose: { fx: { cash: -500000, hype: -4 }, t: 'An employee complains. You owe back contributions and a fine.' } }] },
    { id: 'sg_hawker', grp: 'goods', title: 'The hawker centre test', text: 'A hawker stall owner offers to sell your product at his stall for a month.', c: [
      { l: 'Try it', fx: { users: 300, hype: 4, cash: -200000, morale: -2 }, t: 'Aunties and office workers become your first fans.' },
      { l: 'Stick to online sales', fx: { users: 100 }, t: 'Cleaner numbers, fewer stories.' }] },
    { id: 'sg_asean', title: 'Jakarta is calling', text: 'A big Indonesian distributor wants to take you to Jakarta, a market many times bigger than Singapore.', c: [
      { l: 'Go with them', odds: .5, win: { fx: { users: 1500, hype: 8 }, t: 'Indonesia takes off. Your team learns Bahasa phrases.' }, lose: { fx: { cash: -800000, morale: -4 }, t: 'Licences and partners take longer than promised.' } },
      { l: 'Win Singapore first', fx: { users: 200 }, t: 'Patient. Possibly too patient.' }] },
    { id: 'sg_gst', title: 'GST registration', text: 'Your yearly sales are heading past the GST registration threshold. You will have to charge 9% GST.', c: [
      { l: 'Register early and plan prices', fx: { cash: -50000, morale: 2 }, t: 'No surprises when you cross it.' },
      { l: 'Wait until you must', fx: { cashPct: -3 }, t: 'A rushed price change when it happens.' }] },
  ],
  events: [
    { id: 'sg_mas', grp: 'tech', title: 'The regulatory sandbox', text: 'The Monetary Authority of Singapore invites you to test a new feature in its regulatory sandbox.', c: [
      { l: 'Join the sandbox', fx: { cash: -300000, hype: 8, users: 300 }, t: 'You test safely with real customers.' },
      { l: 'Launch without it', odds: .5, win: { fx: { users: 500 }, t: 'It works.' }, lose: { fx: { hype: -8 }, t: 'A regulator asks you to pause.' } }] },
    { id: 'sg_edg', title: 'An Enterprise Development Grant', text: 'Enterprise Singapore can fund a large share of a qualifying growth project.', c: [
      { l: 'Apply for a regional expansion project', fx: { cash: 1500000, hype: 3, morale: -4 }, t: 'Approved. It pays for most of your expansion costs.' },
      { l: 'Not worth the reporting', fx: {}, t: 'You keep things simple.' }] },
    { id: 'sg_ep2', title: 'Hiring from abroad gets harder', text: 'The Employment Pass points test now weighs salary, qualifications and how diverse your team is.', c: [
      { l: 'Hire more locally', fx: { cash: -500000, morale: 4 }, t: 'Local talent costs more, but no visa risk.' },
      { l: 'Pay up for a strong pass application', odds: .6, win: { fx: { morale: 4 }, t: 'Approved.' }, lose: { fx: { morale: -5 }, t: 'Rejected. The role stays open.' } }] },
    { id: 'sg_grab', title: 'A super-app partnership', text: 'A regional super-app offers to put you inside its app, for a share of every sale.', c: [
      { l: 'Partner', fx: { users: 1800, cashPct: -3 }, t: 'Millions of eyeballs. Thinner margins.' },
      { l: 'Build your own channel', fx: { hype: 4 }, t: 'Slower, but the customers are yours.' }] },
    { id: 'sg_tender', title: 'A government tender', text: 'A government agency has opened a tender for exactly what you build.', c: [
      { l: 'Bid', odds: .35, win: { fx: { cash: 2200000, hype: 6 }, t: 'You win. A reference customer every buyer respects.' }, lose: { fx: { morale: -3 }, t: 'An incumbent wins on price.' } },
      { l: 'Skip it', fx: {}, t: 'Tenders take months.' }] },
    { id: 'sg_rent', title: 'Office rent jumps', text: 'Your landlord at one-north wants a big increase at renewal.', c: [
      { l: 'Move to a cheaper co-working space', fx: { cashPct: 3, morale: -3 }, t: 'Smaller desks, lower bills.' },
      { l: 'Pay it', fx: { cashPct: -3 }, t: 'You stay put.' }] },
  ],
  qs: [
    { q: '"Singapore is small. How big is this regionally?"', a: [['Singapore is the launchpad: Indonesia, Vietnam, then the Philippines', 16], ['"Singapore alone is enough"', -10]] },
    { q: '"How will you hire engineers here?"', a: [['A local core team plus a regional hub', 13], ['"We will figure out passes later"', -8]] },
  ],
  qsIpo: [
    { q: 'SGX or a US listing?', a: [['SGX, close to your customers, with a dual-listing plan', 12], ['"Wherever the valuation is highest"', 0, .5, 15, -12]] },
    { q: 'The exchange regulator asks about your losses.', a: [['Disclose everything, with a clear path to profit', 20], ['Bury it in the risk factors', -15]] },
  ],
};

const AE: Local = {
  rivals: ['Sareea','Wusool Now','Saqr Yard Labs','Oasis','Dunes','Kawkab Go','Mashrabiya Labs','Ahlain Go','Nashab','Jisr Lane'],
  stall: 'KARAK',
  cards: [
    { id: 'ae_zone', title: 'Free zone or mainland?', text: 'A free zone gives you full foreign ownership and easy setup. A mainland licence lets you sell anywhere in the country directly.', c: [
      { l: 'Free zone licence', fx: { cash: -250000, morale: 3 }, t: 'Set up in days. Some government contracts need a local distributor.' },
      { l: 'Mainland licence', fx: { cash: -500000, users: 300 }, t: 'More paperwork, but you can sell to anyone.' }] },
    { id: 'ae_ct', title: 'Corporate tax registration', text: 'The country now has a 9% corporate tax on profits above a threshold, and every company must register.', c: [
      { l: 'Register on time', fx: { cash: -30000, morale: 1 }, t: 'Registered. Small businesses can claim relief.' },
      { l: 'Miss the deadline', fx: {}, later: 'latePenalty', t: 'You keep building. Nobody has asked yet.' }] },
    { id: 'ae_gv', title: 'A golden visa', text: 'Founders of growing startups can apply for a ten-year golden visa.', c: [
      { l: 'Apply', fx: { cash: -150000, morale: 6 }, t: 'Ten years of certainty. Your family moves over.' },
      { l: 'Stay on your company visa', fx: {}, t: 'It works, for now.' }] },
    { id: 'ae_ramadan', /* only in the month before Ramadan or the month it starts (it moves ~11 days a year); it used to show months after Eid */ when: (S: any) => { const t = (S.sm || 0) + (S.month || 1) - 1, m = ((t % 12) + 12) % 12, y = (S.sy || 2026) + Math.floor(t / 12), r = RAMADAN[y], n = RAMADAN[y + 1]; return !!(r && (m === r[0] || m === r[0] - 1)) || !!(n && n[0] === 0 && m === 11) }, title: 'Ramadan hours', text: 'Ramadan starts next week. Working hours get shorter, and evenings get busier.', c: [
      { l: 'Shift to shorter days and evening launches', fx: { morale: 6, users: 300 }, t: 'Your iftar-time campaign does better than any other this year.' },
      { l: 'Keep business as usual', fx: { morale: -5, usersPct: 2 }, t: 'The team is tired and the campaign misses the mood.' }] },
    { id: 'ae_saudi', title: 'A Saudi customer', text: 'A large Saudi company wants to buy, but prefers suppliers with a presence in Riyadh.', c: [
      { l: 'Open a small Riyadh office', fx: { cash: -1500000, users: 800, hype: 6 }, t: 'A big market opens up.' },
      { l: 'Serve them from the UAE', odds: .4, win: { fx: { users: 300 }, t: 'They sign anyway.' }, lose: { fx: { hype: -3 }, t: 'They pick a rival with a Riyadh office.' } }] },
    { id: 'ae_vat', grp: 'goods', title: 'VAT registration', text: 'Your sales passed the VAT threshold. You need to register and charge 5% VAT.', c: [
      { l: 'Register now', fx: { cash: -30000, cashPct: 2 }, t: 'Small price change. Done properly.' },
      { l: 'Delay it', fx: {}, later: 'latePenalty', t: 'Your prices stay lower for now.' }] },
  ],
  events: [
    { id: 'ae_gitex', title: 'GITEX week', text: 'The region\'s biggest tech show is in town. Every investor and buyer is here for a week.', c: [
      { l: 'Book a stand', fx: { cash: -700000, hype: 10, users: 400 }, t: 'Three days of demos. A pile of business cards.' },
      { l: 'Walk the floor and set meetings', fx: { cash: -50000, hype: 4 }, t: 'Cheaper, and still useful.' }] },
    { id: 'ae_summer', when: (S: any) => { const m = (((S.sm || 0) + (S.month || 1) - 1) % 12 + 12) % 12; return m === 5 || m === 6 }, title: 'The summer slowdown', text: 'In July and August, half your customers travel abroad and decisions stall.', c: [
      { l: 'Use the quiet months to build', fx: { morale: 4, users: -100 }, t: 'You ship your roadmap while sales are slow.' },
      { l: 'Push hard for summer deals', fx: { morale: -4, users: 150 }, t: 'A few deals close. Most "after the summer".' }] },
    { id: 'ae_quota', title: 'Hiring Emirati talent', text: 'As you grow, rules require a share of skilled roles to go to Emirati nationals.', c: [
      { l: 'Hire and train two Emirati graduates', fx: { cash: -900000, morale: 5 }, t: 'Great hires. A government programme helps with salaries.' },
      { l: 'Wait until you must', odds: .5, win: { fx: {}, t: 'You are under the size limit, for now.' }, lose: { fx: { cash: -600000 }, t: 'A fine for missing the quota.' } }] },
    // only for a company based outside Abu Dhabi: the fund asks it to move there
    { id: 'ae_swf', when: (S) => !['Abu Dhabi', 'ADGM', 'Masdar City', 'Yas Island', 'Al Ain'].includes(S.city), title: 'A sovereign fund calls', text: 'A government-backed fund wants to invest, and wants your regional HQ in Abu Dhabi.', c: [
      { l: 'Take the money and move the HQ', fx: { cash: 4000000, own: -6, hype: 8 }, t: 'A big cheque and a strong backer.' },
      { l: 'Stay where you are', fx: { hype: 2 }, t: 'You keep your options open.' }] },
    { id: 'ae_rent', title: 'Dubai rents surge', text: 'Your team\'s apartment rents are rising fast. Two people ask for raises.', c: [
      { l: 'Give housing allowances', fx: { cash: -500000, morale: 7 }, t: 'Everyone stays.' },
      { l: 'Hold salaries', fx: { morale: -7 }, t: 'One engineer starts interviewing.' }] },
  ],
  qs: [
    { q: '"How will you win Saudi Arabia?"', a: [['A Riyadh office and a local partner within a year', 16], ['"Saudi is basically the same as Dubai"', -10]] },
    { q: '"Free zone or mainland, and why?"', a: [['Explain the trade-off and how you sell to government', 13], ['"Our lawyer picked one"', -6]] },
  ],
  qsIpo: [
    { q: 'Dubai or Abu Dhabi exchange, or abroad?', a: [['A local listing, close to regional investors', 12], ['"Wherever the valuation is highest"', 0, .5, 15, -12]] },
    { q: 'The regulator asks about your losses.', a: [['Disclose everything, with a clear path to profit', 20], ['Bury it in the risk factors', -15]] },
  ],
};

const NG: Local = {
  rivals: ['Osiso Now','Wahala Labs','Ngwa Now','Gbosa','Maza Maza Go','Gidi','Eko Labs','Danfo','Kpakpa','Ojo'],
  stall: 'SUYA',
  cards: [
    { id: 'ng_cac', title: 'Register with the CAC', text: 'Investors and banks need you registered as a limited company with the Corporate Affairs Commission.', c: [
      { l: 'Register properly with a lawyer', fx: { cash: -150000, hype: 4 }, t: 'Your certificate arrives. Banks take you seriously.' },
      { l: 'Stay a business name for now', fx: { hype: -3 }, t: 'Cheaper, but investors want a limited company.' }] },
    { id: 'ng_power', title: 'Another power cut', text: 'The grid is down again. Your office and servers need power all day.', c: [
      { l: 'Buy solar panels and an inverter', fx: { cash: -900000, morale: 6 }, t: 'Quiet, clean power. No more fuel runs.' },
      { l: 'Run a diesel generator', fx: { cash: -300000, morale: -2 }, t: 'Loud and costly to fuel, but it works today.' }] },
    { id: 'ng_fx', title: 'The naira drops', text: 'The naira falls sharply. Everything you pay for in dollars, like cloud bills and imports, just got more expensive.', c: [
      { l: 'Move costs to local suppliers', fx: { cash: -200000, morale: 2 }, t: 'Less exposure to the next drop.' },
      { l: 'Raise prices', fx: { cashPct: 5, usersPct: -6 }, t: 'Customers grumble, then accept it.' }] },
    { id: 'ng_traffic', city: 'Lagos', when: (S: any) => (S.team || 0) >= 2, title: 'Lagos traffic', text: 'Your team spends four hours a day in Lagos traffic.', c: [
      { l: 'Go hybrid: three days at home', fx: { morale: 8 }, t: 'Happier team, same output.' },
      { l: 'Everyone in, every day', fx: { morale: -7, usersPct: 2 }, t: 'Two people start looking for remote jobs.' }] },
    { id: 'ng_ndpa', grp: 'tech', title: 'The data protection law', text: 'The Nigeria Data Protection Act applies to you. You need a compliance audit and a data officer.', c: [
      { l: 'Get compliant', fx: { cash: -300000, hype: 4 }, t: 'Banks and enterprises can now buy from you.' },
      { l: 'Not yet', odds: .6, win: { fx: {}, t: 'Nothing happens, yet.' }, lose: { fx: { cash: -800000, hype: -5 }, t: 'The data commission opens an investigation.' } }] },
    { id: 'ng_port', grp: 'goods', title: 'Stuck at the port', text: 'Your imported packaging is stuck in clearing at Apapa. Agents say "it will take time".', c: [
      { l: 'Pay a licensed clearing agent', fx: { cash: -400000, users: 200 }, t: 'Cleared in a week. Production restarts.' },
      { l: 'Switch to local packaging', fx: { cash: -150000, morale: 3 }, t: 'Slightly rougher, but always available.' }] },
  ],
  events: [
    { id: 'ng_japa', title: 'Your engineers are leaving the country', text: 'Two senior engineers have job offers abroad. Many young professionals are emigrating.', c: [
      { l: 'Offer dollar-linked pay and remote options', fx: { cash: -1000000, morale: 8 }, t: 'Both stay, for now.' },
      { l: 'Let them go and train juniors', fx: { morale: -5 }, t: 'Painful, but you build a training pipeline.' }] },
    { id: 'ng_fuel', title: 'Fuel prices jump', text: 'Petrol prices have more than doubled. Delivery and generator costs soar.', c: [
      { l: 'Switch your delivery fleet to electric bikes', fx: { cash: -1200000, hype: 6 }, t: 'An upfront cost, then much cheaper runs.' },
      { l: 'Pass the cost on', fx: { cashPct: 4, usersPct: -5 }, t: 'Customers understand. Mostly.' }] },
    { id: 'ng_cash', title: 'A cash shortage', text: 'Banks are short of naira notes. Customers who pay in cash cannot buy.', c: [
      { l: 'Push transfers and POS payments', fx: { users: 500, hype: 5, cashPct: -2 }, t: 'Customers switch to transfers. Many never go back.' },
      { l: 'Wait it out', fx: { usersPct: -8 }, t: 'Sales dip for a month.' }] },
    { id: 'ng_cable', grp: 'tech', title: 'An undersea cable is cut', text: 'Internet across West Africa slows to a crawl after an undersea cable is damaged.', c: [
      { l: 'Add a second provider and a local cache', fx: { cash: -400000, morale: 3 }, t: 'Slower, but still up. Rivals go dark.' },
      { l: 'Apologize and wait', fx: { usersPct: -5, hype: -3 }, t: 'Customers churn for a week.' }] },
    { id: 'ng_ghana', title: 'Expand to Ghana?', text: 'A partner in Accra wants to bring you to Ghana.', c: [
      { l: 'Go', odds: .55, win: { fx: { users: 1200, hype: 6 }, t: 'Accra takes off.' }, lose: { fx: { cash: -900000 }, t: 'Licences take a year. You pause.' } },
      { l: 'Win Nigeria first', fx: { users: 200 }, t: 'Two hundred million people is plenty to start.' }] },
    { id: 'ng_label', title: 'The Startup Act label', text: 'You can apply to be a labelled startup under the Nigeria Startup Act, which brings incentives and support.', c: [
      { l: 'Apply', fx: { cash: -50000, hype: 5 }, t: 'Labelled. Some tax and funding doors open.' },
      { l: 'Skip it', fx: {}, t: 'Not this year.' }] },
  ],
  qs: [
    { q: '"How do you handle currency risk?"', a: [['Local suppliers, some dollar revenue, and a hedge plan', 16], ['"The naira will recover"', -10]] },
    { q: '"Why Lagos first?"', a: [['Show the density of customers and talent', 13], ['"It is where we live"', -5]] },
    { q: '"What about power and logistics?"', a: [['Solar, backup internet and our own delivery partners', 14], ['"We will deal with it as it comes"', -8]] },
  ],
  qsIpo: [
    { q: 'List on the Nigerian Exchange or abroad?', a: [['The local exchange, with a plan for a dollar listing later', 12], ['"Wherever the valuation is highest"', 0, .5, 15, -12]] },
    { q: 'The SEC asks about your losses.', a: [['Disclose everything, with a clear path to profit', 20], ['Bury it in the risk factors', -15]] },
  ],
};

export const LOCAL: Record<string, Local> = { us: US, uk: UK, sg: SG, ae: AE, ng: NG };
