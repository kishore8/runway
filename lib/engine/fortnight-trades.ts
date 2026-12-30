/*
 * What each kind of business calls the things in a fortnight (fortnight-squeeze.ts): who its customers are, what goes
 * wrong for them, what the real cause turns out to be, the proper fix and the narrow one, the offer a rival runs, and
 * what a large account asks for. Words only: no number here changes what happens.
 *
 * One entry per sector in the game (tests/fortnight-trades.test.ts fails when a sector has none). To add a sector,
 * add its entry: the problem should be one a founder of that business would recognise, found by talking to
 * customers, with a narrow fix that helps the people who complained and a full one that takes the team both weeks.
 * What goes wrong after that problem is fixed is in LATER, at the end of the file.
 */
export type Trade = {
  /** the people who have the problems, and what a problem is called */
  who: string;
  cases: string;
  call: string;
  /** what the operations lead says on Monday: the symptom, not the cause */
  symptom: string;
  /** what one customer says on the call: the cause */
  found: string;
  /** the team that is booked for the work, and whom the tech lead speaks for */
  team: string;
  fix: { n: string; s: string; t: string; done: string };
  narrow: { n: string; s: string; t: string; done: string; for: string };
  /** what an investor is shown: the long name, and the short one used after it has been named */
  owed: string;
  short?: string;
  promo: { n: string; s: string; t: string };
  /** who an offer brings in, and what the rival is doing */
  trial: string;
  rival: string;
  account: { n: (name: string) => string; s: string; ask: string; t: string; unit: string; live: (n: number) => string };
  /** the people lent to support for a week, and what there is less of while they are away */
  lend: string;
  less: string;
};

