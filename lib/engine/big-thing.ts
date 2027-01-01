/* The big thing: one piece of work at a time that takes most of a year, from the third year on.

   Measured over ten-year games: after the fourth year a founder was asked half as much as in the first, and from the
   sixth year there was nothing left to reach. Each year two people who work here now come with something they want the
   company to spend the year on. The founder gives it to one of them, or to neither. It costs money every month, it goes
   as fast as the company is good at the two things it rests on, it stops to ask twice, and it can fail. A founder can
   also end it early, and lose what was spent.

   Each is offered until it has been tried, and tried once. What it leaves behind is small and for good, and about a year
   later it comes back with a question of its own.

   Nothing here reads the game: it takes the facts of a month and returns what changed. Sizes are first guesses. */
import type { Lasting } from './ambition.ts';
import type { Want } from './leadership.ts';

export type Kind = 'second' | 'rebuild' | 'inside' | 'school' | 'night' | 'giant' | 'small' | 'four' | 'open' | 'lean';
/** The company, each from 0 (bad) to 1 (good). */
export type Facts = { support: number; quality: number; health: number; morale: number; cash: number; name: number; care: number; cities: number };
export type Big = {
  k: Kind; at: number; pid: string; who: string;
  /** what it costs each month, months it is meant to take, months gone, and how much of the work is done, in months */
  pay: number; months: number; gone: number; done: number;
  asked: number;
};
export type Past = { k: Kind; end: number; how: 'landed' | 'half' | 'failed' | 'stopped'; who: string; back?: 1 };
export type Words = { co: string; people: string; rival: string; who: string; month: number; money: (n: number) => string };
type Opt = { l: string; fx: Record<string, number | undefined>; acctAll?: number; /** months of work won or lost */ push?: number; t: string };
export type Card = { title: string; text: string; c: Opt[] };
type Def = {
  n: string; want: Want; months: number;
  /** a month of it, as a share of the company's monthly costs */
  cost: number;
  rests: [keyof Facts, keyof Facts];
  lasts: Lasting; worth: number;
  /** who usually brings it, by job, best first */
  roles: string[];
  fits?: (f: { cities: number; listed: boolean; accounts: number; heads: number }) => boolean;
  pitch: string;
  ends: [landed: string, half: string, failed: string];
  ask: (w: Words, pay: (share: number) => number) => [Card, Card, Card];
};
/** Months after the company began before the first one, and months of quiet between two. */
export const FROM = 28, REST = 4;
/** Months after one ends before it comes back with a question. */
export const BACK = 11;
export const RESTS: Record<keyof Facts, string> = {
  support: 'how many customers support can answer', quality: 'product quality', health: 'how well the work runs', morale: 'the team’s mood',
  cash: 'money in the bank', name: 'how well known you are', care: 'your least happy key customer', cities: 'your worst-run city',
};

