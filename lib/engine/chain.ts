/*
 * The business chain: who a company of this kind depends on, from the first input to the paying customer.
 *
 * Every kind of business has its own chain. A payments app needs a partner bank, a way onto the payment network, a way
 * to sign up shops and someone watching for fraud. A razor brand needs a blade maker, a factory, a way into shops and a
 * way to be found. Each stage offers three kinds of partner, and each is a real trade: cheaper against more reliable,
 * faster growth against thinner margins, freedom against a long contract.
 *
 * What a partner tells you is a pitch. What they are really like (their true cost, how often they let you down, the
 * contract they will insist on) is hidden until you ask, and you only get a few questions per stage. The choice then
 * sits in the company for months: it moves your margin and your growth every month, and an unreliable partner fails
 * at some point, with the game saying which choice caused it.
 *
 * An option is [name, pitch, margin, growth, reliability, lockMonths, setup]:
 *   margin   points of gross margin against a typical arrangement (+0.03 keeps 3 more of every 100 earned)
 *   growth   change in how fast customers arrive (+0.10 is 10% faster)
 *   reliability  0..1, the chance a month passes without them letting you down is high when this is high
 *   lockMonths   how long the contract ties you in
 *   setup    one-off cost, as a share of half a month's costs
 * Simplified for play from how these industries usually work. Real terms vary by country and by deal.
 */
export type Opt = [n: string, d: string, m: number, g: number, r: number, lock: number, setup: number];
export type Stage = { id: string; t: string; q: string; bad: string; o: [Opt, Opt, Opt] };

const S = (id: string, t: string, q: string, bad: string, a: Opt, b: Opt, c: Opt): Stage => ({ id, t, q, bad, o: [a, b, c] });

