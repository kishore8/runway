/* Business kits: the buildings and the team a real company of this type has, in this country.

   The game's mechanics stay the same for every company (a building key like `farm` always adds capacity,
   a role key like `eng` always raises revenue per customer), so balance and old saves keep working. A kit
   says, for one business type:
     b     what each building is called here and what it really is (`w`), on top of the business-type skin
     r     what each role is called here (and `w`, what the person really does)
     no    buildings this kind of company simply does not have (they cannot be built)
     noR   roles it does not hire (they cannot be hired)
     desk  which work building gives a desk to which role (defaults to the usual pairs)
     must  buildings the business cannot run without. The brain checks them and says so; `city` means
           every city you operate in needs one (a dark store, a clinic), not just the HQ city
     first who founders of this kind of company hire first
     c     the same fields again for one country, where the real thing differs there

   Sources, checked December 2026: company filings, interviews and trade press on Blinkit, Zepto, Swiggy
   Instamart, Talabat Mart, Noon Minutes, Gopuff and Getir (quick commerce); Bombay Shaving Company,
   Harry's and Dollar Shave Club (razors); MNRE PM Surya Ghar rules (rooftop solar, India); BIS footwear
   quality control orders (India); SFA novel food rules (Singapore); CBUAE Finance Companies Regulation
   (BNPL, UAE); CBN IMTO guidelines (remittances, Nigeria); Lagos State restrictions on commercial
   motorcycles (Nigeria). Rules change: the game simplifies them. */

export type BK = 'lab' | 'sales' | 'mkt' | 'farm' | 'cafe' | 'shield' | 'ai' | 'wh' | 'hub' | 'acad' | 'gym' | 'studio';
export type RK = 'eng' | 'rep' | 'mkt' | 'sup' | 'law' | 'cfo' | 'pm' | 'des' | 'ops' | 'hr' | 'fin' | 'sec';
export type KLabel = { n: string; w?: string; g?: string };
export type Must = { t: BK; city?: boolean; why: string };
export type KitPart = {
  b?: Partial<Record<BK, KLabel>>; r?: Partial<Record<RK, KLabel>>; no?: BK[]; noR?: RK[];
  desk?: Partial<Record<BK, RK>>; must?: Must[]; first?: RK[];
};
export type Kit = KitPart & { c?: Record<string, KitPart> };

/* the usual pairs: which work building seats which role */
export const DESK: Partial<Record<BK, RK>> = { lab: 'eng', ai: 'eng', sales: 'rep', mkt: 'mkt', hub: 'sup', shield: 'law' };

const L = (n: string, w?: string, g?: string): KLabel => ({ n, w, g });
const SOFT_NO: BK[] = ['wh', 'gym'];            // software companies run no warehouse and need no wellness hub of their own
const B2B_NO: BK[] = ['wh', 'gym', 'studio'];   // business software sells through people, not a brand studio