export const BIG: Record<Kind, Def> = {
  second: {
    n: 'A second product', want: 'growth', months: 9, cost: 0.05, rests: ['quality', 'cash'], lasts: 'leads', worth: 0.06, roles: ['pm', 'eng', 'mkt'],
    pitch: 'People buy one thing from us and then walk down the road for the next thing. I know what the next thing is.',
    ends: ['The second product has its own shelf, its own team and its own complaints.', 'It sells, mostly to people who already had the first one.', 'It was taken down on a Thursday. Two customers wrote to ask where it went.'],
    ask: (w, pay) => [
      { title: 'The second product has a first customer', text: `It is not finished. ${w.who} showed it to one customer, who wants it on Monday, as it is, and will say so to everybody.`, c: [
        { l: 'Let them have it on Monday', fx: { hype: 5, usersPct: -2 }, push: 0.8, t: 'It breaks twice in the first week. Both times they ring, and both times you learn something.' },
        { l: 'Ask them to wait for the finished one', fx: { morale: 3, hype: -3 }, push: 0.2, t: 'They say they understand. They ask again in a month, more quietly.' },
        { l: `Build a small one just for them · ${w.money(pay(0.2))}`, fx: { cash: -pay(0.2), hype: 2 }, push: 0.5, t: 'It does one thing. It does it every time.' },
      ] },
      { title: 'The second product needs the first one’s people', text: `${w.who} wants four people from the team that looks after what you already sell. That team has read the message before you have.`, c: [
        { l: 'Move the four', fx: { usersPct: -3, morale: -2 }, push: 1.6, t: 'The new thing speeds up. The old one gets a list of things nobody has time for.' },
        { l: `Hire four for a few months instead · ${w.money(pay(0.45))}`, fx: { cash: -pay(0.45), morale: 1 }, push: 0.9, t: 'They are good, and they ask where everything is.' },
        { l: 'Leave everybody where they are', fx: { usersPct: 1, morale: 3 }, push: -0.5, t: `${w.who} says fine, in the voice people use for it.` },
      ] },
      { title: 'The two products want the same Monday', text: 'Both teams have something to launch, and both have told customers it is this month. There is one page at the front of everything, and one of you.', c: [
        { l: 'Give the day to the new one', fx: { usersPct: 4, morale: -4 }, acctAll: -3, t: 'The old team watches it from the back of the room.' },
        { l: 'Give the day to the old one', fx: { morale: 2, hype: -3 }, acctAll: 4, t: 'The people who have been here longest notice, and say so.' },
        { l: `Two days, two rooms, two bills · ${w.money(pay(0.35))}`, fx: { cash: -pay(0.35), hype: 5, morale: 1 }, t: 'Nobody has to lose. Finance sends you the total without a comment.' },
      ] },
    ],
  },
  rebuild: {
    n: 'Building it again from the ground', want: 'quality', months: 8, cost: 0.04, rests: ['health', 'morale'], lasts: 'quality', worth: 0.04, roles: ['eng', 'pm', 'ops'],
    pitch: 'Every month we mend the same three things. I would like to stop mending them.',
    ends: ['The old one was switched off at lunch. Nobody outside noticed, which was the point.', 'Half of it is new. The other half is now the old part.', 'The old one is still running. There is a second one beside it that nobody is allowed to delete.'],
    ask: (w, pay) => [
      { title: 'The new one cannot do something the old one could', text: `${w.who} found a thing forty ${w.people} use every day and nobody had written down. Putting it in takes weeks. Leaving it out takes a letter.`, c: [
        { l: 'Put it in', fx: { morale: -2 }, acctAll: 3, push: -0.7, t: 'It takes three weeks. Forty people never know there was a question.' },
        { l: 'Leave it out and write the letter', fx: { usersPct: -2 }, push: 0.8, t: 'Most of them answer. Some of the answers are long.' },
        { l: `Pay somebody outside to copy it over · ${w.money(pay(0.25))}`, fx: { cash: -pay(0.25) }, push: 0.3, t: 'It works. Nobody here knows quite how.' },
      ] },
      { title: 'Nothing new has shipped since it began', text: `${w.rival} has put out three things this season. Sales would like one, any one, to talk about. ${w.who} would like not to be asked.`, c: [
        { l: 'Keep everybody on it', fx: { hype: -5, usersPct: -2 }, push: 1.5, t: 'The calendar stays empty and the work goes quickly.' },
        { l: 'Stop for three weeks and ship something', fx: { usersPct: 3, hype: 3 }, push: -1, t: 'It is small and people like it. Everybody takes a day to remember where they were.' },
        { l: 'Show people what is being built', fx: { hype: 3, morale: -4 }, push: 0.2, t: 'There is now a date, because somebody asked and somebody answered.' },
      ] },
      { title: 'It is a year old, and somebody wants to add to it', text: 'The new one was simple because it was new. There is a list of eleven things to put into it, each of them small, and each of them from somebody important.', c: [
        { l: 'Put in all eleven', fx: { usersPct: 4, morale: -5 }, acctAll: 2, t: 'By the ninth, somebody says it is beginning to look like the old one.' },
        { l: 'Put in two, and take something out', fx: { morale: 4, hype: 1 }, acctAll: -4, t: 'Nine people get a polite message. The thing stays simple for another year.' },
        { l: `Build a second door for the other nine · ${w.money(pay(0.3))}`, fx: { cash: -pay(0.3), usersPct: 2 }, t: 'People who want more can have it. People who do not never see it.' },
      ] },
    ],
  },
  inside: {
    n: 'Doing ourselves what we pay others for', want: 'profit', months: 8, cost: 0.06, rests: ['quality', 'health'], lasts: 'costs', worth: -0.035, roles: ['fin', 'cfo', 'ops'],
    pitch: 'Our biggest bill goes to somebody who does one thing for us. I have watched them do it for two years. We can do it.',
    ends: ['The last invoice came in with a line through it.', 'You do most of it. They still do the hard part, and charge more for it.', 'They took you back. The new contract is for three years.'],
    ask: (w, pay) => [
      { title: 'The supplier has heard', text: `Nobody told them. They have offered a fifth off for two years if the work ${w.who} is doing stops this week.`, c: [
        { l: 'Say no, and go on', fx: { morale: 2, hype: -2 }, push: 0.5, t: 'The next delivery is late, and correct, and nobody can prove anything.' },
        { l: 'Take a smaller discount, and go on quietly', fx: { cash: pay(0.15), morale: -4 }, push: -0.4, t: `${w.who} is asked to stop using the word in meetings.` },
        { l: 'Tell them the date you will be leaving', fx: { cash: -pay(0.1) }, push: 0.9, t: 'They ask for the last three months in advance. They are very polite about it.' },
      ] },
      { title: 'The first batch is worse than theirs', text: 'It is yours, it cost less, and if you put the two side by side anybody could pick yours out. It will be better by the tenth.', c: [
        { l: 'Send it out', fx: { usersPct: -3, cash: pay(0.2) }, push: 1.2, t: 'Eleven people ask what changed. The fourth batch is closer.' },
        { l: 'Throw it away and do it again', fx: { cash: -pay(0.3), morale: -2 }, acctAll: 1, push: 0.3, t: 'The second one is better. Somebody keeps a piece of the first on their desk.' },
        { l: `Hire the person who does it for them · ${w.money(pay(0.5))}`, fx: { cash: -pay(0.5), hype: -2 }, push: 1.7, t: 'She starts on a Monday. On Tuesday she moves one machine, and it is fixed.' },
      ] },
      { title: 'Somebody wants to buy what you make for yourself', text: `${w.rival} has asked, through a friend, whether you would do for them what you now do in the back room. They would pay what you used to pay.`, c: [
        { l: 'Take their money', fx: { cash: pay(0.6), hype: -3, usersPct: -1 }, t: 'There is a second sign on the back door. They pay on time.' },
        { l: 'Say no', fx: { morale: 3, hype: 2 }, t: 'They find somebody else, who is slower. You hear that it is slower.' },
        { l: 'Offer it to everybody except them', fx: { cash: pay(0.25), morale: -4, hype: 3 }, t: 'Four small companies sign. The back room needs a front desk.' },
      ] },
    ],
  },
  school: {
    n: 'A school of our own', want: 'people', months: 9, cost: 0.035, rests: ['morale', 'health'], lasts: 'pay', worth: -0.035, roles: ['hr', 'ops', 'sup', 'rep'],
    fits: (f) => f.heads >= 12,
    pitch: 'We pay more each year for people somebody else taught. I would like to find them before they are expensive.',
    ends: ['The first class of twenty starts work on a Monday. Six of them are better than the people who taught them.', 'Nine finished. Seven stayed.', 'The room is a meeting room again. The timetable is still on the wall.'],
    ask: (w, pay) => [
      { title: 'Two hundred asked for twenty chairs', text: `${w.who} has read every one. Some have perfect marks. Some have none, and wrote letters.`, c: [
        { l: 'Take the marks', fx: { hype: 3, morale: -2 }, push: 0.7, t: 'They are quick. Three have another offer by the end of the month.' },
        { l: 'Take the letters', fx: { morale: 5, hype: 2, cash: -pay(0.1) }, push: -0.3, t: 'It is slower. Nobody misses a day.' },
        { l: 'Take forty, half of each', fx: { morale: -5, hype: 5 }, push: 0.9, t: 'There are people on the stairs. It sounds like a school.' },
      ] },
      { title: 'The teachers are your best people', text: 'Three days a week they teach. The work they used to do on those days has not gone away. Two of them have asked which job is theirs.', c: [
        { l: 'Teaching is', fx: { usersPct: -3, morale: 2 }, push: 1.5, t: 'Somebody else learns their old job, badly and then well.' },
        { l: 'The old job is', fx: { usersPct: 2, morale: 1 }, push: -1, t: 'The class is given a book and a great deal of time.' },
        { l: `Pay for outside teachers · ${w.money(pay(0.35))}`, fx: { cash: -pay(0.35) }, push: 0.6, t: 'They teach what is in the books. The students ask what is not.' },
      ] },
      { title: 'Somebody is hiring your whole class', text: `${w.rival} has written to every person the school ever taught, with a number in the first line.`, c: [
        { l: `Match it for everybody · ${w.money(pay(0.5))}`, fx: { cash: -pay(0.5), morale: 5 }, t: 'They stay. The people who were never in the class ask about theirs.' },
        { l: 'Let those who want to go, go', fx: { morale: -4, hype: 5 }, t: 'Five leave. Everywhere they go, they say where they learned it.' },
        { l: 'Hold them to the two years they signed', fx: { usersPct: 2, morale: -6, hype: -2 }, t: 'They stay, and they count.' },
      ] },
    ],
  },
  night: {
    n: 'Somebody always answers', want: 'quality', months: 7, cost: 0.045, rests: ['support', 'morale'], lasts: 'churn', worth: -0.05, roles: ['sup', 'ops', 'hr'],
    pitch: 'People need us at two in the morning and what they get is a message about office hours.',
    ends: ['At ten past three on a Sunday somebody rang, and somebody said good morning.', 'Somebody answers until midnight. After that it is a very kind recording.', 'The night shift went back to days. The number still rings.'],
    ask: (w, pay) => [
      { title: 'Nobody wants the nights', text: `${w.who} asked for eight names for the night shift and got two. One of them is ${w.who}.`, c: [
        { l: `Pay half as much again for nights · ${w.money(pay(0.3))}`, fx: { cash: -pay(0.3) }, push: 1, t: 'There are eleven names by the evening. Days ask why days are cheaper.' },
        { l: 'Everybody takes a turn, you included', fx: { morale: -5, hype: 3 }, acctAll: 2, push: 0.7, t: 'You learn that people at three in the morning mostly want to be told it is not only them.' },
        { l: 'Begin with evenings only', fx: { morale: 3 }, push: -0.5, t: 'It is half of what was asked for, and it starts tomorrow.' },
      ] },
      { title: 'The calls at night are not about what you sell', text: 'A third of them are people who cannot sleep. They know your number, and somebody picks up. The team has begun to know their names.', c: [
        { l: 'Let them talk', fx: { morale: 4, hype: 3, usersPct: -2 }, push: -0.4, t: 'The line is busy more often. There is a card on the wall, unsigned.' },
        { l: 'Three minutes each', fx: { morale: -5, usersPct: 2 }, push: 1.2, t: 'There is a clock on the screen now. Everybody can see it.' },
        { l: 'Give them a number that is for that', fx: { hype: 1, cash: -pay(0.08) }, push: 0.5, t: 'Some of them ring it. One rings back to say thank you, and talks for an hour.' },
      ] },
      { title: 'A machine could take the nights', text: 'It answers in a second, in any language, and is right more often than a tired person. Your night team trained it without being told what it was for.', c: [
        { l: 'Give it the nights', fx: { cash: pay(0.4), morale: -8, hype: -1 }, t: 'The bill falls. Somebody on the old shift rings it once, to see.' },
        { l: 'Let it listen and let people answer', fx: { cash: -pay(0.15), morale: 1 }, acctAll: 4, t: 'It puts the answer on the screen before the question is finished. People say it in their own words.' },
        { l: 'Turn it off', fx: { morale: 6, usersPct: -2 }, t: 'You tell the night team why it was there. They had guessed.' },
      ] },
    ],
  },
  giant: {
    n: 'One customer the size of a city', want: 'growth', months: 7, cost: 0.03, rests: ['support', 'quality'], lasts: 'leads', worth: 0.05, roles: ['rep', 'pm', 'mkt'],
    fits: (f) => f.accounts >= 1,
    pitch: 'There is one organisation that could be a tenth of our sales. They have said no to everybody. They have not said no to me yet.',
    ends: ['They signed on page forty-one. It took them a minute, after seven months.', 'One of their offices signed. There are sixty offices.', 'They chose somebody older. The letter said how impressed they were.'],
    ask: (w, pay) => [
      { title: 'They have sent four hundred questions', text: `The last one is about fire doors. ${w.who} needs six people for two weeks, and the answers have to be true.`, c: [
        { l: 'Give them the six', fx: { usersPct: -2, morale: -2 }, push: 1.1, t: 'You now know a great deal about your own fire doors.' },
        { l: 'Answer the hundred that matter', fx: { morale: 3, hype: -1 }, push: 0.1, t: 'They reply with the numbers of the other three hundred.' },
        { l: `Pay people who answer these for a living · ${w.money(pay(0.3))}`, fx: { cash: -pay(0.3) }, push: 0.7, t: 'Every answer is perfect. Two of them describe a different company.' },
      ] },
      { title: 'They want one thing changed, for everybody', text: 'It would suit them exactly. Your other customers would open it one morning and find something had moved.', c: [
        { l: 'Change it', fx: { usersPct: -3, morale: -1 }, acctAll: -4, push: 1.7, t: 'They are pleased. Everybody else gets a note that begins with the word “improved”.' },
        { l: `Make a separate one for them · ${w.money(pay(0.45))}`, fx: { cash: -pay(0.45), morale: -3 }, push: 1, t: 'There are two of everything now, and somebody has to remember which is which.' },
        { l: 'Say it stays as it is', fx: { morale: 4 }, acctAll: 3, push: -0.9, t: `${w.who} has to say it in the meeting. There is a long silence, and then a question about price.` },
      ] },
      { title: 'They are late paying, and they are never late', text: 'Nobody there is worried. It is with somebody. The amount would pay your own people for a month.', c: [
        { l: 'Ring the person at the top', fx: { cash: pay(0.5), hype: -4 }, acctAll: -2, t: 'It arrives that afternoon. The person below the person at the top will remember it.' },
        { l: 'Wait', fx: { cash: -pay(0.25), hype: 2 }, acctAll: 3, t: 'It comes in nine weeks, with nothing said.' },
        { l: 'Stop work until it comes', fx: { morale: 3, usersPct: -2, hype: 1 }, t: 'Two people ring who have never rung before. They would like to help.' },
      ] },
    ],
  },
  small: {
    n: 'A version for people who cannot pay', want: 'growth', months: 7, cost: 0.035, rests: ['name', 'quality'], lasts: 'leads', worth: 0.05, roles: ['mkt', 'pm', 'sup'],
    pitch: 'For every person who buys from us there are nine who look at the price and go. I want to know what the nine would do.',
    ends: ['More people use the small one than ever used the big one. Some of them have begun to pay.', 'The nine came. Most of them are still nine.', 'It was free, and it was still too much trouble.'],
    ask: (w, pay) => [
      { title: 'What does the small one leave out?', text: `${w.who} has two lists. One leaves out what costs you money. The other leaves out what people would miss.`, c: [
        { l: 'Leave out what costs money', fx: { cash: pay(0.1), hype: -3 }, push: 0.5, t: 'It is cheap to run, and you can tell.' },
        { l: 'Leave out what people would miss', fx: { usersPct: 2, hype: -2, morale: -3 }, push: 0.7, t: 'Everybody meets the edge of it in the second week, which is when they are asked to pay.' },
        { l: 'Leave out nothing, and limit how much', fx: { cash: -pay(0.3), hype: 5 }, push: 0.9, t: 'People are generous about it. They are also very good at making ten accounts.' },
      ] },
      { title: 'Paying customers are asking to move down', text: 'They have seen the small one. Some of them say it is all they ever needed.', c: [
        { l: 'Let them', fx: { cash: -pay(0.35), hype: 4 }, acctAll: 3, push: 1.1, t: 'A tenth of them go. They tell people you let them.' },
        { l: 'Close that door', fx: { hype: -5, usersPct: 1 }, acctAll: -2, push: 0.2, t: 'There is a page explaining why. It is the most read page you have.' },
        { l: 'Give the big one something new', fx: { morale: -5, usersPct: 2 }, push: -0.6, t: 'The team puts the small one down for a month to build it.' },
      ] },
      { title: 'A school is using the free one for everything', text: 'Eight hundred children, every day, on the version that was meant for one person trying it. Nobody at the school thinks they are doing anything wrong.', c: [
        { l: 'Leave them be', fx: { cash: -pay(0.2), hype: 5, morale: 2 }, t: 'Two more schools start the month after.' },
        { l: 'Ring and ask for a fair price', fx: { cash: pay(0.15), hype: -2 }, t: 'The head teacher is mortified, and pays, and is a little less friendly.' },
        { l: 'Make a school version', fx: { usersPct: 3, morale: -5 }, t: 'It needs a button for teachers. Then it needs a button for parents.' },
      ] },
    ],
  },
  four: {
    n: 'Four days a week', want: 'people', months: 6, cost: 0.03, rests: ['health', 'morale'], lasts: 'pay', worth: -0.03, roles: ['hr', 'eng', 'sup', 'ops'],
    pitch: 'We do about four days of work in five days. I would like us to admit it.',
    ends: ['On Friday the lights are off. Nobody outside has asked why.', 'It is four days for some people, and five for the people who cover for them.', 'Everybody came in on the sixth Friday without being asked. Nobody said anything, and that was the end of it.'],
    ask: (w, pay) => [
      { title: 'Which day?', text: 'Everybody wants Friday. Customers ring on Fridays.', c: [
        { l: 'Everybody has Friday', fx: { morale: 6, usersPct: -3 }, push: 0.6, t: 'The phones ring in an empty room and then, after a month, they ring on Thursdays.' },
        { l: 'Half have Friday, half have Monday', fx: { morale: -2, usersPct: 1 }, push: 0.3, t: 'No two people who need each other are ever in on the same day. Otherwise it works.' },
        { l: 'Each team chooses', fx: { morale: 3, hype: 2, cash: -pay(0.15) }, push: -0.2, t: `${w.who} keeps a chart. It is a beautiful chart and it is always wrong.` },
      ] },
      { title: 'The work is not all getting done', text: `It is about a day short. ${w.who} says so before anybody else does, and has a list of what could stop.`, c: [
        { l: 'Stop half the meetings', fx: { morale: 2, hype: -2 }, acctAll: -2, push: 1, t: 'Two of them turn out to have been holding something up. The rest are not missed.' },
        { l: 'Longer days for the four', fx: { morale: -7, usersPct: 2 }, push: 1.3, t: 'It is five days of work in four days. People stop telling their friends about it.' },
        { l: 'Let some of it go', fx: { usersPct: -3, morale: 3 }, push: 0.4, t: 'Some things are late now, on purpose, and there is a list of which.' },
      ] },
      { title: 'A customer wants you on the fifth day', text: 'They have known about it for a year and been good about it. Now something is happening, and it is happening on a Friday.', c: [
        { l: 'Ask for volunteers', fx: { morale: -3, cash: -pay(0.06) }, acctAll: 5, t: 'The same five people put their hands up as always.' },
        { l: 'Say Monday', fx: { morale: 4 }, acctAll: -5, t: 'They manage. They mention that they managed.' },
        { l: 'Go yourself', fx: { hype: 3, morale: 1, usersPct: -1 }, acctAll: 2, t: 'You do not know where anything is. They find this reassuring.' },
      ] },
    ],
  },
  open: {
    n: 'Showing everybody the numbers', want: 'quality', months: 6, cost: 0.02, rests: ['morale', 'cash'], lasts: 'churn', worth: -0.035, roles: ['fin', 'cfo', 'hr', 'mkt'],
    fits: (f) => !f.listed,
    pitch: 'People guess what we earn, and they always guess something worse. I want to put it on the wall.',
    ends: ['The page is public. The most common question is about the coffee.', 'The team can see everything. Everybody else can see most of it.', 'The page came down after the third argument about it.'],
    ask: (w, pay) => [
      { title: 'Does everything include pay?', text: `${w.who} has the page ready. There is one column on it that is empty, and everybody knows which one.`, c: [
        { l: 'Yes, everybody’s, yours first', fx: { morale: -6, hype: 4 }, push: 1.2, t: 'It is a very quiet morning. Nine people ask for a meeting, and six of them are right.' },
        { l: 'Bands, not names', fx: { morale: 1, hype: -1 }, push: 0.4, t: 'Everybody works out who is in which by lunch.' },
        { l: `Put the unfair ones right first · ${w.money(pay(0.3))}`, fx: { cash: -pay(0.3), morale: 5 }, push: 0.1, t: 'Fourteen people get a letter. Nobody else is told why there is a delay.' },
      ] },
      { title: `${w.rival} is reading it too`, text: 'Their new price is the smallest coin there is under yours. It is hard to believe it is a coincidence.', c: [
        { l: 'Leave it up', fx: { usersPct: -2, hype: 5 }, push: 0.9, t: 'Somebody writes an article about the coin. It does not flatter them.' },
        { l: 'Publish it three months late', fx: { hype: -2, usersPct: 1 }, push: 0.2, t: 'It is still true. It is just not news.' },
        { l: 'Show it to customers, not to everybody', fx: { hype: -3, morale: -1 }, acctAll: 4, push: 0.5, t: `There is a door on it now. ${w.rival} becomes a customer.` },
      ] },
      { title: 'There is a bad month, and everybody can see it', text: 'You would have explained it better with a week to think. Two people on the team have already been asked about it at dinner.', c: [
        { l: 'Write down exactly what went wrong', fx: { hype: -3, morale: 5 }, acctAll: 2, t: 'It is four paragraphs. Somebody prints it.' },
        { l: 'Say it is one month', fx: { hype: 2, morale: -4 }, t: 'It is one month. People now look at the next one very carefully.' },
        { l: 'Ask people what they would do about it', fx: { cash: pay(0.15), morale: 2, usersPct: -2 }, t: 'There are three hundred answers. Two of them save money, and one of those annoys everybody.' },
      ] },
    ],
  },
  lean: {
    n: 'The same company on less', want: 'profit', months: 7, cost: 0.015, rests: ['health', 'cash'], lasts: 'costs', worth: -0.03, roles: ['fin', 'cfo', 'ops'],
    pitch: 'Nobody here decided to spend what we spend. It grew. I want a year to ask every bill what it is for.',
    ends: ['Every bill has a name beside it. A tenth of them had no name, and are gone.', 'The easy ones are gone. The others have very good reasons.', 'It cost about what it saved.'],
    ask: (w, pay) => [
      { title: 'The first bill on the list is yours', text: `${w.who} has begun at the top, which was the idea. It is the thing you would least like to talk about in front of people.`, c: [
        { l: 'Cut it, in front of people', fx: { morale: 3, hype: -3 }, push: 1, t: 'It is noticed more than anything else you do that year.' },
        { l: 'Explain why it stays', fx: { morale: -5, hype: 2 }, push: -0.3, t: 'It is a good reason. Everybody now has a good reason.' },
        { l: 'Ask to be done last', fx: { morale: -2, cash: pay(0.1) }, push: 0.3, t: `${w.who} writes it at the bottom, in the same pen.` },
      ] },
      { title: 'What is left to cut is somebody', text: 'The paper, the flights and the second office are done. The next line on the list is four people who do something nobody has needed for a year. They know.', c: [
        { l: 'Let the four go, and pay them well', fx: { cash: -pay(0.35), morale: -6 }, push: 1.8, t: 'It is done in a morning. People are kinder to each other for about a week.' },
        { l: 'Find them something else here', fx: { morale: 4, usersPct: 1 }, push: -0.4, t: 'Two of them turn out to be good at it.' },
        { l: 'Charge customers for what the four do', fx: { usersPct: -3, cash: pay(0.1), morale: 1 }, push: 0.7, t: 'A few pay. It is the first time anybody has asked what it was worth.' },
      ] },
      { title: 'Something cheap has broken', text: 'It was a third of the price of the one before it. It held for a year, and it went on the worst day of the month.', c: [
        { l: `Buy the good one back · ${w.money(pay(0.4))}`, fx: { cash: -pay(0.4), morale: 3 }, acctAll: 2, t: 'The man who delivers it does not say anything.' },
        { l: 'Buy the cheap one again', fx: { usersPct: -2, morale: -3, cash: pay(0.1) }, t: 'You buy two this time.' },
        { l: 'Do without', fx: { morale: -4, hype: 1 }, t: 'It takes longer by hand. After a while it is how it is done.' },
      ] },
    ],
  },
};
export const KINDS = Object.keys(BIG) as Kind[];
export const isKind = (k: any): k is Kind => KINDS.includes(k);
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(v) ? v : (a + b) / 2));
const round = (n: number) => { const s = Math.pow(10, Math.max(3, Math.floor(Math.log10(Math.max(1, n))) - 1)); return Math.max(1000, Math.round(n / s) * s); };