export const TRADES: Record<string, Trade> = {
  upi: {
    who: 'merchants', cases: 'complaints', call: 'Call five merchants with open tickets',
    symptom: 'The payment went through. It is the next morning’s settlement report that shop owners cannot reconcile.',
    found: 'Our night shift closes after midnight. Your report puts those receipts under the next day. Can I choose the closing time?',
    team: 'Engineering team',
    fix: { n: 'Rebuild settlement reports', s: 'Reports', t: 'The whole report, for every merchant.', done: 'Delivered the report.' },
    narrow: { n: 'Set a custom closing time for the pilot stores', s: 'Closing time', t: 'Shops that close after midnight choose where their day ends.', done: 'Pilot stores can reconcile.', for: 'the pilot stores' },
    owed: 'settlement report', short: 'report',
    promo: { n: 'Run a cashback pilot', s: 'Cashback', t: 'First-time payers get money back.' },
    trial: 'first-time payers', rival: 'has launched cashback for first-time payers',
    account: { n: (x) => `Connect ${x}`, s: 'Chain', ask: 'its integration', t: 'Their stores go live on Friday of week two.', unit: 'stores', live: (n) => `${n} stores went live.` },
    lend: 'onboarding staff', less: 'ordinary onboarding',
  },
  qcom: {
    who: 'customers', cases: 'complaints', call: 'Call five customers who complained',
    symptom: 'Orders leave the dark store on time. It is the swaps people are angry about: they find out at the door.',
    found: 'I ordered full-cream milk and got toned. Nobody asked me. Can I mark the things you must never swap?',
    team: 'Supply chain team',
    fix: { n: 'Rebuild substitutions', s: 'Swaps', t: 'Ask before swapping, for every item and every customer.', done: 'Customers are asked before every swap.' },
    narrow: { n: 'Add a “never swap” list in the pilot stores', s: 'No-swap list', t: 'Customers of the stores that complained mark what cannot change.', done: 'Pilot stores honour a “never swap” list.', for: 'the pilot stores' },
    owed: 'substitution fix',
    promo: { n: 'Run a free-delivery week', s: 'Free delivery', t: 'First orders are delivered free.' },
    trial: 'first-time customers', rival: 'has launched free delivery on first orders',
    account: { n: (x) => `Open a counter for ${x}`, s: 'Counter', ask: 'its own counter in the app', t: 'Their outlets go live on Friday of week two.', unit: 'outlets', live: (n) => `${n} of their outlets went live.` },
    lend: 'partnerships staff', less: 'new brand partners',
  },
  insure: {
    who: 'policyholders', cases: 'complaints', call: 'Call five policyholders with a claim open',
    symptom: 'Policies are issued in minutes. It is claims people are calling about: they upload documents and hear nothing.',
    found: 'I sent the hospital bill twice. Nobody told me the photo could not be read. Can you tell me the same day?',
    team: 'Platform team',
    fix: { n: 'Rebuild claim status', s: 'Claims', t: 'Every claim shows where it is and what is missing.', done: 'Claim status is live.' },
    narrow: { n: 'Check documents the same day for hospital claims', s: 'Doc check', t: 'The claims that complained most hear back within a day.', done: 'Hospital claims get a same-day answer.', for: 'hospital claims' },
    owed: 'claims turnaround report', short: 'claims report',
    promo: { n: 'Run a first-month-free offer', s: 'Free month', t: 'New policyholders pay nothing for a month.' },
    trial: 'new policyholders', rival: 'is giving the first month free',
    account: { n: (x) => `Cover the staff of ${x}`, s: 'Group cover', ask: 'cover for its staff', t: 'Their group policy starts on Friday of week two.', unit: 'group policies', live: (n) => `${n} group policies started.` },
    lend: 'advisors', less: 'new policies sold',
  },
  saas: {
    who: 'customers', cases: 'tickets', call: 'Call five customers with open tickets',
    symptom: 'The product is up. It is the monthly export finance teams write in about: the numbers do not match their books.',
    found: 'Our financial year starts in April. Your export assumes January. Can I set the year myself?',
    team: 'Engineering team',
    fix: { n: 'Rebuild the reports export', s: 'Export', t: 'Every report, for every workspace.', done: 'Delivered the new export.' },
    narrow: { n: 'Add a financial-year setting for the pilot accounts', s: 'Year setting', t: 'The accounts that complained choose when their year starts.', done: 'Pilot accounts can close their books.', for: 'the pilot accounts' },
    owed: 'export fix',
    promo: { n: 'Run a free-seats month', s: 'Free seats', t: 'New teams get a month without paying.' },
    trial: 'trial teams', rival: 'is giving new teams a free month',
    account: { n: (x) => `Build single sign-on for ${x}`, s: 'Sign-on', ask: 'single sign-on before it renews', t: 'Their seats go live on Friday of week two.', unit: 'seats', live: (n) => `${n} of their seats went live.` },
    lend: 'account executives', less: 'new accounts signed',
  },
  aiglobal: {
    who: 'store owners', cases: 'tickets', call: 'Call five store owners with open tickets',
    symptom: 'The model answers. It is the tone store owners complain about: replies go to their shoppers sounding nothing like them.',
    found: 'It called my customer “dear valued shopper”. We sell skateboards. Can I show it how we talk?',
    team: 'AI team',
    fix: { n: 'Rebuild brand voice', s: 'Voice', t: 'Every reply, for every store.', done: 'Delivered brand voice.' },
    narrow: { n: 'Let the pilot stores upload their own examples', s: 'Examples', t: 'The stores that complained teach it how they talk.', done: 'Pilot stores sound like themselves.', for: 'the pilot stores' },
    owed: 'brand voice release',
    promo: { n: 'Run a free-month offer', s: 'Free month', t: 'New stores get a month without paying.' },
    trial: 'trial stores', rival: 'is giving the first month free',
    account: { n: (x) => `Connect the helpdesk of ${x}`, s: 'Helpdesk', ask: 'its helpdesk connected', t: 'Their stores go live on Friday of week two.', unit: 'stores', live: (n) => `${n} of their stores went live.` },
    lend: 'account executives', less: 'new stores signed',
  },
  health: {
    who: 'patients', cases: 'complaints', call: 'Call five patients who complained',
    symptom: 'Doctors are on time. It is afterwards patients call about: the prescription arrives and nobody says what happens next.',
    found: 'The doctor said come back in two weeks. I could not find where to book it. Can it be booked before I leave the call?',
    team: 'Platform team',
    fix: { n: 'Rebuild follow-up care', s: 'Follow-ups', t: 'Every consultation ends with the next step booked.', done: 'Follow-up care is live.' },
    narrow: { n: 'Add one-tap rebooking at the pilot clinics', s: 'Rebooking', t: 'Patients of the clinics that complained rebook in one tap.', done: 'Pilot clinics rebook in one tap.', for: 'the pilot clinics' },
    owed: 'follow-up numbers',
    promo: { n: 'Run a free first consultation', s: 'Free consult', t: 'A first visit costs nothing.' },
    trial: 'first-time patients', rival: 'is offering the first consultation free',
    account: { n: (x) => `Connect ${x}`, s: 'Hospital', ask: 'its doctors on your platform', t: 'Their doctors go live on Friday of week two.', unit: 'doctors', live: (n) => `${n} of their doctors went live.` },
    lend: 'partnerships staff', less: 'new clinic partners',
  },
  edtech: {
    who: 'parents', cases: 'complaints', call: 'Call five parents who complained',
    symptom: 'Classes start on time. It is the homework parents write about: it is marked days late, after the next class.',
    found: 'She submitted on Sunday. The marks came on Thursday, after the test. Can the teacher see what is waiting before each class?',
    team: 'Platform team',
    fix: { n: 'Rebuild homework marking', s: 'Marking', t: 'Every batch, every teacher.', done: 'New marking is live.' },
    narrow: { n: 'Show pilot teachers what is waiting before class', s: 'Waiting list', t: 'The batches that complained get marks before the next class.', done: 'Pilot batches get marks before the next class.', for: 'the pilot batches' },
    owed: 'marking turnaround numbers', short: 'marking numbers',
    promo: { n: 'Run a free trial fortnight', s: 'Free trial', t: 'New students get two weeks without paying.' },
    trial: 'trial students', rival: 'is giving two weeks free',
    account: { n: (x) => `Set up ${x}`, s: 'School', ask: 'its own batches and timetable', t: 'Their students start on Friday of week two.', unit: 'students', live: (n) => `${n} of their students started.` },
    lend: 'admissions counsellors', less: 'new admissions',
  },
  gaming: {
    who: 'players', cases: 'complaints', call: 'Call five players who complained',
    symptom: 'Servers are fine. It is purchases players are angry about: the coins arrive after the match they bought them for.',
    found: 'I paid before the final round. The coins came ten minutes later. Can it hold my place while the payment clears?',
    team: 'Game team',
    fix: { n: 'Rebuild purchase delivery', s: 'Purchases', t: 'Coins land before the next round, for everyone.', done: 'Purchases arrive in time.' },
    narrow: { n: 'Hold a player’s place while payment clears, in the pilot rooms', s: 'Hold place', t: 'The rooms that complained wait for the payment.', done: 'Pilot rooms hold a player’s place.', for: 'the pilot rooms' },
    owed: 'purchase fix',
    promo: { n: 'Run a double-coins weekend', s: 'Double coins', t: 'First-time buyers get twice the coins.' },
    trial: 'first-time buyers', rival: 'is running double coins for new players',
    account: { n: (x) => `Launch the tie-in with ${x}`, s: 'Tie-in', ask: 'its branded rooms', t: 'Their rooms open on Friday of week two.', unit: 'branded rooms', live: (n) => `${n} branded rooms opened.` },
    lend: 'partnerships staff', less: 'new partners',
  },
  food: {
    who: 'customers', cases: 'complaints', call: 'Call five customers who complained',
    symptom: 'Riders are on time. It is what is in the bag: items missing, and the restaurant says it packed them.',
    found: 'Two of four items came. The app showed all four packed. Can the kitchen tick each item before it seals the bag?',
    team: 'Platform team',
    fix: { n: 'Rebuild order packing', s: 'Packing', t: 'Every restaurant checks every bag.', done: 'Packing checks are live.' },
    narrow: { n: 'Add an item checklist at the pilot kitchens', s: 'Checklist', t: 'The kitchens that got it wrong tick each item.', done: 'Pilot kitchens check every bag.', for: 'the pilot kitchens' },
    owed: 'missing-item numbers',
    promo: { n: 'Run a first-order discount', s: 'Discount', t: 'A first order costs half.' },
    trial: 'first-time customers', rival: 'is giving half off first orders',
    account: { n: (x) => `Bring ${x} onto the app`, s: 'Kitchens', ask: 'all its kitchens on the app', t: 'Their kitchens go live on Friday of week two.', unit: 'kitchens', live: (n) => `${n} of their kitchens went live.` },
    lend: 'account managers', less: 'new restaurants',
  },
  ev: {
    who: 'owners', cases: 'service complaints', call: 'Call five owners who came back for service',
    symptom: 'Scooters leave the plant on schedule. It is the service visits: owners come back twice for the same charging fault.',
    found: 'It stops charging at eighty per cent in the afternoon. The service centre found nothing. Is it the heat?',
    team: 'Vehicle engineering',
    fix: { n: 'Re-engineer the charging controller', s: 'Charger', t: 'A fix for every scooter on the road.', done: 'The new controller is out.' },
    narrow: { n: 'Push a heat setting to the pilot city’s scooters', s: 'Heat setting', t: 'Scooters in the hottest city charge slower and finish.', done: 'Pilot-city scooters charge through the afternoon.', for: 'the pilot city' },
    owed: 'charging fix',
    promo: { n: 'Run an exchange offer', s: 'Exchange', t: 'An old petrol scooter takes money off a new one.' },
    trial: 'test rides booked', rival: 'has launched an exchange bonus',
    account: { n: (x) => `Build the fleet order for ${x}`, s: 'Fleet', ask: 'its fleet order', t: 'Their scooters are delivered on Friday of week two.', unit: 'fleet scooters', live: (n) => `${n} fleet scooters were delivered.` },
    lend: 'fleet sales staff', less: 'new fleet deals',
  },
  skincare: {
    who: 'customers', cases: 'returns', call: 'Call five customers who sent a bottle back',
    symptom: 'Orders ship on time. It is the returns: people say the serum arrived a different colour.',
    found: 'Mine came darker than the last bottle and smelt different. It sat in a courier van in May. Do you ship it cold?',
    team: 'Formulation lab',
    fix: { n: 'Reformulate for heat', s: 'Formula', t: 'A serum that survives an Indian summer, in every order.', done: 'The heat-stable formula is out.' },
    narrow: { n: 'Ship insulated to the hottest pilot cities', s: 'Cold pack', t: 'Parcels to the cities that complained travel insulated.', done: 'Pilot cities get insulated parcels.', for: 'the pilot cities' },
    owed: 'stability results',
    promo: { n: 'Run a free-sample offer', s: 'Samples', t: 'A free mini with a first order.' },
    trial: 'first-time buyers', rival: 'is giving a free mini with every order',
    account: { n: (x) => `Make the exclusive range for ${x}`, s: 'Range', ask: 'a range of its own', t: 'Their counters stock it from Friday of week two.', unit: 'counters', live: (n) => `${n} of their counters stock you.` },
    lend: 'retail sales staff', less: 'new retailers',
  },
  chips: {
    who: 'shopkeepers', cases: 'complaints', call: 'Call five shopkeepers who complained',
    symptom: 'Packs reach the shops. It is what is inside: shopkeepers say they go soft weeks before the date.',
    found: 'Your packs hang in the sun by my door. By the second week they are soft. Is there a tougher pack?',
    team: 'Product team',
    fix: { n: 'Change the pack film', s: 'Pack film', t: 'A pack that holds its crunch in the heat, for every outlet.', done: 'The new pack is in production.' },
    narrow: { n: 'Give the pilot shops a shaded rack', s: 'Racks', t: 'Out of the sun, at the shops that complained.', done: 'Pilot shops keep packs out of the sun.', for: 'the pilot shops' },
    owed: 'shelf-life results',
    promo: { n: 'Run a ₹5 trial pack', s: '₹5 pack', t: 'A small pack at a price nobody thinks about.' },
    trial: 'first-time buyers', rival: 'has launched a ₹5 pack',
    account: { n: (x) => `Make the own-label order for ${x}`, s: 'Own label', ask: 'an own-label pack', t: 'Their stores stock it from Friday of week two.', unit: 'stores', live: (n) => `${n} of their stores stock it.` },
    lend: 'distribution sales staff', less: 'new outlets',
  },
  coffee: {
    who: 'regulars', cases: 'complaints', call: 'Call five regulars who complained',
    symptom: 'Bags ship the day they are ordered. It is the taste: regulars say the last bag was flat.',
    found: 'The roast date on my bag was five weeks old. I buy it for the fresh roast. Can you roast when I order?',
    team: 'Roastery',
    fix: { n: 'Roast to order', s: 'Roast', t: 'Every bag roasted the week it ships.', done: 'Every bag is roasted to order.' },
    narrow: { n: 'Roast weekly for the pilot subscribers', s: 'Weekly roast', t: 'The subscribers who complained get this week’s roast.', done: 'Pilot subscribers get this week’s roast.', for: 'the pilot subscribers' },
    owed: 'freshness numbers',
    promo: { n: 'Run a first-bag discount', s: 'Discount', t: 'A first bag at half price.' },
    trial: 'first-time buyers', rival: 'is selling the first bag at half price',
    account: { n: (x) => `Roast the house blend for ${x}`, s: 'House blend', ask: 'a house blend of its own', t: 'Their outlets pour it from Friday of week two.', unit: 'outlets', live: (n) => `${n} of their outlets pour your coffee.` },
    lend: 'wholesale staff', less: 'new cafés signed',
  },
  shoes: {
    who: 'customers', cases: 'returns', call: 'Call five customers who sent a pair back',
    symptom: 'Orders arrive on time. It is the returns: too many pairs come back for size.',
    found: 'I am an eight in every brand. Your eight pinched. The chart says nothing about wide feet. Can it ask me?',
    team: 'Product team',
    fix: { n: 'Rebuild the size guide', s: 'Sizing', t: 'A fit guide for every style.', done: 'The new fit guide is live.' },
    narrow: { n: 'Add a width question for the pilot styles', s: 'Width', t: 'The styles that came back most ask about width.', done: 'Pilot styles ask about width.', for: 'the pilot styles' },
    owed: 'returns numbers',
    promo: { n: 'Run free returns on first orders', s: 'Free returns', t: 'A first pair can come back at no cost.' },
    trial: 'first-time buyers', rival: 'is offering free returns',
    account: { n: (x) => `Make the exclusive colourway for ${x}`, s: 'Colourway', ask: 'a colourway of its own', t: 'Their stores carry it from Friday of week two.', unit: 'stores', live: (n) => `${n} of their stores carry it.` },
    lend: 'retail sales staff', less: 'new stores',
  },
  razor: {
    who: 'subscribers', cases: 'complaints', call: 'Call five subscribers who complained',
    symptom: 'Kits arrive on time. It is the refills: subscribers say blades come before they have finished the last pack.',
    found: 'I shave twice a week. You send blades as if I shave daily. I have a drawer full. Can I set how often?',
    team: 'Product team',
    fix: { n: 'Rebuild refill schedules', s: 'Refills', t: 'Every subscriber sets their own pace.', done: 'Refill schedules are live.' },
    narrow: { n: 'Let pilot subscribers skip a month', s: 'Skip', t: 'The subscribers who complained can pause a refill.', done: 'Pilot subscribers can skip a month.', for: 'the pilot subscribers' },
    owed: 'subscription numbers',
    promo: { n: 'Run a ₹99 starter kit', s: '₹99 kit', t: 'A first kit at a price that asks for nothing.' },
    trial: 'first-time buyers', rival: 'has cut its starter kit to ₹99',
    account: { n: (x) => `Pack the gift box for ${x}`, s: 'Gift box', ask: 'a gift box of its own', t: 'Their stores stock it from Friday of week two.', unit: 'stores', live: (n) => `${n} of their stores stock it.` },
    lend: 'distributor sales staff', less: 'new distributors',
  },
  logistics: {
    who: 'sellers', cases: 'complaints', call: 'Call five sellers with open complaints',
    symptom: 'Parcels move on time. It is the returns: sellers say goods come back weeks later with no word why.',
    found: 'Forty parcels came back marked “refused”. Half were never offered at the door. Can I see each attempt?',
    team: 'Engineering team',
    fix: { n: 'Rebuild return tracking', s: 'Returns', t: 'Every return shows each delivery attempt.', done: 'Return tracking is live.' },
    narrow: { n: 'Show delivery attempts to the pilot sellers', s: 'Attempts', t: 'The sellers who complained see every knock on the door.', done: 'Pilot sellers see every attempt.', for: 'the pilot sellers' },
    owed: 'returns report',
    promo: { n: 'Run a free-pickup month', s: 'Free pickup', t: 'New sellers pay nothing for pickup.' },
    trial: 'trial sellers', rival: 'is waiving pickup fees for new sellers',
    account: { n: (x) => `Integrate ${x}`, s: 'Integration', ask: 'its warehouses integrated', t: 'Their warehouses ship with you from Friday of week two.', unit: 'warehouses', live: (n) => `${n} of their warehouses ship with you.` },
    lend: 'seller account managers', less: 'ordinary onboarding',
  },
  agri: {
    who: 'farmers', cases: 'disputes', call: 'Call five farmers with an open dispute',
    symptom: 'Crates reach buyers on time. It is the grading: buyers reject crates the farmers were paid full price for.',
    found: 'Your man graded my tomatoes “A” at six in the morning. By the mandi they were “B”. Grade them at the centre, with me watching.',
    team: 'Agronomy team',
    fix: { n: 'Rebuild grading', s: 'Grading', t: 'One grade, agreed at the collection centre, for every crate.', done: 'One grading standard is in use.' },
    narrow: { n: 'Grade with the farmer present at the pilot centres', s: 'Joint grading', t: 'At the centres that had disputes, farmer and grader agree on the spot.', done: 'Pilot centres grade with the farmer present.', for: 'the pilot centres' },
    owed: 'rejection numbers',
    promo: { n: 'Run a first-order discount for buyers', s: 'Discount', t: 'A buyer’s first order costs less.' },
    trial: 'first-time buyers', rival: 'is discounting first orders',
    account: { n: (x) => `Supply the contract for ${x}`, s: 'Contract', ask: 'a supply contract', t: 'Their outlets take your crates from Friday of week two.', unit: 'outlets', live: (n) => `${n} of their outlets take your crates.` },
    lend: 'buyer sales staff', less: 'new buyers',
  },
  prop: {
    who: 'tenants', cases: 'complaints', call: 'Call five tenants who complained',
    symptom: 'Listings go up on time. It is the visits: tenants turn up and the flat is already let.',
    found: 'I took a half-day off and crossed the city. The owner said it went last week. Can the listing say when someone last checked?',
    team: 'Engineering team',
    fix: { n: 'Rebuild listing checks', s: 'Listings', t: 'Every listing confirmed before a visit is booked.', done: 'Listings are confirmed before visits.' },
    narrow: { n: 'Confirm by phone before visits in the pilot localities', s: 'Confirm', t: 'In the localities that complained, someone calls the owner first.', done: 'Pilot localities confirm before every visit.', for: 'the pilot localities' },
    owed: 'wasted-visit numbers',
    promo: { n: 'Run a zero-brokerage month', s: 'No brokerage', t: 'First-time tenants pay no brokerage.' },
    trial: 'first-time tenants', rival: 'has gone zero-brokerage for a month',
    account: { n: (x) => `List the new project of ${x}`, s: 'Project', ask: 'its new project listed', t: 'Their flats are listed from Friday of week two.', unit: 'flats', live: (n) => `${n} of their flats are listed.` },
    lend: 'agents', less: 'new listings',
  },
  solar: {
    who: 'owners', cases: 'complaints', call: 'Call five owners who complained',
    symptom: 'Systems go up on schedule. It is the bills: owners say the savings are half what the quote promised.',
    found: 'Your quote assumed sun all day. My neighbour’s water tank shades the panels after two. Did anyone look at the roof?',
    team: 'Design team',
    fix: { n: 'Rebuild the site survey', s: 'Survey', t: 'Shade measured on every roof before the quote.', done: 'Every quote starts from a shade survey.' },
    narrow: { n: 'Survey the pilot neighbourhood again', s: 'Re-survey', t: 'The roofs that complained are measured and re-quoted.', done: 'The pilot neighbourhood has honest quotes.', for: 'the pilot neighbourhood' },
    owed: 'savings numbers',
    promo: { n: 'Run a zero-deposit offer', s: 'No deposit', t: 'A system goes up with nothing paid first.' },
    trial: 'site visits booked', rival: 'is installing with no deposit',
    account: { n: (x) => `Design the rooftops of ${x}`, s: 'Rooftops', ask: 'its rooftops designed', t: 'Their rooftops switch on by Friday of week two.', unit: 'rooftops', live: (n) => `${n} of their rooftops are generating.` },
    lend: 'sales consultants', less: 'new quotes',
  },
  deeptech: {
    who: 'operators', cases: 'field reports', call: 'Call five operators who grounded a drone',
    symptom: 'Drones pass acceptance. It is the field: units come back grounded after a week of real use.',
    found: 'Dust. Your motors are sealed for a lab. We fly from dry riverbeds. By the fifth day they grind.',
    team: 'Engineering team',
    fix: { n: 'Re-engineer the motor seals', s: 'Seals', t: 'A drone that flies from dust, in every unit.', done: 'The sealed motor is in production.' },
    narrow: { n: 'Fit dust kits to the pilot unit’s drones', s: 'Dust kits', t: 'The unit that grounded most gets covers and filters.', done: 'The pilot unit flies through dust.', for: 'the pilot unit' },
    owed: 'field reliability numbers', short: 'reliability numbers',
    promo: { n: 'Run a free field trial', s: 'Field trial', t: 'A new buyer flies a unit for a month at no cost.' },
    trial: 'trial deployments', rival: 'is offering a free field trial',
    account: { n: (x) => `Build the order for ${x}`, s: 'Order', ask: 'its order built to its own specification', t: 'Their drones are delivered on Friday of week two.', unit: 'drones', live: (n) => `${n} of their drones were delivered.` },
    lend: 'government sales staff', less: 'new tenders answered',
  },
};