export const KITS: Record<string, Kit> = {
  /* ---------- quick commerce: groceries in 10 to 30 minutes from dark stores ---------- */
  qcom: {
    b: {
      farm: L('Dark Store', 'A small closed warehouse inside a neighbourhood, stocked with a few thousand fast-moving items and laid out for pickers, not shoppers.', 'STORE'),
      wh: L('Mother Warehouse', 'The city warehouse that refills every dark store overnight.', 'WH'),
      hub: L('Rider Hub', 'Where delivery partners wait, charge or swap batteries and get help.', 'RIDE'),
      lab: L('Picker and Rider Apps', 'The apps that tell pickers which shelf to go to and riders which door to knock on.', '</>'),
      ai: L('Demand and Routing AI', 'Predicts what each neighbourhood buys at 8 pm and plans every rider route.', 'AI'),
      sales: L('Brand Partnerships', 'Brands pay for shelf space, launches and ads inside your app.'),
      mkt: L('Growth Team', 'Coupons, referral codes and free delivery that bring new households in.', 'AD'),
      shield: L('Licences and Compliance', 'Food licences for every store, trade licences and checks on what you sell.', '§'),
      acad: L('Store Training Centre', 'Trains pickers and store managers to pack an order in under two minutes.', 'EDU'),
    },
    r: {
      ops: L('Dark store manager', 'Runs one or more stores: stock, pickers, speed.'), eng: L('Supply chain engineer', 'Builds the systems that keep every store stocked.'),
      sup: L('Rider and customer support', 'Fixes missing items and late orders.'), rep: L('Brand partnerships manager', 'Sells ads and shelf space to brands.'),
      pm: L('Category manager', 'Decides what each store stocks.'), mkt: L('Growth marketer'), sec: L('Fraud and safety analyst', 'Stops coupon abuse and keeps riders safe.'),
      des: L('App designer'), law: L('Licensing and compliance manager'),
    },
    no: ['studio'], first: ['ops', 'eng', 'pm', 'sup'],
    must: [{ t: 'farm', city: true, why: 'Customers can only order where a dark store is a few minutes away.' }],
    c: {
      in: { b: { shield: L('FSSAI and Licences', 'An FSSAI food licence for every dark store, plus shop and trade licences.', 'FSSAI'), hub: L('Rider Hub and Battery Swap', 'Riders wait, swap EV batteries and rest between orders.', 'RIDE') },
        r: { law: L('FSSAI and licensing manager') } },
      ae: { b: { shield: L('Municipality Licences', 'Trade licence and food permits from the municipality for every store.', '§'), hub: L('Rider Rest Stop', 'Shade, water and AC for riders, who must stop work in the midday summer heat.', 'RIDE'),
        farm: L('Dark Store', 'A small closed warehouse in a busy district. Some companies turn petrol stations into mini hubs.', 'STORE') } },
      uk: { b: { shield: L('Planning and Licensing', 'Councils can refuse dark stores in residential streets. Planning permission and food hygiene registration.', '§') },
        must: [{ t: 'farm', city: true, why: 'Customers can only order where a dark store is close by, and each one needs the council\'s permission.' }] },
      us: { b: { farm: L('Micro-fulfillment Center', 'A neighbourhood warehouse that delivers in under 30 minutes.', 'MFC'), shield: L('Permits and Licensing', 'City permits, alcohol and tobacco licences, health department checks.', '§') } },
    },
  },
  /* ---------- logistics: same-day and intercity parcels for sellers ---------- */
  logistics: {
    b: {
      farm: L('Sorting Hub', 'Parcels from sellers are scanned, sorted and loaded here.', 'HUB'), wh: L('Fulfilment Warehouse', 'Stores sellers\' stock and packs their orders.', 'WH'),
      hub: L('Seller Support', 'Fixes lost parcels, failed deliveries and cash-on-delivery payouts.', 'HELP'), lab: L('Tracking Platform', 'Labels, tracking and the driver app.', '</>'),
      ai: L('Route Planning AI', 'Packs more drops into every van route.', 'AI'), sales: L('Seller Sales', 'Signs up online sellers and brands.'),
      mkt: L('Seller Marketing', 'Brings in new sellers through marketplaces and social media.', 'AD'), shield: L('Transport Compliance', 'Vehicle permits, insurance, dangerous-goods rules.', '§'),
      acad: L('Driver Training Centre', 'Safe driving and doorstep service.', 'EDU'),
    },
    r: { ops: L('Hub operations manager'), eng: L('Logistics engineer'), sup: L('Seller support agent'), rep: L('Seller account manager'), pm: L('Network planner'), sec: L('Loss prevention officer'), law: L('Transport compliance lead') },
    no: ['studio', 'gym'], first: ['ops', 'rep', 'eng', 'sup'],
    must: [{ t: 'farm', city: true, why: 'Every city you deliver in needs a sorting hub.' }],
    c: { ae: { b: { farm: L('Last-mile Depot', 'Vans and bikes load here for drops across the city.', 'DEPOT') } }, ng: { b: { shield: L('Permits and Levies', 'State transport permits and the local levies on delivery vehicles.', '§') } } },
  },
  logistics2: { // ride-hailing, Singapore
    b: {
      farm: L('Driver Network', 'Private-hire drivers in your app: more drivers, more rides you can take.', 'CARS'), hub: L('Driver Centre', 'Onboarding, vehicle checks and help for drivers.', 'HELP'),
      lab: L('Rider and Driver Apps', 'Booking, matching and payments.', '</>'), ai: L('Pricing and Matching AI', 'Matches the nearest driver and prices each trip.', 'AI'),
      sales: L('Corporate Accounts', 'Companies book rides for staff and pay monthly.'), mkt: L('Rider Promotions', 'Promo codes and campaigns that win riders.', 'AD'),
      shield: L('LTA Licensing', 'Ride-hail operator licence and vocational licences for drivers.', '§'), acad: L('Driver Training', 'Courses drivers need before they can drive for you.', 'EDU'),
    },
    r: { ops: L('Driver operations lead'), eng: L('Marketplace engineer'), sup: L('Rider support'), rep: L('Corporate accounts manager'), pm: L('Marketplace product manager'), sec: L('Trust and safety analyst'), law: L('Regulatory affairs manager') },
    no: ['wh', 'studio'], first: ['eng', 'ops', 'sup', 'mkt'],
  },
  mobility: { // ride-hailing (UAE), bike delivery (Nigeria)
    b: {
      farm: L('Captain Network', 'Licensed limousine and taxi drivers who drive for you.', 'CARS'), hub: L('Captain Centre', 'Onboarding, car checks and help for drivers.', 'HELP'),
      lab: L('Rider and Captain Apps', 'Booking, matching and payments.', '</>'), ai: L('Pricing and Matching AI', 'Matches the nearest car and prices each trip.', 'AI'),
      sales: L('Corporate Accounts', 'Companies and hotels book rides and pay monthly.'), mkt: L('Rider Promotions', 'Promo codes and campaigns that win riders.', 'AD'),
      shield: L('Transport Authority Permits', 'Operator approval and driver permits from the roads authority.', '§'), acad: L('Captain Training', 'Driving tests and service training.', 'EDU'),
    },
    r: { ops: L('Fleet operations lead'), eng: L('Marketplace engineer'), sup: L('Rider support'), rep: L('Corporate accounts manager'), sec: L('Trust and safety analyst'), law: L('Regulatory affairs manager') },
    no: ['wh', 'studio'], first: ['ops', 'eng', 'sup', 'rep'],
    c: {
      ng: {
        b: {
          farm: L('Bike Fleet', 'Delivery bikes and riders. Commercial motorcycles are banned in much of Lagos, so dispatch bikes need clear branding and registration.', 'BIKE'),
          hub: L('Rider Hub', 'Bike checks, fuel and help for riders.', 'RIDE'), sales: L('Merchant Accounts', 'Shops and restaurants that send deliveries through you.'),
          shield: L('State Permits', 'State transport permits, rider registration and local levies.', '§'), acad: L('Rider Training', 'Road safety and doorstep service.', 'EDU'),
        },
        r: { ops: L('Bike fleet manager'), rep: L('Merchant accounts manager'), sec: L('Rider safety officer') },
        must: [{ t: 'farm', city: true, why: 'Every city you deliver in needs its own bike fleet.' }],
      },
    },
  },
  b2b: { // B2B retail supply for small shops (Nigeria)
    b: {
      farm: L('Distribution Warehouse', 'Holds stock for the shops you supply in each area.', 'WH'), wh: L('Depot', 'Smaller depots closer to markets.', 'DEPOT'),
      hub: L('Retailer Helpline', 'Shopkeepers call about orders, credit and returns.', 'HELP'), lab: L('Ordering App', 'Shopkeepers reorder from their phones.', '</>'),
      ai: L('Credit and Demand AI', 'Decides how much stock credit each shop can take.', 'AI'), sales: L('Field Sales Force', 'Agents visit shops and take orders.'),
      mkt: L('Market Activations', 'Promotions at open markets and on radio.', 'AD'), shield: L('Licences and Levies', 'Trade permits and the levies of each state.', '§'),
    },
    r: { ops: L('Warehouse manager'), eng: L('Platform engineer'), sup: L('Retailer support'), rep: L('Field sales agent'), pm: L('Category buyer'), sec: L('Credit risk analyst') },
    no: ['studio', 'gym'], first: ['rep', 'ops', 'eng', 'sec'],
    must: [{ t: 'farm', city: true, why: 'Shops in a city can only be supplied from a warehouse in that city.' }],
  },
  /* ---------- food delivery and cloud kitchens ---------- */
  food: {
    b: {
      farm: L('Restaurant Network', 'Restaurants listed in your app: more partners, more orders you can take.', 'FOOD'), wh: L('Cloud Kitchen', 'Your own delivery-only kitchen for top dishes.', 'KITCH'),
      hub: L('Rider Hub', 'Where riders wait between orders and get help.', 'RIDE'), lab: L('Ordering App', 'Menus, payments and tracking.', '</>'),
      ai: L('Delivery Time AI', 'Predicts cooking and travel time for every order.', 'AI'), sales: L('Restaurant Sales', 'Signs restaurants and sells them ads.'),
      mkt: L('Growth Team', 'Offers and campaigns that win hungry customers.', 'AD'), shield: L('Food Licences', 'Food safety licences and hygiene checks.', '§'),
    },
    r: { ops: L('City operations manager'), eng: L('Platform engineer'), sup: L('Order support'), rep: L('Restaurant account manager'), pm: L('Product manager'), sec: L('Fraud analyst'), law: L('Food compliance manager') },
    no: ['studio'], first: ['ops', 'rep', 'eng', 'sup'],
    must: [{ t: 'farm', city: true, why: 'People in a city can only order from restaurants you have signed there.' }],
    c: {
      in: { b: { shield: L('FSSAI Desk', 'Checks every partner restaurant has its FSSAI licence.', 'FSSAI') } },
      sg: { b: { farm: L('Cloud Kitchen Units', 'Rented kitchen units that cook only for delivery.', 'KITCH'), wh: L('Central Kitchen', 'Preps sauces and bases for every unit.', 'KITCH'),
        sales: L('Brand Partnerships', 'Restaurant brands that cook from your kitchens.'), shield: L('SFA Licences', 'Food shop licences from the Singapore Food Agency for each kitchen.', 'SFA') },
        r: { ops: L('Kitchen operations manager'), rep: L('Brand partnerships manager'), sec: L('Food safety officer') },
        must: [{ t: 'farm', city: true, why: 'Every area you deliver in needs a cloud kitchen nearby.' }] },
    },
  },
  agri: {
    b: {
      farm: L('Collection Centre', 'Where farmers drop produce to be graded, weighed and paid.', 'AGRI'), wh: L('Cold Chain Warehouse', 'Keeps fruit and vegetables fresh on the way to shops.', 'COLD'),
      hub: L('Farmer Helpline', 'Advice, payments and complaints from farmers.', 'HELP'), lab: L('Agronomy Lab', 'Soil tests and crop advice that raise farmers\' yields.', 'R&D'),
      ai: L('Price and Demand AI', 'Predicts mandi prices and what each shop will order.', 'AI'), sales: L('Retail Supply Sales', 'Signs neighbourhood shops and restaurants as buyers.'),
      mkt: L('Village Outreach', 'Field days and demos that bring farmers in.', 'AD'), shield: L('Trade Licences', 'Market and food licences for buying and selling produce.', '§'),
      acad: L('Farmer Training', 'Teaches better seeds, sprays and harvest timing.', 'EDU'),
    },
    r: { ops: L('Supply chain manager'), eng: L('Agronomist', 'Raises yields and quality, so produce sells for more.'), sup: L('Farmer support'), rep: L('Buyer sales'), pm: L('Category manager'), sec: L('Quality inspector'), law: L('Licensing officer') },
    no: ['studio'], first: ['ops', 'eng', 'rep', 'sup'],
    must: [{ t: 'farm', city: true, why: 'Every region you buy from needs a collection centre farmers can reach.' }],
    c: { ng: { b: { hub: L('Farmer Agents', 'Local agents farmers trust, who explain prices and payments.', 'HELP'), shield: L('Produce Permits', 'State permits to move produce between states.', '§') } } },
  },
  /* ---------- consumer brands ---------- */
  razor: {
    b: {
      farm: L('Contract Manufacturer', 'Most new razor brands buy blades from a specialist maker (Japan, Korea or Germany) and fill gels and foams at a contract plant.', 'MAKE'),
      wh: L('Warehouse', 'Holds kits and refills for online orders and distributors.', 'WH'), lab: L('Product Lab', 'Designs handles, tests blades and new formulas.', 'R&D'),
      sales: L('Modern and General Trade', 'Gets you onto supermarket shelves and into neighbourhood stores through distributors.'), mkt: L('Performance Marketing', 'Online ads and influencer videos for your website and marketplaces.', 'AD'),
      studio: L('Brand Studio', 'Packaging, shoots and the look of the brand.', 'BRAND'), hub: L('Customer Care', 'Refill subscriptions, returns and complaints.', 'CARE'),
      shield: L('Regulatory Desk', 'Cosmetics rules for gels and foams, and labels on every pack.', '§'), ai: L('Insights Lab', 'Which ads, packs and stores sell best.', 'DATA'),
    },
    r: {
      eng: L('Product developer'), rep: L('Trade sales manager', 'Works with distributors and supermarket buyers.'), mkt: L('Performance marketer'), sup: L('Customer care agent'),
      des: L('Brand designer'), pm: L('Category manager'), ops: L('Sourcing and supply manager', 'Buys blades and handles, plans production.'), sec: L('Quality inspector'), law: L('Regulatory affairs manager'),
    },
    no: ['acad', 'gym'], first: ['ops', 'mkt', 'des', 'rep'],
    must: [{ t: 'farm', why: 'You need someone to make the blades before you can sell a single razor.' }],
    c: {
      in: { b: { sales: L('Distributor and Modern Trade', 'Distributors for kirana stores, plus DMart, Reliance and other chains.'), shield: L('Regulatory Desk', 'CDSCO cosmetics licence for gels and foams, Legal Metrology labels with MRP on every pack.', '§') }, r: { rep: L('Distributor sales manager') } },
      us: { b: { sales: L('Retail Partnerships', 'Getting onto Target and Walmart shelves after building online.'), mkt: L('Subscription Growth', 'Online ads that sell refill subscriptions.', 'AD'), shield: L('FDA Compliance', 'Cosmetics registration and labelling for shave gels.', 'FDA') } },
      uk: { b: { sales: L('Retail Partnerships', 'Boots, Tesco and Superdrug shelves.'), shield: L('Cosmetics Compliance', 'UK cosmetics notification and safety assessments.', '§') } },
    },
  },
  skincare: {
    b: {
      farm: L('Contract Lab', 'A licensed cosmetics maker mixes and fills your formulas.', 'MAKE'), wh: L('Warehouse', 'Holds stock for online orders and stores.', 'WH'),
      lab: L('Formulation Lab', 'Develops and tests new products.', 'R&D'), sales: L('Retail and Marketplaces', 'Beauty retailers, pharmacies and marketplaces.'),
      mkt: L('Creator Marketing', 'Influencers, reviews and online ads.', 'AD'), studio: L('Brand Studio', 'Packaging and content.', 'BRAND'),
      hub: L('Skin Advisors', 'Help customers pick the right routine.', 'CARE'), shield: L('Cosmetics Compliance', 'Safety tests, ingredient rules and labels.', '§'),
      ai: L('Skin Insights Lab', 'Learns which products work for which skin.', 'DATA'),
    },
    r: { eng: L('Cosmetic chemist'), rep: L('Retail sales manager'), mkt: L('Creator marketing manager'), sup: L('Skin advisor'), des: L('Brand designer'), pm: L('Category manager'), ops: L('Supply chain manager'), sec: L('Quality and safety officer'), law: L('Regulatory affairs manager') },
    no: ['acad', 'gym'], first: ['eng', 'mkt', 'des', 'ops'],
    must: [{ t: 'farm', why: 'A licensed maker has to produce your formulas before you can sell.' }],
    c: { in: { b: { shield: L('CDSCO Compliance', 'Cosmetics licence and labelling rules.', 'CDSCO') } }, sg: { b: { shield: L('HSA Notification', 'Every cosmetic product is notified to the Health Sciences Authority.', 'HSA') } },
      ng: { b: { shield: L('NAFDAC Registration', 'Every product is registered with NAFDAC before it is sold.', 'NAFDAC') } }, ae: { b: { shield: L('Product Registration', 'Products are registered with the municipality before sale.', '§') } } },
  },
  scent: { // fragrance, UAE
    b: {
      farm: L('Perfume Workshop', 'Blends oils and fills bottles, often in a free-zone unit.', 'MAKE'), wh: L('Warehouse', 'Stock for stores, online orders and exports.', 'WH'),
      lab: L('Perfumer\'s Lab', 'Creates new blends of oud, musk and florals.', 'R&D'), sales: L('Mall Kiosks and Retail', 'Kiosks, department stores and duty free.'),
      mkt: L('Gifting Campaigns', 'Eid, Ramadan and wedding-season campaigns.', 'AD'), studio: L('Bottle and Brand Studio', 'Bottles, boxes and the brand\'s look.', 'BRAND'),
      hub: L('Fragrance Advisors', 'Help shoppers find their scent.', 'CARE'), shield: L('Product Registration', 'Registration and labelling with the municipality.', '§'),
      ai: L('Scent Insights Lab', 'Which notes sell in which country.', 'DATA'),
    },
    r: { eng: L('Perfumer'), rep: L('Retail sales manager'), mkt: L('Brand marketer'), sup: L('Fragrance advisor'), des: L('Bottle and packaging designer'), pm: L('Collection manager'), ops: L('Production manager'), sec: L('Quality inspector'), law: L('Regulatory officer') },
    no: ['acad', 'gym'], first: ['eng', 'rep', 'des', 'mkt'],
    must: [{ t: 'farm', why: 'You need a workshop to blend and bottle before you sell.' }],
  },
  shoes: {
    b: {
      farm: L('Footwear Factory', 'A partner factory that cuts, stitches and moulds your shoes.', 'MAKE'), wh: L('Warehouse', 'Every size of every style, ready to ship.', 'WH'),
      lab: L('Design and Fit Lab', 'Lasts, materials and wear tests.', 'R&D'), sales: L('Retail and Marketplaces', 'Stores, chains and online marketplaces.'),
      mkt: L('Performance Marketing', 'Online ads and creators.', 'AD'), studio: L('Brand Studio', 'Shoots, packaging, the look of the brand.', 'BRAND'),
      hub: L('Returns and Exchanges', 'Size swaps and returns, the biggest cost of selling shoes online.', 'CARE'), shield: L('Standards and Certification', 'Quality certificates and labelling.', '§'),
      ai: L('Size and Demand AI', 'Predicts sizes and stock per store.', 'DATA'),
    },
    r: { eng: L('Footwear developer'), rep: L('Retail sales manager'), mkt: L('Performance marketer'), sup: L('Returns and care agent'), des: L('Footwear designer'), pm: L('Merchandiser'), ops: L('Sourcing manager'), sec: L('Quality inspector'), law: L('Compliance officer') },
    no: ['acad', 'gym'], first: ['des', 'ops', 'mkt', 'rep'],
    must: [{ t: 'farm', why: 'Someone has to make the shoes: a partner factory comes first.' }],
    c: { in: { b: { shield: L('BIS Certification', 'BIS licence and ISI mark, mandatory for most footwear under the quality control orders.', 'BIS'), farm: L('Footwear Factory', 'A partner factory in Agra, Kanpur or Chennai.', 'MAKE') } } },
  },
  fashion: {
    b: {
      farm: L('Production Partners', 'Cut-make-trim factories that sew your collections.', 'MAKE'), wh: L('Warehouse', 'Every size of every style, ready to ship.', 'WH'),
      lab: L('Design Studio', 'Collections, patterns and fabric tests.', 'R&D'), sales: L('Wholesale and Stores', 'Department stores, boutiques and pop-ups.'),
      mkt: L('Creator Marketing', 'Creators, drops and online ads.', 'AD'), studio: L('Brand Studio', 'Lookbooks and campaigns.', 'BRAND'),
      hub: L('Returns Desk', 'Size swaps and returns.', 'CARE'), shield: L('Labelling and IP', 'Care labels, fibre rules and protecting your designs.', '§'), ai: L('Trend and Stock AI', 'What to make more of, what to discount.', 'DATA'),
    },
    r: { eng: L('Technical designer'), rep: L('Wholesale manager'), mkt: L('Brand marketer'), sup: L('Customer care agent'), des: L('Fashion designer'), pm: L('Merchandiser'), ops: L('Production manager'), sec: L('Quality inspector'), law: L('Compliance officer') },
    no: ['acad', 'gym'], first: ['des', 'ops', 'mkt', 'pm'],
    must: [{ t: 'farm', why: 'You need a factory partner to make the first collection.' }],
    c: { ng: { b: { farm: L('Tailoring Workshop', 'Tailors who cut and sew your Ankara prints.', 'MAKE'), sales: L('Boutiques and Markets', 'Lagos boutiques, markets and diaspora stores.') }, r: { ops: L('Workshop manager') } } },
  },
  modest: {
    b: {
      farm: L('Atelier', 'Seamstresses who cut and sew your abayas and modest wear.', 'MAKE'), wh: L('Warehouse', 'Stock for stores and online orders.', 'WH'),
      lab: L('Design Studio', 'Collections, fabrics and fits.', 'R&D'), sales: L('Boutiques and Malls', 'Your own boutique and mall stores.'),
      mkt: L('Ramadan and Eid Campaigns', 'The biggest selling seasons of the year.', 'AD'), studio: L('Brand Studio', 'Lookbooks and campaigns.', 'BRAND'),
      hub: L('Styling Desk', 'Fittings, alterations and returns.', 'CARE'), shield: L('Trade Licence', 'Retail trade licence and labelling.', '§'), ai: L('Trend Insights', 'What sells in each country.', 'DATA'),
    },
    r: { eng: L('Pattern maker'), rep: L('Retail manager'), mkt: L('Brand marketer'), sup: L('Stylist'), des: L('Fashion designer'), pm: L('Merchandiser'), ops: L('Atelier manager'), sec: L('Quality inspector'), law: L('Licensing officer') },
    no: ['acad', 'gym'], first: ['des', 'ops', 'rep', 'mkt'],
    must: [{ t: 'farm', why: 'An atelier comes before the first collection.' }],
  },
  active: {
    b: {
      farm: L('Production Partners', 'Technical-fabric factories, usually in Portugal or Asia.', 'MAKE'), wh: L('Warehouse', 'Every size, ready to ship.', 'WH'),
      lab: L('Fabric and Fit Lab', 'Stretch, sweat and squat tests.', 'R&D'), sales: L('Retail and Gyms', 'Sports retailers and gym shops.'),
      mkt: L('Community Marketing', 'Run clubs, athletes and creators.', 'AD'), studio: L('Brand Studio', 'Campaigns and shoots.', 'BRAND'),
      hub: L('Returns Desk', 'Size swaps and returns.', 'CARE'), shield: L('Labelling and IP', 'Product labels and protecting the brand.', '§'), ai: L('Demand AI', 'What to make more of.', 'DATA'),
    },
    r: { eng: L('Product developer'), rep: L('Wholesale manager'), mkt: L('Community marketer'), sup: L('Customer care agent'), des: L('Apparel designer'), pm: L('Merchandiser'), ops: L('Sourcing manager'), sec: L('Quality inspector'), law: L('Compliance officer') },
    no: ['acad'], first: ['des', 'mkt', 'ops', 'pm'],
    must: [{ t: 'farm', why: 'You need a factory that works with technical fabrics.' }],
  },
  /* ---------- food and drink brands ---------- */
  chips: {
    b: {
      farm: L('Co-packer', 'A licensed snack factory fries, seasons and packs to your recipe.', 'MAKE'), wh: L('Distribution Warehouse', 'Cartons for distributors and online orders.', 'WH'),
      lab: L('Test Kitchen', 'New flavours and longer shelf life.', 'R&D'), sales: L('Distribution and Retail', 'Distributors, supermarkets and corner shops.'),
      mkt: L('Sampling and Ads', 'Tastings, offers and online ads.', 'AD'), studio: L('Pack Design Studio', 'The pack is the ad on the shelf.', 'BRAND'),
      hub: L('Consumer Care', 'Complaints and feedback.', 'CARE'), shield: L('Food Safety and Labels', 'Food licence, nutrition labels and testing.', 'QA'), ai: L('Demand Forecasting', 'What to make so nothing expires on the shelf.', 'DATA'),
    },
    r: { eng: L('Food technologist'), rep: L('Distribution sales'), mkt: L('Brand marketer'), sup: L('Consumer care'), des: L('Pack designer'), pm: L('Category manager'), ops: L('Production planner'), sec: L('Food safety officer'), law: L('Regulatory officer') },
    no: ['acad', 'gym'], first: ['eng', 'rep', 'ops', 'mkt'],
    must: [{ t: 'farm', why: 'A licensed factory has to make your snacks before stores will stock them.' }],
    c: { in: { b: { shield: L('FSSAI and Labels', 'FSSAI licence, nutrition labels and Legal Metrology MRP.', 'FSSAI'), sales: L('Distributors and Kiranas', 'Distributors who reach neighbourhood kirana stores.') } },
      ng: { b: { shield: L('NAFDAC Registration', 'Each product registered with NAFDAC.', 'NAFDAC'), sales: L('Distributors and Open Markets', 'Distributors who supply markets and kiosks.') } } },
  },
  bev: {
    b: {
      farm: L('Co-packer', 'A bottling plant makes and cans your drinks.', 'MAKE'), wh: L('Distribution Warehouse', 'Pallets for distributors and stores.', 'WH'),
      lab: L('Flavour Lab', 'Recipes with less sugar that still taste right.', 'R&D'), sales: L('Distributors and Retail', 'Supermarkets, cafés and convenience stores.'),
      mkt: L('Sampling and Ads', 'Tastings, events and online ads.', 'AD'), studio: L('Can and Brand Studio', 'The can sells the drink.', 'BRAND'),
      hub: L('Consumer Care', 'Feedback and complaints.', 'CARE'), shield: L('Food Safety and Labels', 'Labels, sugar rules and testing.', 'QA'), ai: L('Demand Forecasting', 'What to bottle for summer.', 'DATA'),
    },
    r: { eng: L('Beverage technologist'), rep: L('Distribution sales'), mkt: L('Brand marketer'), sup: L('Consumer care'), des: L('Packaging designer'), pm: L('Category manager'), ops: L('Production planner'), sec: L('Food safety officer'), law: L('Regulatory officer') },
    no: ['acad', 'gym'], first: ['rep', 'eng', 'mkt', 'ops'],
    must: [{ t: 'farm', why: 'You need a bottler before you can sell a single can.' }],
    c: { us: { b: { shield: L('FDA Labels', 'Nutrition facts and FDA food rules.', 'FDA') } }, uk: { b: { shield: L('Food Standards', 'Labelling rules and the soft drinks sugar levy.', 'FSA') } } },
  },
  pet: {
    b: {
      farm: L('Pet Food Kitchen', 'Cooks and portions fresh meals for dogs and cats.', 'MAKE'), wh: L('Cold Store', 'Keeps fresh meals frozen until delivery.', 'COLD'),
      lab: L('Nutrition Lab', 'Vet-designed recipes that are complete and balanced.', 'R&D'), sales: L('Vets and Pet Shops', 'Clinics and shops that recommend you.'),
      mkt: L('Subscription Growth', 'Online ads and first-box offers.', 'AD'), studio: L('Brand Studio', 'Pack and photos of happy pets.', 'BRAND'),
      hub: L('Pet Parent Care', 'Plans, deliveries and picky eaters.', 'CARE'), shield: L('Pet Food Compliance', 'Feed safety rules and labels.', 'QA'), ai: L('Portion AI', 'Right portion for each pet\'s weight and age.', 'DATA'),
    },
    r: { eng: L('Animal nutritionist'), rep: L('Vet partnerships manager'), mkt: L('Growth marketer'), sup: L('Pet parent support'), des: L('Brand designer'), pm: L('Product manager'), ops: L('Kitchen operations manager'), sec: L('Food safety officer'), law: L('Regulatory officer') },
    no: ['acad', 'gym'], first: ['eng', 'ops', 'mkt', 'sup'],
    must: [{ t: 'farm', why: 'Fresh meals need a licensed kitchen.' }, { t: 'wh', why: 'Fresh pet food has to stay cold until it reaches the door.' }],
  },
  coffee: {
    b: {
      farm: L('Roastery', 'Roasts green beans in small batches.', 'ROAST'), wh: L('Green Bean Store', 'Sacks of beans from your estates, stored dry and cool.', 'WH'),
      lab: L('Cupping Lab', 'Tastes every lot and develops new roasts.', 'R&D'), sales: L('Cafés and Wholesale', 'Your cafés and the cafés and offices you supply.'),
      mkt: L('Coffee Community', 'Brew guides, subscriptions and events.', 'AD'), studio: L('Brand Studio', 'Bags, labels and stories of the farms.', 'BRAND'),
      hub: L('Customer Care', 'Subscriptions and brewing help.', 'CARE'), shield: L('Food Licences', 'Food licences for roasting and cafés.', 'QA'),
      acad: L('Barista Academy', 'Trains baristas for your cafés and your wholesale customers.', 'EDU'), ai: L('Roast and Demand AI', 'Roast profiles and how much to roast.', 'DATA'),
    },
    r: { eng: L('Head roaster'), rep: L('Wholesale manager'), mkt: L('Brand marketer'), sup: L('Customer care'), des: L('Brand designer'), pm: L('Green coffee buyer', 'Buys beans directly from estates.'), ops: L('Café operations manager'), sec: L('Quality controller'), law: L('Licensing officer') },
    no: ['gym'], first: ['eng', 'pm', 'ops', 'rep'],
    must: [{ t: 'farm', why: 'Green beans are not coffee until someone roasts them.' }],
    c: { in: { b: { wh: L('Estate Partners', 'Estates in Chikmagalur, Coorg and the Nilgiris that grow your beans.', 'FARM'), shield: L('FSSAI Licences', 'FSSAI licences for roasting and every café.', 'FSSAI') } } },
  },
  dates: {
    b: {
      farm: L('Packing House', 'Sorts, grades and packs dates from the farms.', 'PACK'), wh: L('Cold Store', 'Keeps dates fresh between harvests.', 'COLD'),
      lab: L('Product Kitchen', 'Stuffed dates, chocolate dates and gift boxes.', 'R&D'), sales: L('Boutiques and Gifting', 'Your boutiques, hotels and corporate gifting.'),
      mkt: L('Ramadan Campaigns', 'The season that sells half the year\'s dates.', 'AD'), studio: L('Gift Box Studio', 'Boxes worth giving.', 'BRAND'),
      hub: L('Gifting Desk', 'Corporate orders and delivery dates.', 'CARE'), shield: L('Food Safety and Export', 'Food permits and export certificates.', 'QA'), ai: L('Season Planner', 'How much to pack for each season.', 'DATA'),
    },
    r: { eng: L('Food technologist'), rep: L('Corporate gifting manager'), mkt: L('Brand marketer'), sup: L('Gifting support'), des: L('Packaging designer'), pm: L('Farm sourcing manager'), ops: L('Packing house manager'), sec: L('Food safety officer'), law: L('Export compliance officer') },
    no: ['acad', 'gym'], first: ['ops', 'pm', 'rep', 'des'],
    must: [{ t: 'farm', why: 'Dates have to be sorted and packed before they can be sold.' }],
  },
  altprotein: {
    b: {
      farm: L('Pilot Plant', 'Fermenters or bioreactors that grow your protein at scale.', 'BIO'), wh: L('Cold Store', 'Keeps finished product cold.', 'COLD'),
      lab: L('Bioprocess Lab', 'Strains, cell lines and recipes.', 'R&D'), sales: L('Restaurant and Food Partners', 'Chefs and food companies who use your protein.'),
      mkt: L('Tasting Events', 'Getting people to try it.', 'AD'), hub: L('Partner Support', 'Helps chefs cook with it.', 'CARE'),
      shield: L('Novel Food Approval', 'Food that is new to people needs Singapore Food Agency approval before anyone can sell it.', 'SFA'), ai: L('Process AI', 'Raises yield in every batch.', 'AI'),
    },
    r: { eng: L('Bioprocess scientist'), rep: L('Food partnerships manager'), mkt: L('Brand marketer'), sup: L('Chef support'), des: L('Product designer'), pm: L('Product manager'), ops: L('Plant manager'), sec: L('Food safety scientist'), law: L('Regulatory affairs manager') },
    no: ['studio', 'acad', 'gym'], first: ['eng', 'law', 'ops', 'rep'],
    must: [{ t: 'shield', why: 'Novel food cannot be sold until the regulator approves it.' }, { t: 'farm', why: 'You need a pilot plant to make it at scale.' }],
  },
  /* ---------- hardware and energy ---------- */
  ev: {
    b: {
      farm: L('Assembly Plant', 'Assembles frames, motors and batteries into scooters.', 'MAKE'), wh: L('Battery Swap Stations', 'Riders swap a flat battery for a full one in under two minutes.', 'SWAP'),
      lab: L('Vehicle R&D', 'Motors, frames and safety tests.', 'R&D'), sales: L('Fleet Sales', 'Delivery companies lease scooters for their riders.'),
      mkt: L('Rider Marketing', 'Test rides and rider referrals.', 'AD'), hub: L('Service Centre', 'Repairs and maintenance.', 'FIX'),
      shield: L('Homologation Office', 'Vehicle type approval and safety certificates before a scooter can be sold.', '§'), ai: L('Battery Software Lab', 'Battery health and fleet tracking.', 'AI'),
      acad: L('Technician Training', 'Trains mechanics on electric drivetrains.', 'EDU'),
    },
    r: { eng: L('Vehicle engineer'), rep: L('Fleet sales manager'), mkt: L('Growth marketer'), sup: L('Service technician'), des: L('Industrial designer'), pm: L('Product manager'), ops: L('Plant manager'), sec: L('Battery safety engineer'), law: L('Homologation manager') },
    no: ['studio', 'gym'], first: ['eng', 'ops', 'rep', 'law'],
    must: [{ t: 'shield', why: 'No scooter can be sold before it passes type approval.' }, { t: 'wh', city: true, why: 'Riders in a city need swap stations nearby or the scooter is useless to them.' }],
    c: { in: { b: { shield: L('ARAI Homologation', 'Type approval from ARAI or ICAT, and battery safety tests.', 'ARAI') } } },
  },
  solar: {
    b: {
      farm: L('Installation Crews', 'Teams that survey roofs and fit panels: more crews, more homes a month.', 'CREW'), wh: L('Panel and Inverter Store', 'Stock of panels, inverters and mounting frames.', 'WH'),
      lab: L('Design and Engineering', 'Roof surveys, system sizing and structure checks.', 'R&D'), sales: L('Home Solar Sales', 'Site visits and quotes for homeowners.'),
      mkt: L('Lead Generation', 'Ads and referrals from happy customers.', 'AD'), hub: L('Service and Maintenance', 'Cleaning, repairs and the warranty years you owe customers.', 'FIX'),
      shield: L('Grid Approvals', 'Utility applications, net metering and safety inspections.', '§'), ai: L('Energy Monitoring', 'Watches every system\'s output and flags faults.', 'AI'),
      acad: L('Installer Training', 'Electrical and roof safety for crews.', 'EDU'),
    },
    r: { eng: L('Solar design engineer'), rep: L('Solar sales consultant'), mkt: L('Growth marketer'), sup: L('Service technician'), pm: L('Project manager'), ops: L('Installation manager'), sec: L('Electrical safety officer'), law: L('Approvals coordinator') },
    no: ['studio', 'gym'], first: ['ops', 'rep', 'eng', 'law'],
    must: [{ t: 'farm', city: true, why: 'Every city you sell in needs installation crews there.' }, { t: 'shield', why: 'Systems cannot connect to the grid without utility approval.' }],
    c: {
      in: { b: { shield: L('DISCOM Empanelment', 'Registered vendor with each DISCOM on the PM Surya Ghar portal, so homeowners get the subsidy. Net metering and inspection per home.', 'DISCOM'),
        wh: L('Panel and Inverter Store', 'Only ALMM-listed, made-in-India modules qualify for the subsidy.', 'WH') }, r: { law: L('DISCOM and subsidy coordinator') } },
      ng: { b: { sales: L('Solar Sales and Pay-as-you-go', 'Systems for homes and shops, paid monthly.'), shield: L('Standards and Import', 'SON product standards and import clearances.', '§') } },
      us: { b: { shield: L('Permits and Interconnection', 'City permits, inspections and utility interconnection.', '§') } },
      uk: { b: { shield: L('MCS and DNO Approvals', 'MCS certification and notifying the network operator.', '§') } },
    },
  },
  /* ---------- finance ---------- */
  upi: {
    b: {
      farm: L('Payment Infrastructure', 'Servers that process payments in real time.', 'DB'), lab: L('Payments Lab', 'The app, the QR and the sound box.', '</>'),
      sales: L('Merchant Onboarding', 'Field agents sign shops up one street at a time.'), mkt: L('Cashback and Referrals', 'Offers that win users.', 'AD'),
      hub: L('Merchant Support', 'Failed payments, refunds and settlement questions.', 'HELP'), shield: L('Compliance Office', 'Licences, KYC rules and audits.', '§'),
      ai: L('Fraud and Credit AI', 'Blocks fraud and decides who gets a loan.', 'AI'), acad: L('Field Agent Training', 'Teaches agents to onboard shops correctly.', 'EDU'),
    },
    r: { eng: L('Payments engineer'), rep: L('Merchant field agent'), mkt: L('Growth marketer'), sup: L('Merchant support'), pm: L('Payments product manager'), ops: L('Settlement operations'), sec: L('Fraud and risk engineer'), law: L('Compliance officer') },
    no: ['wh', 'studio', 'gym'], first: ['eng', 'law', 'rep', 'sec'],
    must: [{ t: 'shield', why: 'Moving people\'s money needs a licence and a compliance team from day one.' }],
    c: { in: { b: { shield: L('RBI Compliance', 'Payment aggregator licence from the RBI, NPCI rules for UPI, KYC.', 'RBI') }, r: { law: L('RBI compliance officer') } } },
  },
  fintech: {
    b: {
      farm: L('Core Banking Platform', 'Accounts, ledgers and card processing.', 'DB'), lab: L('Product Lab', 'App, cards and payments.', '</>'),
      sales: L('Business Sales', 'Signs companies and merchants.'), mkt: L('Growth Team', 'Referral rewards and online ads.', 'AD'),
      hub: L('Customer Support', 'Card blocks, disputes and account questions.', 'HELP'), shield: L('Compliance and Risk', 'Licence, anti-money-laundering checks and audits.', '§'),
      ai: L('Fraud and Credit AI', 'Spots fraud and prices credit.', 'AI'),
    },
    r: { eng: L('Backend engineer'), rep: L('Business sales manager'), mkt: L('Growth marketer'), sup: L('Customer support'), pm: L('Product manager'), ops: L('Payment operations'), sec: L('Fraud and risk engineer'), law: L('Compliance officer (MLRO)') },
    no: ['wh', 'studio', 'gym'], first: ['eng', 'law', 'sec', 'pm'],
    must: [{ t: 'shield', why: 'A financial company cannot take customers\' money without a licence and a compliance team.' }],
    c: {
      us: { b: { shield: L('Bank Partner and Compliance', 'A partner bank holds the deposits; you run compliance and state money transmitter rules.', '§') } },
      uk: { b: { shield: L('FCA Compliance', 'E-money or banking authorisation from the FCA, Consumer Duty, anti-money-laundering.', 'FCA') } },
      sg: { b: { shield: L('MAS Licensing', 'Major Payment Institution licence from the Monetary Authority of Singapore.', 'MAS'), sales: L('Business Sales', 'Exporters and online sellers who get paid from abroad.') } },
      ng: { b: { shield: L('CBN Licensing', 'Payment service licence from the Central Bank of Nigeria, plus KYC rules.', 'CBN'), sales: L('Agent Network', 'POS agents who take payments in every street.') }, r: { rep: L('Agent network manager') } },
    },
  },
  bnpl: {
    b: {
      farm: L('Lending Platform', 'Approves and tracks every instalment plan.', 'DB'), lab: L('Checkout Lab', 'The pay-later button inside shops\' checkouts.', '</>'),
      sales: L('Merchant Sales', 'Signs shops that add your button.'), mkt: L('Shopper Marketing', 'Campaigns with partner stores.', 'AD'),
      hub: L('Collections and Support', 'Reminders and help for shoppers who fall behind.', 'HELP'), shield: L('Licensing and Compliance', 'Credit licence and affordability checks.', '§'),
      ai: L('Credit Scoring AI', 'Decides who can pay later, and how much.', 'AI'),
    },
    r: { eng: L('Backend engineer'), rep: L('Merchant sales manager'), mkt: L('Partner marketing manager'), sup: L('Collections agent'), pm: L('Credit product manager'), ops: L('Credit operations'), sec: L('Credit risk analyst'), law: L('Compliance officer') },
    no: ['wh', 'studio', 'gym'], first: ['eng', 'sec', 'rep', 'law'],
    must: [{ t: 'shield', why: 'Lending to shoppers needs a licence or a licensed partner.' }],
    c: {
      ae: { b: { shield: L('CBUAE Licensing', 'A restricted licence finance company licence from the Central Bank of the UAE, or work as a licensed lender\'s agent.', 'CBUAE') } },
      sg: { b: { shield: L('BNPL Code and Licensing', 'The industry BNPL code and payment licence rules.', 'MAS') } },
      ng: { b: { shield: L('Consumer Credit Rules', 'Consumer lending registration and debt collection rules.', '§') } },
    },
  },
  remit: {
    b: {
      farm: L('Payout Network', 'Banks, wallets and cash points that pay out at the other end.', 'NET'), lab: L('Transfer App', 'Send money in a few taps.', '</>'),
      sales: L('Corridor Partnerships', 'Partners in each country you send to.'), mkt: L('Diaspora Marketing', 'Community events and referral rewards.', 'AD'),
      hub: L('Transfer Support', 'Tracks stuck transfers and refunds.', 'HELP'), shield: L('Licensing and AML', 'Money transfer licences and anti-money-laundering checks on every sender.', '§'),
      ai: L('FX and Fraud AI', 'Prices currency and stops fraud.', 'AI'),
    },
    r: { eng: L('Payments engineer'), rep: L('Corridor partnerships manager'), mkt: L('Community marketer'), sup: L('Transfer support'), pm: L('Product manager'), ops: L('Treasury and FX operations'), sec: L('AML analyst'), law: L('Compliance officer (MLRO)') },
    no: ['wh', 'studio', 'gym'], first: ['law', 'eng', 'ops', 'rep'],
    must: [{ t: 'shield', why: 'You cannot move money across borders without a licence.' }, { t: 'farm', why: 'Without payout partners, nobody can collect the money at the other end.' }],
    c: {
      ng: { b: { shield: L('IMTO Licence', 'International money transfer licence from the CBN: about $1 million share capital and yearly renewal.', 'CBN') } },
      uk: { b: { shield: L('FCA Payments Authorisation', 'Payment institution authorisation and safeguarding of customer money.', 'FCA') } },
      ae: { b: { shield: L('CBUAE Licensing', 'Licensing from the Central Bank of the UAE for money transfers.', 'CBUAE'), sales: L('Exchange House Partners', 'Branches where workers send money home.') } },
    },
  },
  /* ---------- software ---------- */
  saas: {
    b: {
      farm: L('Cloud Infrastructure', 'Servers that run the product for every customer.', 'CLOUD'), lab: L('Engineering', 'Builds the product.', '</>'),
      sales: L('Sales Team', 'Demos and deals with businesses.'), mkt: L('Content and Webinars', 'Guides, webinars and search ads that bring in businesses.', 'AD'),
      hub: L('Customer Success', 'Onboarding and renewals.', 'CS'), shield: L('Security and Compliance', 'Data protection and certifications customers ask for.', '§'), ai: L('AI Lab', 'The models behind your agents.', 'AI'),
    },
    r: { eng: L('Software engineer'), rep: L('Account executive'), mkt: L('Content marketer'), sup: L('Customer success manager'), pm: L('Product manager'), ops: L('DevOps engineer'), sec: L('Security engineer'), law: L('Legal and contracts') },
    no: B2B_NO, first: ['eng', 'pm', 'rep', 'sup'],
  },
  aiglobal: {
    b: {
      farm: L('Cloud and GPUs', 'Runs the agent for every store, billed in dollars.', 'GPU'), lab: L('Agent Engineering', 'Builds the agent and its integrations.', '</>'),
      sales: L('US Sales Desk', 'Account executives working US hours.'), mkt: L('Global Marketing', 'App store listings, partner marketplaces and search ads abroad.', 'AD'),
      hub: L('Customer Success (US hours)', 'Night shifts that keep US stores happy.', 'CS'), shield: L('Security and Privacy', 'SOC 2 audits and GDPR for European stores.', '§'),
      ai: L('Model Lab', 'Evaluates models and cuts the cost of every answer.', 'AI'),
    },
    r: { eng: L('AI engineer'), rep: L('US account executive'), mkt: L('Growth marketer'), sup: L('Customer success (night shift)'), pm: L('Product manager'), ops: L('ML infrastructure engineer'), sec: L('Security and compliance lead'), law: L('Contracts and data counsel') },
    no: B2B_NO, first: ['eng', 'rep', 'sup', 'pm'],
  },
  insure: {
    b: {
      farm: L('Policy Platform', 'Quotes, KYC and payments for every policy.', 'DB'), lab: L('Product Lab', 'Plain-language policies and the app.', '</>'),
      sales: L('Advisor Desk', 'Licensed advisors who explain policies on a call.'), mkt: L('Trust Marketing', 'Explainers, reviews and referrals.', 'AD'),
      hub: L('Claims Help Desk', 'Helps families file claims and chases insurers.', 'HELP'), shield: L('Compliance Office', 'IRDAI and SEBI licences, audits and complaint handling.', '§'),
      ai: L('Risk AI', 'Spots fraud and prices risk.', 'AI'), acad: L('Advisor Training', 'Licences and training so advisors never mis-sell.', 'EDU'),
    },
    r: { eng: L('Platform engineer'), rep: L('Licensed advisor'), mkt: L('Growth marketer'), sup: L('Claims support'), pm: L('Insurance product manager'), ops: L('Policy operations'), sec: L('Fraud and risk analyst'), law: L('Compliance officer') },
    no: ['wh', 'studio', 'gym'], first: ['law', 'eng', 'rep', 'sup'],
  },
  gaming: {
    b: {
      farm: L('Game Servers', 'Streams episodes and runs games for every player.', 'DB'), lab: L('Story and Game Studio', 'Writers, voice artists and game designers.', '</>'),
      sales: L('Brand Partnerships', 'Sponsors and in-story brand deals.'), mkt: L('Player Marketing', 'Creators, trailers and app store ads.', 'AD'),
      hub: L('Community Team', 'Answers players and runs fan events.', 'HELP'), shield: L('Trust and Safety', 'Content rules, age checks and gaming law.', '§'),
      ai: L('Recommendation AI', 'Picks the next story each player will love.', 'AI'), studio: L('Voice Studio', 'Records episodes in a dozen languages.', 'BRAND'),
    },
    r: { eng: L('Game engineer'), rep: L('Partnerships manager'), mkt: L('Player growth marketer'), sup: L('Community manager'), pm: L('Live-ops producer'), ops: L('Server operations'), sec: L('Trust and safety lead'), law: L('Legal counsel') },
    no: SOFT_NO, first: ['eng', 'pm', 'mkt', 'sup'],
  },
  deeptech: {
    b: {
      farm: L('Assembly Line', 'Builds airframes, motors and payloads into drones.', 'MAKE'), wh: L('Parts Store', 'Imported sensors and chips, kept in stock for tenders.', 'STOCK'),
      lab: L('Flight R&D', 'Airframes, autopilot and camera payloads.', 'R&D'), sales: L('Government Sales', 'Tenders, trials and paperwork with forces and states.'),
      mkt: L('Demos and Expos', 'Field demos and defence expos.', 'AD'), hub: L('Field Service', 'Repairs drones where they fly.', 'FIX'),
      shield: L('Certification Office', 'Type certificates and approvals before any drone flies.', '§'), ai: L('Autonomy Lab', 'Navigation, tracking and target recognition.', 'AI'),
      acad: L('Pilot Training School', 'Trains the operators who fly your drones.', 'EDU'),
    },
    r: { eng: L('Aerospace engineer'), rep: L('Government sales lead'), mkt: L('Defence marketing'), sup: L('Field technician'), des: L('Airframe designer'), pm: L('Programme manager'), ops: L('Production manager'), sec: L('Security clearance officer'), law: L('Tender and contracts lead') },
    no: ['studio', 'gym'], first: ['eng', 'des', 'rep', 'law'],
  },
  aiapp: {
    b: {
      farm: L('GPU Capacity', 'Rented GPUs that run the models: more GPUs, more users at once.', 'GPU'), lab: L('Product Engineering', 'The app people use.', '</>'),
      sales: L('Enterprise Sales', 'Company-wide plans.'), mkt: L('Creator and Launch Marketing', 'Launch videos, creators and app stores.', 'AD'),
      hub: L('User Support', 'Help and billing questions.', 'HELP'), shield: L('Trust and Safety', 'Content rules, data protection and AI regulation.', '§'), ai: L('Model Lab', 'Fine-tunes and evaluates your models.', 'AI'),
      studio: L('Brand Studio', 'Demos people share.', 'BRAND'),
    },
    r: { eng: L('ML engineer'), rep: L('Enterprise account executive'), mkt: L('Growth marketer'), sup: L('Support specialist'), pm: L('AI product manager'), ops: L('ML infrastructure engineer'), sec: L('Trust and safety lead'), law: L('Privacy counsel') },
    no: SOFT_NO, first: ['eng', 'pm', 'mkt', 'ops'],
    c: { uk: { b: { farm: L('GPU Capacity', 'Rented GPUs that render video for every user.', 'GPU') } }, ae: { b: { lab: L('Arabic Language Lab', 'Dialects, voice and right-to-left design.', '</>') } } },
  },
  cyber: {
    b: {
      farm: L('Detection Platform', 'Collects logs and alerts from every customer.', 'DB'), lab: L('Threat Research Lab', 'Studies attacks and writes detections.', 'R&D'),
      sales: L('Enterprise Sales', 'Long deals with security teams.'), mkt: L('Events and Research', 'Conference talks and threat reports.', 'AD'),
      hub: L('24/7 Security Operations Centre', 'Analysts who respond to customers\' alerts day and night.', 'SOC'), shield: L('Certifications', 'SOC 2, ISO 27001 and government approvals.', '§'), ai: L('Detection AI', 'Finds attacks hidden in billions of events.', 'AI'),
    },
    r: { eng: L('Security engineer'), rep: L('Enterprise account executive'), mkt: L('Product marketer'), sup: L('SOC analyst'), pm: L('Product manager'), ops: L('Platform reliability engineer'), sec: L('Threat researcher'), law: L('Compliance lead') },
    no: B2B_NO, first: ['eng', 'sec', 'rep', 'sup'],
    must: [{ t: 'hub', why: 'Security customers expect someone watching their alerts around the clock.' }],
  },
  regtech: {
    b: {
      farm: L('Cloud Infrastructure', 'Runs checks for every client.', 'CLOUD'), lab: L('Engineering', 'Screening, reporting and audit tools.', '</>'),
      sales: L('Bank and Fintech Sales', 'Long sales to compliance teams.'), mkt: L('Industry Events', 'Talks and reports for compliance officers.', 'AD'),
      hub: L('Client Success', 'Onboarding and regulator questions.', 'CS'), shield: L('Regulatory Knowledge Desk', 'Tracks every rule change your clients must follow.', '§'), ai: L('Screening AI', 'Spots risky names and transactions.', 'AI'),
    },
    r: { eng: L('Software engineer'), rep: L('Enterprise account executive'), mkt: L('Product marketer'), sup: L('Client success manager'), pm: L('Product manager'), ops: L('DevOps engineer'), sec: L('Security engineer'), law: L('Regulatory expert') },
    no: B2B_NO, first: ['law', 'eng', 'rep', 'pm'],
  },
  climate: {
    b: {
      farm: L('Data Platform', 'Collects energy and emissions data.', 'DB'), lab: L('Engineering', 'Measurement and reporting tools.', '</>'),
      sales: L('Enterprise Sales', 'Companies that must report their emissions.'), mkt: L('Content and Events', 'Guides on new reporting rules.', 'AD'),
      hub: L('Customer Success', 'Helps clients finish their reports.', 'CS'), shield: L('Methodology and Assurance', 'Audited methods that regulators accept.', '§'), ai: L('Carbon Data AI', 'Estimates emissions from invoices and meters.', 'AI'),
    },
    r: { eng: L('Software engineer'), rep: L('Account executive'), mkt: L('Content marketer'), sup: L('Customer success manager'), pm: L('Product manager'), ops: L('Data engineer'), sec: L('Climate scientist'), law: L('Assurance lead') },
    no: B2B_NO, first: ['eng', 'sec', 'rep', 'pm'],
  },
  prop: {
    b: {
      farm: L('Listings Platform', 'Every home and its photos, prices and papers.', 'DB'), lab: L('Home Tour Studio', '3D tours and verified listings.', '360'),
      sales: L('Property Advisors', 'Agents who show homes and close deals.'), mkt: L('Lead Generation', 'Ads and portals that bring buyers and tenants.', 'AD'),
      hub: L('Tenant and Owner Support', 'Rent, repairs and disputes.', 'HELP'), shield: L('Legal and Title Desk', 'Title checks, contracts and registrations.', '§'), ai: L('Pricing Data Lab', 'Values and rent predictions.', 'DATA'),
      wh: L('Field Office', 'Local team for viewings and inspections.', 'OPS'),
    },
    r: { eng: L('Software engineer'), rep: L('Property advisor'), mkt: L('Growth marketer'), sup: L('Tenant support'), pm: L('Product manager'), ops: L('Field operations lead'), sec: L('Verification officer'), law: L('Property lawyer') },
    no: ['studio', 'gym'], first: ['rep', 'eng', 'law', 'sup'],
    must: [{ t: 'wh', city: true, why: 'Viewings and inspections need a local team in every city.' }],
    c: {
      in: { b: { shield: L('RERA and Title Desk', 'RERA registration for agents and projects, title checks and registration.', 'RERA') }, r: { rep: L('RERA-registered agent') } },
      ae: { b: { shield: L('RERA and DLD Desk', 'Broker registration and Ejari tenancy contracts with the Dubai Land Department.', 'DLD') }, r: { rep: L('Licensed broker') } },
      uk: { b: { shield: L('Compliance Desk', 'Anti-money-laundering checks, client money protection and redress scheme membership.', '§') } },
      ng: { b: { shield: L('Title Verification', 'Checks Certificates of Occupancy and survey plans, since fake titles are common.', '§') } },
    },
  },
  /* ---------- health and education ---------- */
  health: {
    b: {
      farm: L('Doctor Network', 'Licensed doctors who consult on your platform: more doctors, more patients a day.', 'DOCS'), wh: L('Pharmacy and Diagnostics', 'Medicines and lab tests delivered to the door.', 'Rx'),
      lab: L('Care Quality Unit', 'Protocols and follow-ups that make patients better.', 'CARE'), sales: L('Employer and Insurer Partnerships', 'Companies and insurers that pay for their people.'),
      mkt: L('Patient Outreach', 'Health camps, search and referrals.', 'CAMP'), hub: L('Care Coordinators', 'Book, remind and follow up.', 'CARE'),
      shield: L('Clinical Compliance', 'Medical rules, prescriptions and patient data protection.', '§'), ai: L('Clinical AI', 'Triage and notes for doctors.', 'AI'),
    },
    r: { eng: L('Health platform engineer'), rep: L('Partnerships manager'), mkt: L('Growth marketer'), sup: L('Care coordinator'), pm: L('Product manager'), ops: L('Clinical operations lead'), sec: L('Health data security engineer'), law: L('Medical-legal counsel') },
    no: ['studio'], first: ['eng', 'law', 'sup', 'rep'],
    must: [{ t: 'farm', why: 'There is no care without licensed doctors.' }, { t: 'shield', why: 'Medical advice and patient data need clinical compliance from the start.' }],
    c: {
      in: { b: { shield: L('Telemedicine Compliance', 'Telemedicine Practice Guidelines, registered doctors, DPDP data rules.', '§') } },
      us: { b: { farm: L('Licensed Clinician Network', 'Doctors and nurses licensed in each state where your patients live.', 'DOCS'), shield: L('HIPAA Compliance', 'Patient privacy and state licensing rules.', 'HIPAA'), sales: L('Payer and Employer Sales', 'Insurers and employers who cover visits.') },
        must: [{ t: 'farm', city: true, why: 'Patients can only see clinicians licensed in their own state.' }, { t: 'shield', why: 'Health data in the US falls under HIPAA from the first patient.' }] },
      uk: { b: { shield: L('CQC Registration', 'Registration with the Care Quality Commission and NHS data rules.', 'CQC'), sales: L('NHS and Employer Contracts', 'NHS trusts and employers.') } },
      sg: { b: { shield: L('MOH Licensing', 'Telemedicine licence from the Ministry of Health.', 'MOH') } },
      ae: { b: { shield: L('DHA Licensing', 'Telehealth licence and licensed doctors with the health authority.', 'DHA') } },
      ng: { b: { shield: L('MDCN and Data Rules', 'Registered doctors and Nigeria data protection rules.', '§'), wh: L('Pharmacy Partners', 'Pharmacies that deliver your prescriptions.', 'Rx') } },
    },
  },
  edtech: {
    b: {
      farm: L('Learning Platform', 'Videos, live classes and tests for every learner.', 'DB'), lab: L('Content Studio', 'Teachers and producers make the courses.', 'EDU'),
      sales: L('Admissions Team', 'Counsellors who enrol learners.'), mkt: L('Student Marketing', 'Free classes, exam tips and ads.', 'AD'),
      hub: L('Student Success', 'Doubts, reminders and progress calls.', 'HELP'), shield: L('Education Compliance', 'Consumer rules, refunds and data on minors.', '§'),
      ai: L('AI Tutor Lab', 'Answers doubts any time of day.', 'AI'), wh: L('Learning Centres', 'Offline centres for exam batches.', 'LC'), acad: L('Teacher Academy', 'Trains your teachers to teach online.', 'EDU'),
    },
    r: { eng: L('Learning platform engineer'), rep: L('Admissions counsellor'), mkt: L('Growth marketer'), sup: L('Student success'), des: L('Learning designer'), pm: L('Course product manager'), ops: L('Academic operations lead'), sec: L('Data protection officer'), law: L('Compliance officer') },
    no: ['gym'], first: ['des', 'eng', 'rep', 'sup'],
  },
};
