/*
 * Each industry's first mistake.
 *
 * The opening used to be the same in every industry: the same co-founder question, the same city card.
 * A founder learns what business they are in the first time it goes wrong in the way only that business can:
 * food goes cold, a battery lot fails, a payment leaves the account and never arrives.
 *
 * One card per industry, queued in the garage before the general cards. Each is a mistake already made,
 * with three ways to answer it: put it right properly, patch it and hope, or push it back on the customer.
 * They are written for a founder working alone, with ₹10 lakh in the bank and about 80 customers.
 *
 * Data only. The engine queues the card for the founder's industry (core.ts, startGame).
 */
type Fx = Record<string, number>;
type Choice = { l: string; fx?: Fx; t?: string; odds?: number; win?: { fx: Fx; t: string }; lose?: { fx: Fx; t: string } };
export type Card = { id: string; sec: string; first: 1; title: string; text: string; learn: string; c: Choice[] };

const card = (sec: string, title: string, text: string, learn: string, c: Choice[]): Card => ({ id: 'fm_' + sec, sec, first: 1, title, text, learn, c });

export const CARDS: Card[] = [
  card('qcom', 'Curd past its date went out', 'A crate of curd in the dark store passed its date over the weekend. Two orders went out with it before you noticed.',
    'Quick commerce runs on stock that spoils. The shops that last check dates every night; one bad pack is remembered longer than a hundred fast deliveries.', [
      { l: 'Bin the crate, refund both, check dates every night (₹35,000)', fx: { cash: -35000, hype: 4 }, t: 'You stay late with a torch and a marker. Both customers order again.' },
      { l: 'Refund the two orders and move on', odds: 0.5, win: { fx: { cash: -1200 }, t: 'Nothing else turns up this month.' }, lose: { fx: { cash: -1200, usersPct: -8, hype: -6 }, t: 'A second batch slips through. This time there is a photo.' } },
      { l: 'Say nothing unless they complain', fx: { usersPct: -6, hype: -5 }, t: 'One of them complains in the building group instead of to you.' }]),
  card('upi', 'The money left, the payment failed', 'Forty payments failed on Sunday night, but the money left the customers’ accounts. The bank says reversals take five working days.',
    'In payments, a failure that keeps the customer’s money is worse than one that never starts. Apps that refund first and chase the bank afterwards keep the customer.', [
      { l: 'Refund all forty from your own account today (₹60,000)', fx: { cash: -60000, hype: 6 }, t: 'You get the money back from the bank on Friday. Forty people tell the story kindly.' },
      { l: 'Message each customer with the bank’s timeline', fx: { usersPct: -5, morale: -2 }, t: 'Most wait. A few uninstall before the reversal lands.' },
      { l: 'Leave it to the bank', fx: { usersPct: -10, hype: -8 }, t: 'A shopkeeper tells every customer at his counter which app took his money.' }]),
  card('saas', 'Sixty tickets and a wrong invoice', 'It is month-end. Sixty support tickets are waiting, and your largest customer says the product put the wrong tax on their invoices.',
    'Software companies meet their first crisis in the support queue, not in the code. A customer forgives a bug that is answered the same day far sooner than a feature that arrives on time.', [
      { l: 'Stop building for a week and clear every ticket yourself', fx: { morale: -4, usersPct: 3, hype: 3 }, t: 'A long week. The large customer renews and sends you a second one.' },
      { l: 'Pay a freelance support engineer for the month (₹50,000)', fx: { cash: -50000, usersPct: 2 }, t: 'The queue is empty by the 5th. You keep building.' },
      { l: 'Ship the new feature first, tickets after', odds: 0.4, win: { fx: { hype: 6 }, t: 'The feature lands well and the queue waits for you.' }, lose: { fx: { usersPct: -10, hype: -5 }, t: 'The large customer exports their data and leaves.' } }]),
  card('aiglobal', 'Your agent promised a refund', 'Your AI agent told forty customers of a US store that they would get a full refund. The store never offered refunds, and the owner wants to know who pays.',
    'An AI agent speaks for your customer\'s brand. Companies that last cap what the agent may promise before they scale it, and own the mistakes it makes.', [
      { l: 'Pay the forty refunds yourself and lock what the agent may promise ($1,700)', fx: { cash: -145000, hype: 5, morale: -2 }, t: 'Expensive in dollars. The owner tells two other stores how you handled it.' },
      { l: 'Apologise, fix the agent, let the store decide on refunds', fx: { usersPct: -4 }, t: 'The store keeps you, but cancels its second brand.' },
      { l: 'Point to the terms: the store approved the agent\'s answers', odds: 0.4, win: { fx: { hype: -1 }, t: 'The owner grumbles and accepts it.' }, lose: { fx: { usersPct: -8, hype: -6 }, t: 'The owner posts the chat on a founders\' forum. Three stores pause their trials.' } }]),
  card('insure', 'The claim that was rejected', 'A customer\'s hospital claim was rejected by your partner insurer over a form your app filled in wrong. Her husband is in hospital now.',
    'In insurance the product is the claim, not the sale. Companies that fight for their customers at claim time are the ones people recommend to their families.', [
      { l: 'Pay the hospital bill yourself while you fix it with the insurer (₹1.2 lakh)', fx: { cash: -120000, hype: 6, morale: 2 }, t: 'The insurer pays you back two months later. The family tells everyone in their building.' },
      { l: 'Fix the form and push the insurer to reopen the claim', odds: 0.6, win: { fx: { morale: 2 }, t: 'The insurer reopens it in a week and pays.' }, lose: { fx: { usersPct: -6, hype: -6 }, t: 'It takes a month. The family\'s complaint reaches the insurance ombudsman.' } },
      { l: 'Explain that claims are the insurer\'s decision', fx: { usersPct: -7, hype: -5 }, t: 'Technically true. Nobody remembers it that way.' }]),
  card('gaming', 'The episode that went missing', 'Episode twelve of your most popular story failed to upload. Twenty thousand listeners spent coins on a blank screen.',
    'Hits make a games company, but trust keeps the paying players. Studios that refund fast and say sorry publicly lose far fewer of their best spenders.', [
      { l: 'Refund every coin and add a free bonus episode', fx: { cash: -90000, hype: 6, morale: -2 }, t: 'The team records all weekend. Reviews call it the best apology they have seen.' },
      { l: 'Refund the coins quietly', fx: { cash: -60000, usersPct: -2 }, t: 'Fair, but nobody hears about it, and some listeners have already left.' },
      { l: 'Upload the episode and move on', fx: { usersPct: -6, hype: -4 }, t: 'Most come back. The ones who paid the most do not.' }]),
  card('deeptech', 'The drone that drifted', 'During a police demo, your drone drifted in the wind and landed in a field. The inspector says the tender committee will hear about it.',
    'Defence and police buyers remember the demo that went wrong more than the ten that went right. Companies that publish what failed and how they fixed it win the next trial.', [
      { l: 'Ground the fleet, fix the wind controls and ask for a second demo (₹1.4 lakh)', fx: { cash: -140000, usersPct: -3, hype: 3 }, t: 'Three weeks of work. The second demo is flown in stronger wind, perfectly.' },
      { l: 'Send a written report on the cause and the fix', fx: { cash: -40000, hype: -2 }, t: 'Professional. The committee notes it and moves you down the list for now.' },
      { l: 'Blame the weather and keep selling', odds: 0.4, win: { fx: { hype: 1 }, t: 'Nobody pushes back. The tender goes ahead.' }, lose: { fx: { hype: -8, usersPct: -5 }, t: 'A video of the drone in the field reaches the committee before you do.' } }]),
  card('health', 'The doctor did not show up', 'A doctor on your platform missed four booked video consultations in one evening. One patient had taken leave from work to attend.',
    'A health platform is judged by its worst appointment. Early companies that check each doctor’s calendar themselves grow slower and lose far fewer patients.', [
      { l: 'Refund all four, rebook them free, and confirm every doctor by phone each morning (₹18,000)', fx: { cash: -18000, hype: 5, morale: -2 }, t: 'You make the calls yourself at 8 am. No more empty rooms.' },
      { l: 'Refund the four and remove the doctor', fx: { cash: -4000, usersPct: -3 }, t: 'Fair, but you now have one doctor fewer on weekday evenings.' },
      { l: 'Offer to reschedule, no refund', fx: { usersPct: -8, hype: -6 }, t: 'Two of them reschedule. The one who took leave writes a review.' }]),
  card('edtech', 'The class crashed before the mock test', 'The live class froze twenty minutes before a mock test, with every student logged in. Parents are messaging.',
    'In exam prep the calendar is fixed by someone else. A platform that fails the week before an exam loses the batch, however good the teaching was.', [
      { l: 'Pay for a bigger server plan and rerun the test tonight (₹40,000)', fx: { cash: -40000, hype: 4 }, t: 'The rerun holds. Parents notice you fixed it the same day.' },
      { l: 'Rerun it on Sunday and send the paper as a PDF meanwhile', fx: { usersPct: -4, morale: -2 }, t: 'Most students sit it. A few have already tried a rival’s free mock.' },
      { l: 'Blame the students’ internet', fx: { usersPct: -10, hype: -8 }, t: 'Eight hundred screenshots say otherwise.' }]),
  card('food', 'Sixty lunches, seventy minutes late', 'A lunch order for sixty reached an office seventy minutes late and cold. The photos are in that office’s group chat.',
    'Food delivery is a promise about time more than taste. Kitchens that refund a late meal without being asked keep the office; the ones that argue lose the building.', [
      { l: 'Refund all sixty and send tomorrow’s lunch free (₹24,000)', fx: { cash: -24000, hype: 6 }, t: 'Tomorrow’s lunch arrives early. The office books you for the month.' },
      { l: 'Refund only those who ask', fx: { cash: -6000, usersPct: -6 }, t: 'Fifteen ask. The other forty-five just stop ordering.' },
      { l: 'Blame the traffic', fx: { usersPct: -12, hype: -6 }, t: 'It was the traffic. Nobody cares.' }]),
  card('ev', 'Three batteries from one lot', 'Three scooters came back this week with batteries that will not hold a charge. All three packs use cells from the same supplier lot.',
    'In vehicles the first warranty claim tells you what the next fifty will be. Makers who recall a bad lot early pay once; the ones who wait pay per breakdown, in public.', [
      { l: 'Replace all three packs and test every scooter from that lot (₹1.2 lakh)', fx: { cash: -120000, hype: 6, morale: 3 }, t: 'You find four more weak packs before their owners do.' },
      { l: 'Replace the three and watch for more', odds: 0.45, win: { fx: { cash: -45000 }, t: 'No more come back. The lot was mostly fine.' }, lose: { fx: { cash: -45000, usersPct: -10, hype: -10 }, t: 'A scooter stops on a flyover. The video has your logo in it.' } },
      { l: 'Call it rider misuse', fx: { usersPct: -8, hype: -10 }, t: 'The owners’ group compares notes. The cells are from the same lot and they know it.' }]),
  card('skincare', 'A rash, and a photo of it', 'A customer has posted a photo of a rash after using your serum. It has two thousand views and the comments are asking which batch.',
    'Skincare is sold on trust in what is inside the bottle. Brands that pull a batch and test it in the open lose a month; brands that argue with a customer’s face lose the name.', [
      { l: 'Pull the batch and pay for an independent patch test (₹45,000)', fx: { cash: -45000, hype: 5 }, t: 'The test is clean and you publish it. The customer updates her post.' },
      { l: 'Refund her and reply with the full ingredient list', odds: 0.55, win: { fx: { hype: 3 }, t: 'The thread calms down. It was one reaction.' }, lose: { fx: { usersPct: -8, hype: -8 }, t: 'Two more people reply with photos of their own.' } },
      { l: 'Ask the platform to take the post down', fx: { usersPct: -6, hype: -12 }, t: 'The post comes down. The screenshot of your request goes up.' }]),
  card('chips', 'Forty cartons came back soft', 'A distributor has returned forty cartons. The packs went soft in the monsoon humidity before they reached the shops.',
    'A snack is a shelf-life business. The makers who survive their first monsoon are the ones who paid for better packing before they paid for a second flavour.', [
      { l: 'Move to nitrogen-flushed packs and replace the forty cartons (₹70,000)', fx: { cash: -70000, hype: 4 }, t: 'The next lot is still crisp in week eight. The distributor doubles his order.' },
      { l: 'Print a shorter shelf life and push stock out faster', fx: { usersPct: -3, morale: -3 }, t: 'It works if every shop sells within the month. Not every shop does.' },
      { l: 'Sell the returned cartons cheap at a weekend market', fx: { cash: 8000, hype: -7 }, t: 'You get some money back, and a few hundred people’s first taste of you is a soft one.' }]),
  card('coffee', 'A month of beans roasted in one day', 'To save on the roaster’s hire you roasted a month of beans in one go. By the third week your regulars can taste it.',
    'Coffee is fresh produce that looks like a dry good. Roasters who roast little and often tie up less money in stock and never have to explain a flat cup.', [
      { l: 'Write off the old beans and roast weekly from now (₹30,000)', fx: { cash: -30000, hype: 5 }, t: 'The Saturday roast becomes a thing people come to watch.' },
      { l: 'Use the old beans for cold brew and roast fresh for the rest', fx: { cash: -9000, usersPct: -2 }, t: 'Cold brew hides most of it. Not all.' },
      { l: 'Sell it as it is until it runs out', fx: { usersPct: -9, hype: -5 }, t: 'Two regulars find another café and do not say why.' }]),
  card('shoes', 'Your size 8 fits like a 7', 'One in three online orders is coming back. Your size 8 fits like a 7, and the courier is charging you both ways.',
    'In footwear the return rate is the business. Brands that fix the fit at the last, not at the returns desk, stop paying for the same pair to travel three times.', [
      { l: 'Remake the lasts and correct the size chart (₹60,000)', fx: { cash: -60000, usersPct: 4, hype: 3 }, t: 'Returns fall to one in ten. Reviews start mentioning the fit.' },
      { l: 'Offer free exchanges and absorb the courier cost', fx: { cash: -25000, morale: -2 }, t: 'Customers are happy. Your margin on each pair is not.' },
      { l: 'Add a line: “order one size up”', odds: 0.4, win: { fx: {}, t: 'Most people read it. Returns ease a little.' }, lose: { fx: { usersPct: -8, hype: -4 }, t: 'Half do not read it, and the other half now get shoes a size too big.' } }]),
  card('razor', 'This month’s blades tug', 'A shipment of cartridges has blades that tug. They went out in this month’s subscription box before anyone tried one.',
    'A subscription is renewed on the worst box, not the best. Companies that test every incoming lot themselves catch what a supplier’s certificate does not.', [
      { l: 'Post replacements to every subscriber and test each lot yourself (₹55,000)', fx: { cash: -55000, hype: 6 }, t: 'A second parcel with a handwritten note. Cancellations stay flat.' },
      { l: 'Replace for anyone who writes in', fx: { cash: -12000, usersPct: -5 }, t: 'A fifth write in. Some of the rest simply cancel next month.' },
      { l: 'Wait for next month’s box to fix it', fx: { usersPct: -11, hype: -5 }, t: 'A month is a long time to shave with a bad blade.' }]),
  card('logistics', 'Eleven parcels short', 'A tempo carrying a client’s two hundred parcels was left unlocked outside a dhaba. Eleven parcels are missing.',
    'A logistics company sells one thing: what was handed over arrives. Operators who pay a loss quickly and fix the cause keep the contract; liability arguments are won in court after the client has gone.', [
      { l: 'Pay the client for all eleven and fit GPS locks on every vehicle (₹55,000)', fx: { cash: -55000, hype: 5 }, t: 'The client renews, and puts the locks in the next contract as your selling point.' },
      { l: 'Pay for the eleven parcels only (₹20,000)', fx: { cash: -20000 }, t: 'The client is satisfied. The tempo is still unlocked.' },
      { l: 'Say the driver is a contractor and it is his liability', fx: { usersPct: -12, hype: -6 }, t: 'The contract allows it. The client moves to someone whose contract does not.' }]),
  card('agri', 'Two tonnes of tomatoes, one day too long', 'Two tonnes of tomatoes you bought from farmers waited a day too long without cold storage. Half cannot be sold.',
    'In farm produce the clock starts at harvest. Buyers who pay growers in full even when the loss was their own are the ones farmers call first next season.', [
      { l: 'Pay the farmers in full and rent cold-store space from now (₹65,000)', fx: { cash: -65000, hype: 5, usersPct: 3 }, t: 'Word travels between villages faster than any app. More farmers sign up.' },
      { l: 'Pay the farmers in full and take the loss (₹35,000)', fx: { cash: -35000, hype: 3 }, t: 'The farmers stay with you. The next hot week will do the same thing.' },
      { l: 'Pay only for what you sold', fx: { usersPct: -10, hype: -8 }, t: 'It is what the contract says. Three farmers sell to the mandi agent next week instead.' }]),
  card('prop', 'The flat was already let', 'A tenant paid a token for a flat listed on your site. The “owner” was a broker, and the flat had been let a week earlier.',
    'A property site is only as good as its worst listing. The platforms that visit and verify are slower to fill, and are the ones people return to for their next move.', [
      { l: 'Refund the token yourself and verify every listing by a visit (₹45,000)', fx: { cash: -45000, hype: 6, usersPct: -3 }, t: 'A third of the listings disappear. The ones left are real, and tenants can tell.' },
      { l: 'Refund the token and block the broker (₹10,000)', fx: { cash: -10000 }, t: 'One broker gone. You have not checked the others.' },
      { l: 'Point to the terms: listings are the owner’s responsibility', fx: { usersPct: -9, hype: -9 }, t: 'The tenant posts the terms, your reply, and his bank statement.' }]),
  card('solar', 'The roof leaks where you drilled', 'The first heavy rain of the monsoon. A customer’s roof is leaking exactly where the mounting bolts went in.',
    'Rooftop solar is a twenty-five-year promise made on somebody’s house. Installers who go back and reseal every roof after the first leak are the ones the neighbours call.', [
      { l: 'Reseal it and waterproof every roof you have installed (₹65,000)', fx: { cash: -65000, hype: 7 }, t: 'You spend a week on ladders in the rain. Two neighbours ask for quotes.' },
      { l: 'Fix this one roof (₹12,000)', odds: 0.4, win: { fx: { cash: -12000 }, t: 'The other roofs hold through the season.' }, lose: { fx: { cash: -12000, usersPct: -8, hype: -8 }, t: 'Three more calls come in the same week of rain.' } },
      { l: 'Say the roof was already weak', fx: { usersPct: -8, hype: -10 }, t: 'The customer’s brother-in-law is a civil engineer. He writes the review.' }]),
];
export const forSector = (sec: string) => CARDS.find((c) => c.sec === sec) || null;