/* ---------- what goes wrong next ---------- */
/** One problem with one cause: what is said about it, the full fix and the narrow one, and what an investor is shown. */
export type Cause = Pick<Trade, 'symptom' | 'found' | 'fix' | 'narrow' | 'owed' | 'short'>;
/**
 * A company that has fixed its first problem meets another one later (systems/fortnight.ts says how much later).
 * These are the later ones, in order, for each sector. The first is in TRADES above. Each opens by saying the last
 * one is behind them, so the founder hears that the fix held.
 */
export const LATER: Record<string, Cause[]> = {
  upi: [{
    symptom: 'Settlements reconcile now. It is refunds: a shopper is refunded and the merchant finds out from an angry call.',
    found: 'I refunded a customer at the counter. Your app took the money three days later with no message. Can it tell me?',
    fix: { n: 'Rebuild refund notices', s: 'Refunds', t: 'Every refund tells the merchant the moment it moves.', done: 'Refund notices are live.' },
    narrow: { n: 'Send a refund SMS to the pilot stores', s: 'Refund SMS', t: 'The shops that complained get a message with each refund.', done: 'Pilot stores get a refund SMS.', for: 'the pilot stores' },
    owed: 'refund report',
  }],
  qcom: [{
    symptom: 'Swaps are sorted. It is the evening slot: orders after eight arrive with the cold things warm.',
    found: 'My ice cream came as soup at nine. The rider had three other drops first. Can cold orders go straight?',
    fix: { n: 'Rebuild evening routing', s: 'Routing', t: 'Cold orders ride alone after eight, everywhere.', done: 'Cold orders go straight to the door.' },
    narrow: { n: 'Send cold orders direct from the pilot stores', s: 'Direct cold', t: 'The stores that melted things stop batching cold orders.', done: 'Pilot stores send cold orders direct.', for: 'the pilot stores' },
    owed: 'cold-chain numbers',
  }],
  insure: [{
    symptom: 'Claims move now. It is renewals: people find out their cover lapsed when they try to claim.',
    found: 'My card expired in March. Nobody said the payment failed. I learnt I had no cover at the hospital desk.',
    fix: { n: 'Rebuild renewal reminders', s: 'Renewals', t: 'A failed payment is chased before cover lapses, for everyone.', done: 'Failed renewals are chased before cover lapses.' },
    narrow: { n: 'Call lapsing policyholders in the pilot city', s: 'Lapse calls', t: 'Someone phones before the cover ends, where it went wrong most.', done: 'The pilot city gets a call before cover lapses.', for: 'the pilot city' },
    owed: 'lapse numbers',
  }],
  saas: [{
    symptom: 'The export is right now. It is permissions: a manager leaves and their team is locked out of its own work.',
    found: 'Our team lead resigned on Friday. On Monday nobody could open the boards she owned. Can ownership pass on?',
    fix: { n: 'Rebuild ownership transfer', s: 'Ownership', t: 'Work passes to the team when its owner leaves, in every workspace.', done: 'Ownership passes on when someone leaves.' },
    narrow: { n: 'Add an admin override for the pilot accounts', s: 'Override', t: 'Admins at the accounts that got locked out can reassign work.', done: 'Pilot admins can reassign work.', for: 'the pilot accounts' },
    owed: 'access fix',
  }],
  aiglobal: [{
    symptom: 'It sounds like them now. It is what it promises: replies offer refunds the store does not give.',
    found: 'It told a customer we would refund shipping. We never do. I honoured it. Can I give it our policy?',
    fix: { n: 'Rebuild policy grounding', s: 'Policy', t: 'Every reply checks the store’s own rules first.', done: 'Replies follow each store’s policy.' },
    narrow: { n: 'Let the pilot stores write a “never promise” list', s: 'Never list', t: 'The stores that paid for a wrong promise set hard limits.', done: 'Pilot stores have a “never promise” list.', for: 'the pilot stores' },
    owed: 'policy accuracy numbers', short: 'accuracy numbers',
  }],
  health: [{
    symptom: 'Follow-ups are booked now. It is the reports: lab results arrive and nobody explains them.',
    found: 'The report said “borderline high” in red. I could not sleep for two nights. The doctor took four days to call.',
    fix: { n: 'Rebuild lab result review', s: 'Lab results', t: 'A doctor’s note goes out with every report.', done: 'Every lab report goes out with a doctor’s note.' },
    narrow: { n: 'Have a nurse call flagged results at the pilot clinics', s: 'Nurse calls', t: 'Anything marked red gets a call the same day, where people complained.', done: 'Pilot clinics call on every flagged result.', for: 'the pilot clinics' },
    owed: 'result turnaround numbers', short: 'turnaround numbers',
  }],
  edtech: [{
    symptom: 'Marks come on time now. It is the recordings: a child misses a class and cannot find it afterwards.',
    found: 'He had fever on Tuesday. The recording appeared on Saturday, two classes later. Can it be up the same night?',
    fix: { n: 'Rebuild class recordings', s: 'Recordings', t: 'Every class is up the night it is taught.', done: 'Recordings are up the same night.' },
    narrow: { n: 'Upload recordings by hand for the pilot batches', s: 'Hand upload', t: 'The batches that complained get the recording that evening.', done: 'Pilot batches get recordings the same evening.', for: 'the pilot batches' },
    owed: 'recording numbers',
  }],
  gaming: [{
    symptom: 'Coins arrive in time now. It is matchmaking: new players are thrown in with people who have played for a year.',
    found: 'My first three games I lost in a minute each. Everyone had gold frames. Is there a beginners’ table?',
    fix: { n: 'Rebuild matchmaking', s: 'Matching', t: 'Players meet players of their own level, in every room.', done: 'Players are matched by level.' },
    narrow: { n: 'Open beginners’ tables in the pilot rooms', s: 'Beginners', t: 'New players in the rooms that lost most get their own tables.', done: 'Pilot rooms have beginners’ tables.', for: 'the pilot rooms' },
    owed: 'new-player numbers',
  }],
  food: [{
    symptom: 'Bags are complete now. It is the time on the screen: the app says twenty minutes and it takes fifty.',
    found: 'It said 20 minutes when I ordered. It said 20 minutes half an hour later. I would have waited for the truth.',
    fix: { n: 'Rebuild delivery estimates', s: 'Estimates', t: 'The time shown is the time the kitchen is really taking.', done: 'Delivery times are honest.' },
    narrow: { n: 'Let the pilot kitchens set their own prep time', s: 'Prep time', t: 'The kitchens that ran late tell the app how busy they are.', done: 'Pilot kitchens set their own prep time.', for: 'the pilot kitchens' },
    owed: 'late-order numbers',
  }],
  ev: [{
    symptom: 'Charging is fixed. It is spares: a scooter waits three weeks at the service centre for a brake lever.',
    found: 'I ride it to work. It has been in your workshop nineteen days for a part worth two hundred rupees.',
    fix: { n: 'Rebuild spares supply', s: 'Spares', t: 'Fast-moving parts are stocked at every service centre.', done: 'Every service centre stocks fast-moving parts.' },
    narrow: { n: 'Run parts weekly to the pilot city’s centres', s: 'Parts run', t: 'A weekly van from the plant to the city that waited longest.', done: 'The pilot city gets a weekly parts run.', for: 'the pilot city' },
    owed: 'repair-time numbers',
  }],
  skincare: [{
    symptom: 'The serum travels well now. It is reactions: people with sensitive skin say nobody warned them.',
    found: 'It burned. The fragrance is in tiny print at the bottom of the box. My profile says I have eczema.',
    fix: { n: 'Rebuild skin matching', s: 'Matching', t: 'Every order is checked against what the customer told you.', done: 'Orders are checked against each skin profile.' },
    narrow: { n: 'Add a patch-test sachet to pilot orders', s: 'Patch test', t: 'First orders in the cities that complained come with a test sachet.', done: 'Pilot orders come with a patch test.', for: 'the pilot cities' },
    owed: 'reaction numbers',
  }],
  chips: [{
    symptom: 'Packs stay crisp now. It is supply: shops run out on Friday and the van comes on Tuesday.',
    found: 'You sell out here by Friday evening. Your man comes on Tuesday. For three days I sell the other brand.',
    fix: { n: 'Rebuild delivery rounds', s: 'Rounds', t: 'Rounds follow what each outlet sells, not the calendar.', done: 'Delivery rounds follow what each outlet sells.' },
    narrow: { n: 'Add a Friday run for the pilot shops', s: 'Friday run', t: 'The shops that ran out get a second drop before the weekend.', done: 'Pilot shops get a Friday run.', for: 'the pilot shops' },
    owed: 'stock-out numbers',
  }],
  coffee: [{
    symptom: 'The roast is fresh now. It is the grind: people with a moka pot get a bag ground for espresso.',
    found: 'I tick “moka pot” every order. It comes powder-fine and chokes the pot. Does anyone read that box?',
    fix: { n: 'Rebuild grind orders', s: 'Grind', t: 'Every bag is ground for the way that customer brews.', done: 'Every bag is ground to order.' },
    narrow: { n: 'Hand-check the grind for pilot subscribers', s: 'Grind check', t: 'Someone checks each bag for the subscribers who complained.', done: 'Pilot subscribers get a checked grind.', for: 'the pilot subscribers' },
    owed: 'grind complaint numbers', short: 'grind numbers',
  }],
  shoes: [{
    symptom: 'Sizes fit now. It is the soles: pairs come back after two months with the sole peeling at the toe.',
    found: 'I wore them to the office, not up a mountain. Ten weeks, one monsoon, and the front has opened like a mouth.',
    fix: { n: 'Change the sole bonding', s: 'Bonding', t: 'A glue that holds through a monsoon, on every style.', done: 'The new bonding is in production.' },
    narrow: { n: 'Replace the pilot styles and stitch the toe', s: 'Stitch toe', t: 'The styles that peeled are swapped free and stitched at the toe.', done: 'Pilot styles are stitched at the toe.', for: 'the pilot styles' },
    owed: 'durability results',
  }],
  razor: [{
    symptom: 'Refills come at the right pace. It is the handle: the head works loose after a month.',
    found: 'By the fourth week the head wobbles. I cut myself twice. I glued it. A razor should not need glue.',
    fix: { n: 'Redesign the handle lock', s: 'Handle', t: 'A lock that stays tight, on every handle.', done: 'The new handle lock is in production.' },
    narrow: { n: 'Send reinforced handles to pilot subscribers', s: 'New handles', t: 'The subscribers who complained get the reinforced handle.', done: 'Pilot subscribers have the reinforced handle.', for: 'the pilot subscribers' },
    owed: 'handle failure numbers', short: 'failure numbers',
  }],
  logistics: [{
    symptom: 'Returns are tracked now. It is cash on delivery: sellers wait two weeks for money the rider collected.',
    found: 'Your rider took forty thousand in cash on the 3rd. It reached my account on the 19th. I buy stock with that.',
    fix: { n: 'Rebuild cash remittance', s: 'Remittance', t: 'Collected cash reaches every seller in two days.', done: 'Cash reaches sellers in two days.' },
    narrow: { n: 'Remit daily to the pilot sellers', s: 'Daily pay', t: 'The sellers who complained are paid the next morning.', done: 'Pilot sellers are paid daily.', for: 'the pilot sellers' },
    owed: 'remittance numbers',
  }],
  agri: [{
    symptom: 'Grades are agreed now. It is payment: farmers wait three weeks for money buyers have already paid.',
    found: 'The buyer paid you on the 5th. I was paid on the 27th. I borrowed at three per cent a month to plant.',
    fix: { n: 'Rebuild farmer payments', s: 'Payments', t: 'Every farmer is paid within three days of the buyer paying.', done: 'Farmers are paid within three days.' },
    narrow: { n: 'Pay on collection at the pilot centres', s: 'Pay on spot', t: 'At the centres that complained, payment goes out when the crate does.', done: 'Pilot centres pay on collection.', for: 'the pilot centres' },
    owed: 'payment-time numbers',
  }],
  prop: [{
    symptom: 'Listings are checked now. It is deposits: tenants move out and wait months for their money.',
    found: 'I left the flat in January, clean. It is April. The owner does not pick up and you say it is between us.',
    fix: { n: 'Rebuild deposit handling', s: 'Deposits', t: 'Deposits are held and returned through you, on every lease.', done: 'Deposits are held and returned through you.' },
    narrow: { n: 'Chase deposits by hand in the pilot localities', s: 'Chase', t: 'Someone calls the owner for the tenants who complained.', done: 'Pilot localities have deposits chased.', for: 'the pilot localities' },
    owed: 'deposit return numbers', short: 'deposit numbers',
  }],
  solar: [{
    symptom: 'Quotes are honest now. It is afterwards: a panel fails and nobody notices until the bill comes.',
    found: 'One inverter was dead for six weeks. I found out from the electricity bill. Your app showed a green tick.',
    fix: { n: 'Rebuild system monitoring', s: 'Monitoring', t: 'A fault raises an alert the day it happens, on every roof.', done: 'Faults raise an alert the same day.' },
    narrow: { n: 'Check the pilot neighbourhood’s systems weekly', s: 'Weekly check', t: 'Someone reads the output of the roofs that complained.', done: 'The pilot neighbourhood is checked weekly.', for: 'the pilot neighbourhood' },
    owed: 'downtime numbers',
  }],
  deeptech: [{
    symptom: 'Motors survive the dust. It is the batteries: flight time halves in the cold at altitude.',
    found: 'At four thousand metres we get eleven minutes, not twenty-five. The pack is cold before it leaves the case.',
    fix: { n: 'Re-engineer the battery pack', s: 'Battery', t: 'A pack that holds its charge in the cold, in every unit.', done: 'The cold-weather pack is in production.' },
    narrow: { n: 'Issue heated cases to the pilot unit', s: 'Heated cases', t: 'The unit that lost most flight time keeps packs warm until launch.', done: 'The pilot unit has heated cases.', for: 'the pilot unit' },
    owed: 'cold-weather flight numbers', short: 'flight numbers',
  }],
};
/** How many problems this business has, one after another. */
export const causesIn = (sector: string) => (TRADES[sector] ? 1 + (LATER[sector]?.length || 0) : 0);
/** A business's words with its `i`th problem in place (0 is the first). */
export function tradeAt(sector: string, i = 0): Trade | undefined {
  const t = TRADES[sector];
  if (!t) return undefined;
  const later = i > 0 ? LATER[sector]?.[i - 1] : undefined;
  return later ? { ...t, ...later, short: later.short } : t;
}
