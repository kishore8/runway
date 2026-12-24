/*
 * Who the founder is when the story starts. The player picks one at the start; it decides the first
 * chapter, the money and buzz they start with, how the possible co-founder (cast id "priya") comes
 * in, and every later line that refers back to how it all began (the LinkedIn post, the pitch
 * answer, the anniversary, the funding-winter memory).
 *
 * Cast ids (names come from the player's country and city): vikram = the old boss or the person who
 * shaped your last chapter, amma = mother, dad = father, priya = possible co-founder, friend,
 * lakshmi = the family's accountant. x = {co, sector, city, prevCo, abroad}.
 *
 * start: cash multiplier on normal savings, hype and morale changes, flags.
 */
export const campusPitch: Record<string,string> = {
  "coffee": "The whole floor smells like coffee. Three hostels want a bag of our next roast.",
  "chips": "The canteen sold out of our samples before lunch. They want a price for fifty packs.",
  "skincare": "Everyone who tried our face wash wants a refill. We have six bottles left.",
  "shoes": "The running club wore our shoes for ten kilometres. Now they want every size.",
  "razor": "The barber near the gate kept our sample razor. He wants a box by Friday.",
  "ev": "Our prototype made it up the hill with two riders. The delivery guys want a test ride.",
  "solar": "The hostel warden gave us the electricity bill and the keys to the roof.",
  "upi": "The tea stall owner asked if our payment alert can speak louder than the kettle.",
  "health": "The campus clinic wants to try our video consultations during exam week.",
  "edtech": "Forty juniors came to our revision class. Now their friends want a second batch.",
  "food": "The mess shuts at nine. Last night we delivered thirty dinners after ten.",
  "qcom": "We timed a grocery run to the hostel gate. Eight minutes, even with the queue.",
  "logistics": "Three shops near campus asked if we can collect their parcels on the same trip.",
  "agri": "The mess will take tomatoes straight from the farm if we can deliver before breakfast.",
  "prop": "I found rooms for twelve classmates. This morning two landlords called me.",
  "saas": "Our agent matched a month of invoices in one night. The accountant wants a demo.",
  "aiglobal": "Our agent answered a US store's tickets overnight while they slept. They asked for an invoice in dollars.",
  "insure": "Six hostel staff asked us which term plan to buy. We explained it on one page and they all signed up.",
  "gaming": "Our horror story in Telugu has two thousand listeners on the hostel group. They want episode five tonight.",
  "deeptech": "Our drone found a lost dog in the campus forest in ten minutes. The college security office wants one."
}

