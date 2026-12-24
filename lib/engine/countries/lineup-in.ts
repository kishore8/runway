// India's startup line-up for the "What will you start?" screen: always in the game download.
// The other countries' line-ups are in sectors.ts and load with their packs (foreign.ts).
export type SectorDef = string | {
  id: string; base: string; grp?: 'tech' | 'goods'; name: string; like: string; pitch: string; co: string; tag: string;
  story: string; first: string; vpu?: number; g?: number; extra?: number; gst?: [number, string]; food?: boolean;
};

const TRUST = 'Trust-led, regulated';

export const LINEUP_IN: SectorDef[] = [
  'qcom',
  { id: 'upi', base: 'upi', name: 'Fintech', like: 'PhonePe, Razorpay', pitch: 'UPI payments and small loans for shopkeepers', co: 'PaySetu', tag: 'Spreads fast, thin margins',
    story: 'Your uncle\'s medical shop still loses money to cash mistakes, and no bank will lend him ₹2 lakh for stock. The big payment apps never built anything for shops like his.',
    first: 'Your uncle\'s medical shop took its first payment through your app, and the speaker announced it loud enough for the whole street.' },
  { id: 'insure', base: 'upi', name: 'Insurtech and wealth', like: 'Acko, Zerodha', pitch: 'Term insurance and small mutual fund savings for first-time savers, bought in minutes on UPI', co: 'PaisaPeti', tag: TRUST,
    vpu: 210, g: 1.0,
    story: 'Your cousin bought a policy from an agent at a wedding and found out a year later that most of his premium was commission. First-time savers deserve plain products they can understand in two minutes.',
    first: 'A delivery rider bought his first term policy for ₹490 a month and sent the screenshot to his mother.',
    gst: [0, 'Individual life and health insurance premiums are exempt from GST since September 2025. Group policies still pay 18%.'] },
  { id: 'saas', base: 'saas', name: 'AI SaaS', like: 'Zoho, Freshworks', pitch: 'AI agents that do the books and GST filing for small businesses', co: 'KhataCloud', tag: 'High value, slow growth',
    story: 'For six years you built dashboards for a fintech. Meanwhile every small business you know still files GST from a messy Excel sheet, and an AI agent could do it overnight.',
    first: 'A tiles dealer let your AI agent file his GST return and called to say thank you.' },
  { id: 'aiglobal', base: 'saas', name: 'AI for global customers', like: 'Freshworks, Postman', pitch: 'AI agents that answer support tickets for online stores in the US and Europe', co: 'TicketTaal', tag: 'Dollar revenue, dollar AI bills',
    vpu: 650, g: 1.0,
    story: 'At your last job you watched a US client pay forty dollars an hour for a support team to answer the same twenty questions. An AI agent built in India could answer them in seconds, for a fraction of that.',
    first: 'A candle shop in Ohio switched on your agent on Friday. By Monday it had answered four hundred customers, and the owner paid you in dollars.',
    gst: [18, 'Your Indian customers pay 18% GST. Services exported to customers abroad are zero-rated, as long as you file a Letter of Undertaking (LUT) each year.'] },
  { id: 'health', base: 'edtech', grp: 'tech', name: 'Healthtech', like: 'Practo, Tata 1mg', pitch: 'Online doctor consults with medicines delivered the same day', co: 'SehatNow', tag: TRUST,
    story: 'Your father waited four hours at a clinic for a two-minute consult and a prescription nobody could read. Good doctors are one video call away, if someone builds it right.',
    first: 'A grandmother in Nagpur saw a doctor on video in the morning and had her tablets by evening.',
    gst: [18, 'Platform fees are taxed at 18%. Care given by doctors themselves is exempt.'] },
  'edtech',
  { id: 'gaming', base: 'saas', name: 'Games and creators', like: 'Nazara, Pocket FM', pitch: 'Short audio stories and casual games in Indian languages, unlocked with coins', co: 'Kahaani', tag: 'Hit-driven, ad-hungry',
    vpu: 150, g: 1.45,
    story: 'Your mother listens to Telugu stories on her phone every night, and every app she tries is either in English or full of ads. Millions of people want stories and games in their own language.',
    first: 'A listener in Vijayawada bought coins to unlock the next episode at 1 a.m., and left a review asking when the next season starts.',
    gst: [18, 'Online games and digital content are taxed at 18%. Real-money games are banned in India since 2025.'] },
  'food',
  { id: 'ev', base: 'razor', grp: 'goods', name: 'Electric scooters', like: 'Ather, Yulu', pitch: 'Electric scooters for delivery riders, with battery swapping', co: 'VoltSawaari', tag: 'Hardware-heavy, big orders',
    vpu: 320, g: 1.05, extra: 60000,
    story: 'Delivery riders in your lane spend a third of their earnings on petrol. An electric scooter with a swappable battery would put that money back in their pockets.',
    first: 'A delivery rider swapped his first battery in 90 seconds and finished his shift without buying a drop of petrol.',
    gst: [5, 'Electric vehicles are taxed at a concessional 5%.'] },
  'skincare', 'chips', 'coffee', 'shoes', 'razor',
  { id: 'logistics', base: 'qcom', name: 'Logistics', like: 'Delhivery, Porter', pitch: 'Same-day city and intercity delivery for small online sellers', co: 'DakGaadi', tag: 'Thin margins, huge volume',
    story: 'Your cousin sells sarees on Instagram and loses a sale every time a courier takes five days to reach the next city. Small sellers need delivery as fast as the big marketplaces get.',
    first: 'A saree seller in Surat shipped to Pune in the morning and the customer posted an unboxing video that night.' },
  { id: 'agri', base: 'food', name: 'Agritech', like: 'DeHaat, Ninjacart', pitch: 'Fresh produce from farmers straight to neighbourhood shops', co: 'KhetSe', tag: 'Rural trust, perishable stock',
    story: 'Your grandfather sells tomatoes for ₹4 a kilo to a middleman, and your neighbourhood shop sells them for ₹40. Somebody can pay farmers more and shops less.',
    first: 'A farmer near Nashik got paid the same day for his onions, at a price he had never been offered before.' },
  { id: 'prop', base: 'saas', name: 'Proptech', like: 'NoBroker, Square Yards', pitch: 'Rentals without brokers: verified homes, digital agreements, rent on UPI', co: 'GharPe', tag: 'Big tickets, slow trust',
    story: 'You paid a broker a month\'s rent to show you a flat with a leaking ceiling. Tenants and owners can find each other without one.',
    first: 'A young couple signed a rental agreement on their phones and moved in without paying a broker a rupee.' },
  { id: 'solar', base: 'razor', grp: 'goods', name: 'Rooftop solar', like: 'SolarSquare, Tata Power Solar', pitch: 'Rooftop solar for homes, paid in monthly instalments', co: 'DhoopChhat', tag: 'Subsidies help, installs are hard', vpu: 300, g: 1.0, extra: 50000,
    story: 'Your parents\' electricity bill crossed ₹6,000 last summer, and the government now pays part of a rooftop system. Nobody makes it simple.',
    first: 'A family in Jaipur watched their meter run backwards on the first sunny afternoon.',
    gst: [12, 'Solar systems are taxed at a concessional rate.'] },
  { id: 'deeptech', base: 'razor', grp: 'goods', name: 'Drones and defence tech', like: 'ideaForge, Tonbo Imaging', pitch: 'Surveillance drones for the army, police and disaster teams', co: 'Shikra', tag: 'Government contracts, long build',
    vpu: 600, g: 0.75, extra: 80000,
    story: 'During the floods in your home town, rescue boats searched for two days for families a drone could have found in an hour. India still imports most of the drones its forces fly.',
    first: 'A state disaster team flew your drone over a flooded village and found nine people on a roof before dark.',
    gst: [5, 'Drones are taxed at a uniform 5% since September 2025.'] }
];