export const CHAINS: Record<string, Stage[]> = {
  coffee: [
    S('beans', 'Beans', 'Where do your beans come from?', 'this month\'s beans arrived late and uneven',
      ['A single estate, bought direct', 'One estate, picked for you. You pay more, and you have a story on the bag.', -.03, .1, .8, 12, .4],
      ['A growers\' cooperative', 'Forty small farmers pooling their crop. Steady supply at a fair price.', 0, .03, .9, 6, .2],
      ['A commodity trader', 'Any grade you want by Friday, at the lowest price in the market.', .04, -.05, .65, 0, 0]),
    S('roast', 'Roasting', 'Who roasts it?', 'a whole roast batch came out burnt and was thrown away',
      ['Your own small roaster', 'You control every batch. You also buy the machine and learn to run it.', .03, .05, .85, 0, 1.2],
      ['A craft contract roaster', 'They roast for six brands like yours and know what they are doing.', 0, .02, .85, 6, .1],
      ['An industrial roaster', 'Huge volumes, low price, and a minimum order every month.', .04, -.04, .9, 12, .2]),
    S('ship', 'Getting it to people', 'How does a bag reach the customer?', 'orders reached customers a week late and stale',
      ['Your own website and a courier', 'You keep the customer and the margin. You also answer every "where is my order".', .03, 0, .8, 0, .2],
      ['Marketplaces and delivery apps', 'Millions of shoppers already there. They take a large cut and own the customer.', -.05, .18, .9, 0, .1],
      ['A distributor to cafés and shops', 'One order from them fills two hundred shelves. They want credit and a long contract.', -.03, .1, .75, 12, .3]),
    S('buyers', 'Who buys', 'Who are you really selling to?', 'your biggest buyer delayed payment by two months',
      ['Home drinkers on subscription', 'A bag every two weeks, paid in advance. Slow to build, hard to lose.', .02, .05, .9, 0, .2],
      ['Cafés and offices', 'They order by the sack and pay when they remember.', -.02, .08, .8, 6, .1],
      ['Supermarket shelves', 'Big volume, a listing fee up front, and they can drop you in a season.', -.05, .15, .7, 12, .8]),
  ],
  razor: [
    S('blades', 'Blades', 'Who makes the steel blades?', 'a batch of blades failed the sharpness test',
      ['An established blade maker abroad', 'The same steel the big brands use. Long shipping times and a minimum order.', -.02, .06, .9, 12, .6],
      ['A local blade factory', 'Close by, flexible on quantity, still improving its quality.', .02, 0, .75, 6, .2],
      ['A trading company', 'They will find you blades from whoever is cheapest this month.', .05, -.06, .6, 0, 0]),
    S('make', 'Assembly and packing', 'Who assembles the handles and packs the kits?', 'the packing line shipped kits with missing parts',
      ['A contract manufacturer', 'They do this for three grooming brands. You book a slot on their line.', 0, .02, .88, 6, .2],
      ['Your own small unit', 'Your people, your quality checks, your rent and your machines.', .03, .03, .85, 0, 1.3],
      ['A low-cost workshop', 'Half the price. You will want someone standing there on packing day.', .05, -.03, .65, 0, .1]),
    S('shops', 'Getting onto shelves', 'How does it reach the shop counter?', 'a distributor sat on your stock and shelves went empty',
      ['Regional distributors', 'They already visit every small shop in the area. They want credit and a margin.', -.04, .14, .78, 12, .3],
      ['Online only', 'Your site and the big marketplaces. No shelf, no distributor, slower reach.', .02, .02, .9, 0, .1],
      ['Supermarket and pharmacy chains', 'A few buyers decide for hundreds of stores. Listing fees and tough terms.', -.05, .16, .82, 12, .9]),
    S('repeat', 'Bringing them back', 'How do customers buy the next blades?', 'refill orders failed for a week and nobody noticed',
      ['A blade subscription', 'Refills arrive before they run out. Steady money once it is built.', .03, .06, .88, 0, .3],
      ['They rebuy at the shop', 'No system to run. They may pick up a rival\'s pack instead.', 0, -.03, .9, 0, 0],
      ['Bundles through delivery apps', 'Sold beside the shaving foam in ten minutes. The app takes its share.', -.04, .12, .85, 6, .1]),
  ],
  chips: [
    S('crop', 'Ingredients', 'Where do the potatoes and oil come from?', 'the potato lot was too sugary and fried dark',
      ['Contract farmers', 'They grow the variety you ask for at a fixed price. You commit to the whole crop.', .02, .03, .82, 12, .4],
      ['The wholesale market', 'Buy what you need each week. Prices jump when the season turns.', 0, 0, .7, 0, 0],
      ['A food ingredients supplier', 'Graded, washed and delivered. You pay for the convenience.', -.03, .03, .92, 6, .1]),
    S('fry', 'Making', 'Who fries and packs?', 'a production run went out with stale oil taste',
      ['A co-packer', 'Their line, your recipe. Fast to start, and they also pack for rivals.', 0, .05, .85, 6, .1],
      ['Your own line', 'A fryer, a packer and a food licence in your name.', .04, .03, .86, 0, 1.5],
      ['A small local unit', 'Cheap and nearby. Batch quality depends on who is on shift.', .05, -.04, .62, 0, .1]),
    S('reach', 'Distribution', 'How does a packet reach a shop?', 'packets sat in a hot warehouse and reached shops crushed',
      ['A distributor network', 'Vans that already stop at every small shop. They need credit and a margin.', -.04, .16, .78, 12, .3],
      ['Your own vans in one city', 'You see every shelf yourself. Growth stops where your vans stop.', .02, .03, .9, 0, .7],
      ['Delivery apps and marketplaces', 'Instant reach in big cities. A large cut, and promotions are on you.', -.05, .14, .9, 0, .1]),
    S('shelf', 'The shelf', 'Where will people see it?', 'a chain moved you to the bottom shelf without telling you',
      ['Small neighbourhood shops', 'Thousands of counters, each selling a few packets a day.', 0, .1, .85, 0, .2],
      ['Supermarket chains', 'Big displays, listing fees, and payment after ninety days.', -.05, .15, .72, 12, .9],
      ['Schools, offices and canteens', 'Bulk orders on contract. Steady, and slow to win.', .02, .04, .88, 6, .1]),
  ],
  skincare: [
    S('formula', 'The formula', 'Who develops what goes in the bottle?', 'a new batch separated in the bottle after a month',
      ['Your own chemist and lab', 'Formulas nobody else has. Slow and costly to build.', .03, .06, .85, 0, 1.2],
      ['A contract lab with a library', 'Pick a proven base and adjust it. Others can buy the same base.', 0, .03, .9, 6, .2],
      ['A white-label catalogue', 'Ready products with your label on. On sale in a month.', .04, -.05, .8, 0, .1]),
    S('fill', 'Making and testing', 'Who makes it and tests each batch?', 'a batch failed its safety test after it had shipped',
      ['A certified manufacturer', 'Audited plant, every batch tested, minimum order sizes.', -.03, .04, .93, 12, .4],
      ['A mid-size contract maker', 'Flexible on quantity. Testing is extra if you ask for it.', .01, .02, .8, 6, .1],
      ['The cheapest quote', 'Same ingredients on paper, they say.', .05, -.03, .58, 0, 0]),
    S('sell', 'Where it sells', 'Where do people buy it?', 'a marketplace hid your listing after a pricing dispute',
      ['Your own website', 'You own the customer and the data. You pay for every visitor.', .03, 0, .88, 0, .2],
      ['Beauty marketplaces', 'Shoppers who came to buy skincare. Heavy commission and constant discounts.', -.05, .16, .85, 0, .1],
      ['Pharmacies and beauty stores', 'A shelf builds trust. Staff recommend whoever trains them.', -.03, .1, .8, 12, .6]),
    S('trust', 'Why they believe you', 'Who tells customers it works?', 'a paid review was exposed and screenshots spread',
      ['Dermatologists', 'Slow to win over. When they recommend you, people listen.', -.02, .08, .92, 6, .5],
      ['Creators and influencers', 'Fast attention. It lasts as long as you keep paying.', -.04, .16, .7, 0, .3],
      ['Customer reviews and samples', 'Cheap and honest. It takes many months to add up.', .02, .03, .9, 0, .1]),
  ],
  shoes: [
    S('material', 'Materials', 'Where do the uppers and soles come from?', 'a roll of material came in the wrong shade',
      ['Certified recycled material mills', 'The claim on your box is true. Lead times are long.', -.03, .08, .85, 12, .4],
      ['A regional materials market', 'Good enough, available today, different every time.', .03, -.02, .7, 0, 0],
      ['A sourcing agent', 'One contact handles every supplier and keeps a share.', 0, .02, .82, 6, .1]),
    S('factory', 'The factory', 'Who stitches and lasts the shoes?', 'a production run had soles coming unglued',
      ['An export-grade factory', 'They make for global brands. Minimum of thousands of pairs per style.', -.02, .05, .92, 12, .6],
      ['A mid-size local factory', 'Small runs welcome. Quality varies by line supervisor.', .02, .02, .78, 6, .2],
      ['A cluster of small workshops', 'Cheapest pair you will find. You do the quality checks.', .05, -.04, .6, 0, .1]),
    S('sizes', 'Stock and returns', 'Where does stock sit, and who handles wrong sizes?', 'returns piled up unprocessed and refunds ran late',
      ['A fulfilment company', 'Storage, packing and returns for a fee per pair.', -.02, .05, .88, 6, .1],
      ['Your own warehouse', 'Your shelves and your staff. Rent is due in slow months too.', .02, .02, .85, 0, .9],
      ['Make to order', 'No stock at all. Customers wait three weeks.', .04, -.08, .8, 0, .1]),
    S('stores', 'Selling', 'Where do people try and buy?', 'a retail partner returned a season of unsold stock',
      ['Online with free returns', 'Reach everyone. One pair in four comes back.', -.02, .12, .85, 0, .2],
      ['Multi-brand shoe stores', 'People try them on. The store takes a third and pays late.', -.04, .1, .75, 12, .4],
      ['Your own small stores', 'The full experience. Rent, staff and a long lease.', .01, .06, .9, 24, 1.5]),
  ],
  upi: [
    S('bank', 'Partner bank', 'Which bank holds the money and stands behind you?', 'your partner bank paused new sign-ups for a compliance review',
      ['A large established bank', 'Nobody questions their name. Every change takes them months.', -.02, .04, .95, 24, .6],
      ['A small tech-friendly bank', 'They move at your speed. Regulators watch them closely.', .02, .1, .72, 12, .3],
      ['Two banks, split', 'If one stops, the other carries on. Twice the paperwork.', -.03, .05, .93, 12, .9]),
    S('rails', 'Payment rails', 'How do you connect to the payment network?', 'payments failed for three hours at the evening peak',
      ['Through a payments processor', 'Live in weeks. They charge on every payment.', -.04, .1, .88, 6, .1],
      ['Your own direct connection', 'Lowest cost per payment once it is built and certified.', .04, 0, .85, 0, 1.4],
      ['A low-cost aggregator', 'Cheap and quick. Success rates drop on busy days.', .02, .04, .62, 0, 0]),
    S('merchants', 'Signing up shops', 'How do shops start accepting you?', 'field agents signed up hundreds of fake shops for the bonus',
      ['Your own field team', 'Agents who walk every market street. Expensive and thorough.', -.03, .14, .85, 0, .8],
      ['Agencies paid per sign-up', 'Fast numbers. Some of those shops never take a payment.', .01, .18, .6, 6, .2],
      ['Self sign-up in the app', 'Costs almost nothing. Only the keenest shops bother.', .04, -.04, .92, 0, .1]),
    S('risk', 'Fraud and checks', 'Who stops fraud and checks identities?', 'a fraud ring moved money through your app for a week',
      ['An in-house risk team', 'They learn your patterns. Salaries, and it takes a year to get good.', -.02, .02, .9, 0, .8],
      ['A specialist fraud vendor', 'Good from day one. A fee per check and their rules, not yours.', -.03, .03, .9, 12, .2],
      ['Basic rules and manual review', 'Enough while you are small.', .04, .02, .55, 0, 0]),
  ],
  saas: [
    S('cloud', 'Where it runs', 'Where does your software run?', 'your service was down for six hours in a regional outage',
      ['A major cloud, one region', 'Everything works together. The bill grows with every customer.', -.02, .04, .88, 12, .1],
      ['A major cloud, two regions', 'If one region fails you stay up. Nearly double the cost.', -.05, .05, .97, 12, .3],
      ['A budget host', 'A third of the price. You are your own operations team.', .05, -.02, .68, 0, .1]),
    S('ai', 'The AI inside', 'Whose AI models power the product?', 'the model provider changed its pricing and limits overnight',
      ['A leading model provider', 'The best quality available. You pay per use and depend on their roadmap.', -.04, .12, .85, 0, .1],
      ['Open models you host', 'Predictable cost and your own control. You need people who can run it.', .03, .04, .8, 0, .9],
      ['Two providers with a fallback', 'Switch if one fails or raises prices. More engineering to maintain.', -.02, .08, .95, 0, .5]),
    S('reach', 'Finding customers', 'How do businesses find and buy it?', 'your reseller pushed a rival\'s product to your leads',
      ['Self-serve with a free trial', 'They sign up and pay by card. Small deals, low cost per customer.', .03, .08, .9, 0, .2],
      ['Your own sales team', 'Bigger contracts, long sales cycles, salaries either way.', -.03, .1, .85, 0, .8],
      ['Resellers and accountants', 'They already have the clients\' trust. They keep a share for ever.', -.04, .14, .72, 12, .2]),
    S('setup', 'Getting customers live', 'Who sets customers up and keeps them?', 'a wave of new customers got stuck in setup and cancelled',
      ['Guided setup by your team', 'Every customer goes live properly. It does not scale by itself.', -.03, .05, .92, 0, .4],
      ['Implementation partners', 'They do the work and charge the customer. Quality is theirs, blame is yours.', .01, .08, .7, 6, .1],
      ['Videos and help pages', 'Costs almost nothing. Some customers never get past step two.', .04, -.03, .8, 0, .1]),
  ],
  edtech: [
    S('teachers', 'Teachers', 'Who teaches?', 'your most popular teacher left and took students along',
      ['Star teachers on revenue share', 'Students follow them. So does their bargaining power.', -.05, .16, .68, 12, .3],
      ['Salaried teachers you train', 'Your method, your brand. Slower to become known.', -.01, .05, .9, 0, .6],
      ['Recorded courses by freelancers', 'Pay once, sell for ever. Nobody answers doubts live.', .04, -.03, .85, 0, .2]),
    S('content', 'Course material', 'Who writes the tests and study material?', 'an answer key had errors the week before the exam',
      ['An in-house academic team', 'Checked twice and updated for every exam change.', -.02, .04, .92, 0, .7],
      ['Licensed from a publisher', 'Trusted material. The same as three rivals use.', 0, .02, .9, 12, .2],
      ['Generated with AI, lightly checked', 'A full question bank in a week.', .04, .02, .6, 0, .1]),
    S('reach', 'Finding students', 'How do students find you?', 'a partner centre closed mid-term and parents came to you',
      ['Free classes on video platforms', 'Huge reach at no cost. Few viewers ever pay.', .03, .12, .85, 0, .1],
      ['Partner coaching centres', 'A classroom and a local name in each town. They take a share.', -.04, .12, .72, 12, .4],
      ['Paid ads and sales calls', 'Predictable sign-ups for as long as you keep spending.', -.05, .14, .85, 0, .2]),
    S('pay', 'How families pay', 'How do families pay the fee?', 'a lender partner was accused of mis-selling loans to parents',
      ['Monthly subscription', 'Easy to start and easy to cancel after the exam.', 0, .08, .88, 0, .1],
      ['Full course paid up front', 'Cash early. Refund fights when a student drops out.', .03, -.02, .82, 0, .1],
      ['Instalments through a lender', 'More families can afford it. The lender\'s behaviour is on your name.', -.02, .14, .62, 12, .2]),
  ],
  health: [
    S('doctors', 'Doctors', 'Who are the doctors?', 'a consulting doctor was found practising without a valid licence',
      ['Doctors employed by you', 'Checked, trained and available. The largest cost you have.', -.04, .05, .93, 0, .8],
      ['A network of partner clinics', 'Wide reach quickly. Every clinic does things its own way.', -.01, .12, .74, 12, .3],
      ['Freelance doctors per consult', 'Pay only when there is a patient. Evenings and weekends go uncovered.', .04, .02, .66, 0, .1]),
    S('labs', 'Tests and medicines', 'Who runs tests and supplies medicines?', 'lab reports were mixed up between two patients',
      ['An accredited lab chain', 'Results doctors trust. Fixed prices and a long contract.', -.03, .05, .94, 12, .3],
      ['Local labs city by city', 'Better margins and faster pick-ups. Quality differs by city.', .03, .06, .7, 0, .2],
      ['Refer patients out', 'Nothing to manage. Nothing to earn either.', 0, -.04, .9, 0, 0]),
    S('records', 'Patient records', 'Where do patient records live?', 'a records vendor exposed patient files online',
      ['A certified health records system', 'Built for privacy rules and audits. Costly and rigid.', -.03, .02, .95, 12, .5],
      ['Your own system', 'Fits your product exactly. Every privacy rule is yours to meet.', .02, .04, .78, 0, 1],
      ['A general cloud database', 'Quick and cheap. Not designed for medical data.', .04, .03, .55, 0, .1]),
    S('payer', 'Who pays', 'Who pays for care?', 'an insurer rejected a month of claims over paperwork',
      ['Patients pay directly', 'Simple and immediate. Only some can afford it.', .02, .03, .9, 0, .1],
      ['Insurers', 'Many more patients. Claims are slow and often disputed.', -.04, .14, .68, 12, .5],
      ['Employers, for their staff', 'One contract covers thousands. Long sales cycles and yearly renewals.', -.01, .1, .82, 12, .4]),
  ],
  qcom: [
    S('supply', 'Stock', 'Who supplies the groceries?', 'half the fresh produce arrived unsellable',
      ['Direct from brands and farms', 'Best margins and freshest stock. Dozens of relationships to manage.', .04, .03, .78, 6, .5],
      ['Wholesale distributors', 'One truck brings everything. Their margin comes out of yours.', -.02, .04, .88, 6, .1],
      ['Cash-and-carry runs', 'Buy what ran out, today. Highest prices and missing items.', -.04, -.03, .7, 0, 0]),
    S('stores', 'Dark stores', 'Who runs the small warehouses in each neighbourhood?', 'a store was sealed over a missing food licence',
      ['Leased and run by you', 'Your layout, your pickers, your speed. Rent on every site.', -.02, .08, .9, 12, 1.2],
      ['Franchise partners', 'They pay for the store and staff. They also cut corners you cannot see.', .03, .12, .68, 12, .3],
      ['Shared space in existing shops', 'Open tomorrow at almost no cost. Slow picking and wrong items.', .04, .02, .6, 0, .1]),
    S('riders', 'Riders', 'Who delivers?', 'riders went on strike over pay for two days',
      ['Riders on your payroll', 'Reliable and in uniform. Paid whether orders come or not.', -.05, .05, .9, 0, .5],
      ['Gig riders paid per order', 'Cost follows demand. They leave for whoever pays more this week.', .02, .08, .72, 0, .1],
      ['A delivery fleet company', 'They guarantee riders at peak. A fee per order and a contract.', -.02, .06, .86, 12, .2]),
    S('basket', 'What sells', 'What do you push customers to buy?', 'a private-label product was recalled',
      ['Daily essentials', 'Milk and bread bring people back daily. Almost no margin.', -.03, .12, .9, 0, .1],
      ['Your own private labels', 'Double the margin. You are now a food brand too.', .05, .02, .74, 6, .7],
      ['Premium and impulse items', 'Ice cream at midnight pays well. It is not a weekly habit.', .03, .04, .85, 0, .2]),
  ],
  food: [
    S('kitchens', 'Kitchens', 'Who cooks?', 'a partner kitchen failed a hygiene inspection',
      ['Restaurant partners', 'Thousands of menus at once. They resent your commission.', 0, .12, .78, 6, .2],
      ['Your own cloud kitchens', 'Your recipes and your margin. Rent, chefs and equipment.', .04, .04, .86, 12, 1.3],
      ['Home chefs', 'Food nobody else has. Capacity of one stove each.', .02, .05, .65, 0, .1]),
    S('riders', 'Delivery', 'Who carries the food?', 'riders logged off in the rain and orders went cold',
      ['Gig riders paid per order', 'Flexible and cheap on quiet days. Scarce when it rains.', .02, .08, .68, 0, .1],
      ['Riders on your payroll', 'They show up in any weather. A fixed cost every day.', -.05, .05, .92, 0, .5],
      ['Restaurants deliver themselves', 'No fleet to run. Delivery times are out of your hands.', .04, -.04, .7, 0, 0]),
    S('demand', 'Orders', 'How do orders come in?', 'your largest office client moved to a rival overnight',
      ['Discounts and free delivery', 'Orders jump. They fall the day the discount ends.', -.06, .2, .8, 0, .3],
      ['A paid membership', 'Members order twice as often. It takes time to sign them up.', .02, .08, .9, 0, .3],
      ['Office and event catering', 'Large planned orders on contract. A few clients are most of it.', .03, .05, .74, 6, .2]),
    S('packs', 'Packaging and quality', 'Who makes sure it arrives right?', 'leaking containers ruined a day of orders',
      ['Standard sealed packaging you supply', 'Every order looks and travels the same. A cost on each one.', -.03, .05, .92, 6, .3],
      ['Kitchens use their own', 'Free for you. Soggy, spilled or perfect, depending.', .03, -.02, .62, 0, 0],
      ['Spot checks and mystery orders', 'You find the bad kitchens before customers do.', -.01, .04, .86, 0, .2]),
  ],
  logistics: [
    S('fleet', 'Vehicles', 'Whose trucks and vans carry the goods?', 'a third of your contracted vehicles did not turn up',
      ['Your own fleet', 'Always available and in your colours. Loans, drivers and repairs.', -.03, .05, .92, 24, 1.5],
      ['Contracted fleet owners', 'Vehicles when you need them at agreed rates.', .01, .08, .8, 12, .3],
      ['The spot market', 'Cheapest truck available today. No promise about tomorrow.', .04, .04, .6, 0, 0]),
    S('hubs', 'Sorting hubs', 'Where are parcels sorted?', 'a hub flooded and two days of parcels were lost',
      ['Automated hubs you build', 'Fast and accurate at scale. A very large bet.', .03, .06, .9, 24, 1.5],
      ['Leased warehouse space', 'Open in a month. Sorting by hand.', 0, .05, .82, 12, .4],
      ['Partner depots', 'Someone else\'s floor and staff, shared with their other clients.', .02, .08, .66, 6, .1]),
    S('lastmile', 'The last mile', 'Who hands over the parcel?', 'delivery partners faked "customer not home" to finish early',
      ['Your own delivery staff', 'Trained and tracked. Costly outside big cities.', -.04, .04, .9, 0, .6],
      ['Local delivery partners', 'Reach every small town. Service differs town by town.', .02, .12, .68, 6, .2],
      ['Pick-up points in shops', 'Cheap, and no failed deliveries. Some customers will not walk.', .04, .02, .85, 0, .2]),
    S('clients', 'Clients', 'Whose parcels do you carry?', 'your largest client squeezed rates and paid sixty days late',
      ['A few large online sellers', 'Huge steady volume. They set the price.', -.04, .16, .72, 12, .2],
      ['Thousands of small businesses', 'Better rates and no single client can sink you. Hard to reach.', .03, .06, .9, 0, .5],
      ['Businesses moving goods to each other', 'Scheduled, heavy and predictable. Long contracts to win.', .01, .06, .86, 12, .4]),
  ],
  agri: [
    S('farmers', 'Farmers', 'How do you work with farmers?', 'farmers sold your promised crop to a trader paying cash',
      ['Through farmer groups', 'One agreement covers hundreds of farms. Leaders must be kept on side.', 0, .1, .8, 12, .3],
      ['Field officers village by village', 'Trust built in person. Slow and costly to expand.', -.04, .06, .9, 0, .7],
      ['An app farmers use themselves', 'Scales instantly on paper. Many farmers do not use apps.', .04, .03, .62, 0, .2]),
    S('inputs', 'Seeds and advice', 'What do you give farmers?', 'a seed lot you supplied failed to germinate',
      ['Certified inputs from known brands', 'Farmers trust the bag. Thin margin for you.', -.03, .06, .93, 6, .3],
      ['Your own label inputs', 'Much better margin. Your name is on every failed crop.', .05, .02, .68, 6, .6],
      ['Advice only', 'Nothing to stock or deliver. Hard to charge for.', .02, -.04, .9, 0, .1]),
    S('cold', 'Storage and transport', 'How does produce travel?', 'a refrigerated truck broke down and the load spoiled',
      ['Cold storage and chilled trucks', 'Produce arrives fresh. Heavy cost on every route.', -.05, .08, .9, 12, 1.2],
      ['Open trucks, fast routes', 'Cheap. A third of soft produce is lost in summer.', .04, .02, .6, 0, .1],
      ['Shared cold chain operators', 'Pay for the space you use. Their schedule, not yours.', -.01, .05, .8, 6, .2]),
    S('buyers', 'Buyers', 'Who buys the crop?', 'a buyer rejected a truckload on quality at the gate',
      ['Food companies on contract', 'Agreed prices before planting. Strict quality rules.', .02, .06, .82, 12, .3],
      ['Retail chains and delivery apps', 'Daily orders, high standards, late payment.', -.02, .12, .74, 6, .3],
      ['Wholesale markets', 'Everything sells the same day at whatever the price is.', -.03, .02, .85, 0, 0]),
  ],
  ev: [
    S('battery', 'Batteries', 'Where do the battery packs come from?', 'a batch of battery packs was recalled for overheating',
      ['A top cell maker, packs built by you', 'The safest cells and your own pack design. Capital heavy.', -.03, .08, .93, 24, 1.4],
      ['A pack supplier', 'Ready packs with a warranty. A large share of every scooter\'s cost.', -.01, .05, .85, 12, .3],
      ['Imported low-cost packs', 'A much cheaper scooter. Nobody has tested them through a summer.', .06, .04, .52, 0, .1]),
    S('build', 'Building', 'Who builds the scooter?', 'the assembly line stopped for a week waiting on one part',
      ['Your own factory', 'Full control of quality and pace. The largest cheque you will sign.', .03, .06, .88, 24, 1.5],
      ['A contract manufacturer', 'Producing in months. They build for your rivals as well.', -.01, .08, .84, 12, .4],
      ['Kits assembled locally', 'Fast and cheap to start. Little that is truly yours.', .03, -.03, .68, 0, .2]),
    S('charge', 'Charging and service', 'How do owners charge and repair?', 'service centres had no spare parts for a month',
      ['Your own service centres and chargers', 'Owners feel looked after. Slow and costly city by city.', -.04, .1, .9, 12, 1.2],
      ['Partner garages and public chargers', 'Wide coverage quickly. Repairs of mixed quality.', .01, .08, .7, 6, .2],
      ['Swappable batteries at shops', 'No waiting to charge. A network to build and stock.', -.02, .12, .8, 12, .9]),
    S('sell', 'Selling', 'How are scooters sold?', 'dealers discounted heavily and blamed your prices',
      ['Your own showrooms', 'One price and one experience. Rent in every city.', .02, .05, .9, 24, 1.2],
      ['Dealers', 'Hundreds of towns in a year. They want margin and stock on credit.', -.04, .16, .74, 12, .3],
      ['Fleets and delivery companies', 'Hundreds of scooters per order. Hard bargaining and heavy use.', -.02, .1, .82, 12, .3]),
  ],
  solar: [
    S('panels', 'Panels and inverters', 'Whose equipment goes on the roof?', 'inverters from one shipment kept failing in the heat',
      ['Top-tier makers', 'Twenty-five year warranties that will be honoured. Highest price.', -.04, .06, .94, 12, .4],
      ['Mid-range makers', 'Good value. Warranty service is slow.', 0, .04, .8, 6, .2],
      ['Whatever is cheapest this quarter', 'Wins every price comparison.', .05, .04, .55, 0, 0]),
    S('install', 'Installation', 'Who climbs onto the roof?', 'an installation leaked through a customer\'s ceiling',
      ['Your own trained crews', 'Every roof done your way. Wages on rainy days too.', -.03, .05, .92, 0, .8],
      ['Certified local installers', 'Many towns at once. You inspect a sample.', .01, .12, .76, 6, .2],
      ['Any contractor available', 'Cheapest and fastest to book.', .04, .06, .52, 0, 0]),
    S('money', 'Financing', 'How do customers afford it?', 'a lender stopped approving loans in the middle of the season',
      ['Bank loan partners', 'Low rates customers trust. Slow approvals.', 0, .1, .8, 12, .3],
      ['Pay monthly, you own the system', 'Easy yes from customers. Your cash is tied up for years.', -.04, .18, .82, 24, 1.3],
      ['Customers pay in full', 'No risk and immediate cash. Only some can.', .03, -.04, .95, 0, 0]),
    S('grid', 'Approvals', 'Who handles permits and the grid connection?', 'forty finished systems waited months for grid approval',
      ['An in-house approvals team', 'They know every office and form. Salaries all year.', -.02, .06, .9, 0, .5],
      ['Local agents', 'Fast where they have contacts. You never quite know how.', .01, .08, .64, 0, .1],
      ['Customers apply themselves', 'Free for you. Many give up halfway.', .03, -.06, .7, 0, 0]),
  ],
  prop: [
    S('listings', 'Listings', 'Where do property listings come from?', 'a third of your listings turned out to be already sold',
      ['Direct from owners, verified by you', 'Every listing is real. Slow and costly to collect.', -.04, .08, .93, 0, .6],
      ['Brokers upload their own', 'Thousands of listings in weeks. Many duplicates and fakes.', .03, .14, .58, 0, .1],
      ['Developers on contract', 'New projects with marketing budgets. Buyers suspect you favour them.', .02, .06, .82, 12, .2]),
    S('visits', 'Viewings', 'Who shows the property?', 'agents took buyers off the platform to close privately',
      ['Your own field agents', 'Consistent and accountable. A salary for every neighbourhood.', -.04, .06, .9, 0, .7],
      ['Partner brokers', 'They know the area. They may close the deal without you.', .02, .1, .62, 6, .1],
      ['Video tours', 'Scale to any city instantly. Few people buy a home from a video.', .04, .02, .85, 0, .3]),
    S('paper', 'Loans and paperwork', 'Who handles loans and legal checks?', 'a sale collapsed over a title problem you missed',
      ['Bank and law-firm partners', 'Proper checks and competitive loans. They share the fee.', -.02, .08, .9, 12, .3],
      ['An in-house team', 'One smooth process and all the fees. Liability is yours.', .03, .05, .8, 0, .9],
      ['Leave it to the buyer', 'Nothing to run. Many deals die at this step.', .02, -.06, .75, 0, 0]),
    S('fee', 'Who pays you', 'Who pays, and for what?', 'your biggest developer client cut its budget to zero',
      ['Commission on completed sales', 'Large fees. Months between payments.', .03, .04, .72, 0, .1],
      ['Subscriptions from brokers', 'Steady monthly income. Brokers leave in a slow market.', 0, .08, .82, 0, .2],
      ['Advertising from developers', 'Easy money in a boom. First budget cut in a slump.', .02, .1, .66, 6, .1]),
  ],
};