export const ORIGINS: Record<string, any> = {
  laidoff: {
    n: 'Laid off', d: 'Six years at a big company, then a fifteen-minute call. Severance in the bank and a point to prove.',
    start: { cash: 1, hype: 0, morale: 0 },
    ch1: 'The Pink Slip',
    scene: (x: any) => [['vikram', 'Thanks for joining at short notice. As part of a global restructuring, your role has been impacted.'], ['vikram', 'HR will share the severance details. Your access ends at 9:17. I am sorry.'], ['you', 'Six years. Gone in a fifteen-minute call.'], ['amma', 'Come home for a few days. And there is a bank job opening I saw in the paper…'], ['priya', 'They let me go too. That idea you kept drawing on the sprint board? I am in, if you are.'], ['you', `I am going to build ${x.co}.`]],
    cofRole: 'Your ex tech lead',
    story: 'getting laid off and building anyway', pitch: 'Tell the layoff story, and what it taught you',
    year1: 'A year ago you carried a cardboard box out of your old office.', winter: 'I know exactly what a 9:02 am calendar invite feels like.',
    mom: 'A year ago you called me from the car park and said you were laid off.',
  },
  quit: {
    n: 'Quit a good job', d: 'A promotion on the table, and you walked away from it. More savings, and a family that thinks you have lost your mind.',
    start: { cash: 1.4, hype: 0, morale: 5 },
    ch1: 'The Resignation',
    scene: (x: any) => [['vikram', 'I have your resignation letter. Before you send it, we are offering you the team lead role and a 40% raise.'], ['you', 'Thank you. I have thought about it for a year.'], ['vikram', 'Startups fail. This offer will not be here next year.'], ['amma', 'You are leaving a job people would kill for? What will I tell your aunties?'], ['priya', 'If you are really doing it, I want to be the second person who quits.'], ['you', `Then let us build ${x.co}.`]],
    cofRole: 'Your old tech lead',
    story: 'walking away from a promotion to start up', pitch: 'Explain why you turned down the promotion',
    year1: 'A year ago you turned down the biggest raise of your life.', winter: 'I turned down a safe job once. I can make a hard call now.',
    mom: 'A year ago you told me you were leaving that good job. I did not sleep for a week.',
  },
  sidehustle: {
    n: 'Side hustle', d: 'You still have the job. You build after dinner, and the salary keeps coming. So does the work, and one day your manager will find the website.',
    start: { cash: 0.9, hype: 0, morale: -2 },
    ch1: 'The Night Shift',
    scene: (x: any) => [['vikram', 'Quick one before you go. Can you stay on for the release tonight? You look tired these days.'], ['you', 'I am fine. Long day, that is all.'], ['amma', 'You finish one job at seven and start another at nine. When do you sleep?'], ['priya', 'I saw when you save your files. Two in the morning, every night. Let me take some of those nights.'], ['you', `By day I work for them. By night I build ${x.co}.`]],
    cofRole: 'A teammate from your day job',
    story: 'building a company at night, after a day job', pitch: 'Show what you built in the evenings, with a full-time job',
    year1: 'A year ago you built this after dinner, with a job to be at by nine.', winter: 'I built this on four hours of sleep. I can live through a slow market.',
    mom: 'A year ago you had two jobs, and you told me you were sleeping well.',
  },
  student: {
    n: 'Student founder', d: 'Final year, placement season, and a side project people actually use. Little money, lots of energy, and parents counting on that job offer.',
    start: { cash: 0.6, hype: 8, morale: 10 },
    ch1: 'The Hostel Room',
    scene: (x: any) => [['friend', 'Placement interviews start Monday. Are you even going to show up?'], ['you', campusPitch[x.sector] || 'We have people waiting for our first order. I want to see if they will pay.'], ['dad', 'We took a loan for your fees. A company job first, then do what you like.'], ['priya', 'I am skipping placements too. Let us do this properly, not as a side project.'], ['you', `${x.co} is not a side project any more.`]],
    cofRole: 'Your classmate',
    story: 'skipping campus placements to build a startup from a hostel room', pitch: 'Show how you got users before graduating',
    year1: 'A year ago you skipped placement week.', winter: 'We started with nothing in a hostel room. We can survive on less again.',
    mom: 'A year ago you told us you were not taking the job offer. Your father did not speak to you for three days.',
  },
  heir: {
    n: 'Family business', d: 'Your family runs a successful business and expects you to take it over. You want to build your own. Family money helps, family pressure does not.',
    start: { cash: 2, hype: 0, morale: -3 },
    ch1: 'Not the Family Business',
    scene: (x: any) => [['dad', 'Thirty years I built this business so you would not have to start from zero.'], ['you', 'I know. I want to build something of my own.'], ['dad', 'Fine. Here is some money. If it fails in two years, you come back and run the shop.'], ['amma', 'Your father is proud. He will never say it.'], ['priya', 'Your cousin told me what you are planning. I have been waiting for someone to ask me.'], ['you', `${x.co} has two years to work.`]],
    cofRole: 'A friend of the family',
    story: 'turning down the family business to build something new', pitch: 'Explain what you learned from the family business',
    year1: 'A year ago your father gave you two years to prove it.', winter: 'My father survived three downturns. He taught me how to cut costs without panic.',
    mom: 'A year ago your father gave you two years. He asks me about your company every night.',
  },
  returnee: {
    n: 'Coming home', d: 'Years working abroad, savings in a stronger currency, and an idea for home. A great network overseas, and a market you have to relearn.',
    start: { cash: 1.6, hype: 4, morale: 0 },
    ch1: 'The Return',
    scene: (x: any) => [['you', `The flight lands in ${x.city}. Eight years abroad, and everything is faster than I remember.`], ['amma', 'You came back for good? Your room is exactly how you left it.'], ['friend', 'Welcome back. Everything you think you know about customers here is out of date.'], ['priya', 'I heard you were back. I know this market inside out. You know people with money abroad.'], ['you', `Then ${x.co} has both.`]],
    cofRole: 'An old friend',
    story: 'coming home after years abroad to build a company', pitch: 'Explain what you learned abroad that local founders miss',
    year1: 'A year ago you landed back home with two suitcases and a plan.', winter: 'I have seen winters abroad. The companies that survived stayed close to their customers.',
    mom: 'A year ago you came home. I still cannot believe you are here.',
    // outside India, the same story is moving to this country to build
    alt: { n: 'Moved here to build', d: 'You moved to this country for its startup scene. A fresh network, savings from home, and everything to learn.', ch1: 'New City, New Start',
      scene: (x: any) => [['you', `Week one in ${x.city}. I know no one, and that is the point.`], ['friend', 'Welcome. Customers here are polite, and they will not tell you what is wrong. Ask twice.'], ['amma', 'Call every Sunday. And eat properly.'], ['priya', 'I am from here, and I have been looking for someone to build with.'], ['you', `Then ${x.co} starts today.`]],
      cofRole: 'A local founder',
      story: 'moving countries to build a startup', year1: 'A year ago you arrived with two suitcases and a plan.', mom: 'A year ago you moved away to build your company. I am proud, and I miss you.' },
  },
  serial: {
    n: 'Second-time founder', d: 'Your first startup did not make it. You know the mistakes now, and some investors remember you. Others remember how it ended.',
    start: { cash: 0.8, hype: 6, morale: -2 },
    ch1: 'The Second Act',
    /* the last company may have been a success: the story has to know */
    scene: (x: any) => x.prevWon ? [['you', `${x.prevCo || 'My first company'} does not need me any more. I kept the first receipt.`], ['dad', 'You could rest now. You have earned it.'], ['amma', 'He will not rest. Look at him. He has already bought a notebook.'], ['priya', 'I was there from the early days of the last one. Whatever this is, I want in.'], ['you', `${x.co} starts from zero. So do I.`]] : [['you', `${x.prevCo || 'My first company'} closed. I wrote down every mistake.`], ['dad', 'You lost money and still want to do it again? Most people would take a job.'], ['amma', 'I watched you build the first one. Promise me you will sleep this time.'], ['priya', 'I was there when the first one ended. I know what you would do differently. I want in.'], ['you', `${x.co} gets everything I learned.`]],
    cofRole: 'A colleague from your first company',
    story: 'failing once and starting again', pitch: 'Explain what your first startup taught you',
    year1: 'A year ago you started over.', winter: 'I lived through my last company running out of money. Not again.',
    mom: 'A year ago you started your second company. You look calmer this time.',
  },
};
export const ORIGIN_KEYS = Object.keys(ORIGINS);

/** The origin as it reads in this country (the returnee story becomes "moved here" outside India). */
export function originFor(k: any, country: any) {
  const o = ORIGINS[k] || ORIGINS.laidoff;
  if (k === 'returnee' && country && country !== 'in') return { ...o, ...o.alt };
  return o;
}