/** How much of a month's work gets done in a month: 1 is what was planned. `trust` is the trust of whoever runs it. */
export function pace(k: Kind, f: Facts, trust: number): number {
  const [a, b] = BIG[k].rests;
  return cl(0.17 + 0.38 * (cl(f[a]) + cl(f[b])) + (trust >= 60 ? 0.08 : trust < 40 ? -0.15 : 0), 0.3, 1.25);
}
export const begin = (k: Kind, mi: number, p: { id: string; n: string }, month: number): Big => ({ k, at: mi, pid: p.id, who: p.n, pay: round(month * BIG[k].cost), months: BIG[k].months, gone: 0, done: 0, asked: 0 });
/** One month closed. Returns it as it now stands, the question it stops to ask (1 or 2), and whether its time is up. */
export function month(b: Big, f: Facts, trust: number): { big: Big; ask: 0 | 1 | 2; over: boolean } {
  const gone = b.gone + 1, at = [Math.round(b.months / 3), Math.round((b.months * 2) / 3)], ask = b.asked < 2 && gone >= at[b.asked] ? ((b.asked + 1) as 1 | 2) : 0;
  return { big: { ...b, gone, done: Math.max(0, b.done + pace(b.k, f, trust)), asked: ask || b.asked }, ask, over: gone >= b.months };
}
/** How it ended: all of it, some of it, or not at all. */
export const ended = (b: Big): 'landed' | 'half' | 'failed' => { const r = b.done / b.months; return r >= 0.97 ? 'landed' : r >= 0.8 ? 'half' : 'failed'; };
/** Months ahead (or, below nothing, behind) of where it should be. */
export const ahead = (b: Big) => Math.round((b.done - b.gone) * 10) / 10;
/** What the ones behind it do to one of the company's figures, as a multiplier. */
export function lasting(what: Lasting, past: Past[]): number {
  let m = 1;
  for (const p of past) if (BIG[p.k]?.lasts === what) m += BIG[p.k].worth * (p.how === 'landed' ? 1 : p.how === 'half' ? 0.4 : 0);
  return m;
}
export const standing = (b: Big) => { const a = ahead(b); return a >= 0.5 ? 'It is ahead of where it should be.' : a <= -0.5 ? `It is about ${Math.max(1, Math.round(-a)) === 1 ? 'a month' : Math.round(-a) + ' months'} behind.` : 'It is about where it should be.'; };
/** The question it stops to ask: 1 and 2 on the way, 3 when it comes back about a year after it ended. */
export function card(k: Kind, n: 1 | 2 | 3, w: Words): Card {
  return BIG[k].ask(w, (share) => round(w.month * share))[n - 1];
}
/** About a year after one that failed or was stopped. */
export function regretCard(k: Kind, how: 'failed' | 'stopped', w: Words): Card {
  const pay = round(w.month * 0.25), n = BIG[k].n;
  return {
    title: `“${n}”: somebody has started it again`,
    text: `It ${how === 'stopped' ? 'was stopped' : 'did not work'} a year ago. Two people have been doing it in the evenings since, and it is further along than it ever was. They were going to tell you.`,
    c: [
      { l: `Give them a room and a little money · ${w.money(pay)}`, fx: { cash: -pay, morale: 5, usersPct: 2 }, t: 'It stays small. It works, in the way small things do.' },
      { l: 'Ask them to stop', fx: { morale: -5, usersPct: 1, hype: 1 }, t: 'They do. Everybody’s evenings are their own again, and their days are a little slower.' },
      { l: 'Say you did not see it', fx: { morale: 2, hype: -1 }, acctAll: -2, t: 'They put a sheet over it when you walk past. Everybody finds this very funny.' },
    ],
  };
}
/** The two to put to the founder: what fits, not yet tried, and not two that want the same thing if that can be helped. `h` is a number drawn from the month. */
export function pair(past: Past[], f: { cities: number; listed: boolean; accounts: number; heads: number }, last: Kind[], h: number): Kind[] {
  const open = KINDS.filter((k) => !past.some((p) => p.k === k) && (BIG[k].fits?.(f) ?? true));
  const fresh = open.filter((k) => !last.includes(k)), from = fresh.length >= 2 ? fresh : open;
  if (from.length < 2) return from;
  const a = from[h % from.length], other = from.filter((k) => k !== a && BIG[k].want !== BIG[a].want), rest = other.length ? other : from.filter((k) => k !== a);
  return [a, rest[(h >>> 5) % rest.length]];
}