/** The chain for a kind of business: its own if it has one, otherwise the chain of the kind it is built on. */
export function chainFor(sector: string, base?: string): Stage[] | null { return CHAINS[sector] || (base ? CHAINS[base] : null) || null; }

const h32 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
/** What a partner is really like in this game: the listed traits, moved a little by the game's seed so no two games match. */
export function truth(st: Stage, i: number, seed: number) {
  const o = st.o[i], a = h32(`${seed}|${st.id}|${i}|r`), b = h32(`${seed}|${st.id}|${i}|m`);
  return { n: o[0], d: o[1], m: Math.round((o[2] + (b - .5) * .03) * 1000) / 1000, g: o[3], r: Math.max(.35, Math.min(.98, Math.round((o[4] + (a - .5) * .24) * 100) / 100)), lock: o[5], setup: o[6] };
}
export const QUESTIONS = ['What will this really cost me?', 'How often do you let customers down?', 'What contract do you want?', 'How much will this help me grow?'];
/** A partner's answer to a question: honest about cost and terms, and evasive about reliability when it is poor. */
export function answer(t: ReturnType<typeof truth>, q: number): string {
  if (q === 0) return t.m >= .03 ? 'You will not find cheaper. We keep it lean.' : t.m >= .005 ? 'A little under what most charge.' : t.m > -.02 ? 'About the going rate.' : 'We are not the cheap option, and we will not pretend to be.';
  if (q === 1) return t.r >= .88 ? 'Call any three of our customers. We have missed almost nothing in two years.' : t.r >= .76 ? 'Now and then, in a bad month. We tell you early when it happens.' : t.r >= .64 ? 'We are growing fast, so the odd thing slips. Everyone has that.' : 'Let\'s not dwell on problems. You will be happy with us.';
  if (q === 2) return (t.lock >= 24 ? 'Two years, with minimum volumes.' : t.lock >= 12 ? 'A one-year contract.' : t.lock >= 6 ? 'Six months to start.' : 'No contract. Leave whenever you like.') + (t.setup >= 1 ? ' And a large investment up front.' : t.setup >= .4 ? ' There is a meaningful set-up cost.' : t.setup > 0 ? ' A small set-up fee.' : ' Nothing to pay up front.');
  return t.g >= .12 ? 'This is the fastest way to reach a lot of customers.' : t.g >= .05 ? 'You will grow steadily with us.' : t.g >= 0 ? 'It will not change your growth much either way.' : 'Honestly, growth will be slower this way.';
}
export const ASK_MAX = 5;

/* AI agents and people: how well agents do a team's work in each kind of business (1 = as well as the people). */
const AIQ: Record<string, Record<string, number>> = {
  saas: { sup: 1.05, eng: .95, rep: .8 }, upi: { sup: .7, eng: .85, rep: .75 }, edtech: { sup: .9, eng: .9, rep: .85 }, health: { sup: .55, eng: .8, rep: .7 },
  qcom: { sup: .9, eng: .9, rep: .7 }, food: { sup: .85, eng: .9, rep: .7 }, logistics: { sup: .85, eng: .85, rep: .65 }, agri: { sup: .6, eng: .85, rep: .5 },
  prop: { sup: .8, eng: .9, rep: .6 }, goods: { sup: .9, eng: .7, rep: .6 },
};
export const AI_ROLES = ['sup', 'rep', 'eng'] as const;
export function aiQuality(sector: string, base: string, grp: string, role: string): number { const t = AIQ[sector] || AIQ[base] || (grp === 'goods' ? AIQ.goods : AIQ.saas); return t[role] ?? .85; }
export const AI_WHY: Record<string, string> = {
  sup: 'Agents answer instantly at any hour. They are weakest where a wrong answer costs money or health.',
  rep: 'Agents follow up every lead. Large buyers and distributors still want a person across the table.',
  eng: 'Agents speed up routine building, testing and paperwork. Someone senior still has to check the work.',
};
