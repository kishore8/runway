// Keep the engine out of the login bundle. tests/founding.test.ts checks the India choices against it.
export const markets: Record<string, { ops: number; fit: Record<string, number> }> = {
  Bengaluru: { ops: 1.2, fit: { saas:15, qcom:10, edtech:8, upi:5 } },
  Mumbai: { ops: 1.45, fit: { upi:10, skincare:12, food:8, razor:6 } },
  'Delhi NCR': { ops: 1.15, fit: { qcom:12, food:10, skincare:8, shoes:8 } },
  Hyderabad: { ops: 0.9, fit: { saas:10, food:10, edtech:6, coffee:5 } },
  Pune: { ops: 0.85, fit: { edtech:12, saas:8, chips:5 } },
  Chennai: { ops: 0.9, fit: { saas:20, coffee:10 } },
};

export const groups = [
  { label: 'Delivery', ideas: [
    ['qcom', 'Quick commerce', 'Deliver groceries in minutes without burning through cash.'],
    ['food', 'Food delivery', 'Keep riders busy and meals hot across a growing city.'],
    ['logistics', 'Logistics', 'Pack more parcels onto each route to protect thin margins.'],
    ['agri', 'Agritech', 'Earn growers’ trust and sell produce before it spoils.'],
  ] },
  { label: 'Tech', ideas: [
    ['saas', 'AI software', 'Win a few large contracts through long sales cycles.'],
    ['upi', 'Fintech', 'Get shops to switch. Each payment earns you very little.'],
    ['health', 'Healthtech', 'Earn patients’ trust while meeting strict standards.'],
    ['edtech', 'Edtech', 'Turn a first lesson into a reason to keep learning.'],
    ['aiglobal', 'AI for global customers', 'Sell to stores abroad in dollars while your AI bills grow too.'],
    ['insure', 'Insurtech and wealth', 'Win first-time savers who have never trusted an app with money.'],
    ['gaming', 'Games and creators', 'Find a hit, then keep players coming back.'],
  ] },
  { label: 'Brands', ideas: [
    ['skincare', 'Skincare', 'Build a following before ad costs eat your margin.'],
    ['coffee', 'Specialty coffee', 'Make a premium roast part of a daily routine.'],
    ['chips', 'Snacks', 'Sell thousands of low-margin packs through local shops.'],
    ['razor', 'Grooming', 'Keep refills in stock without tying up all your cash.'],
  ] },
  { label: 'Products', ideas: [
    ['ev', 'Electric scooters', 'Pay for hardware long before the big orders arrive.'],
    ['solar', 'Rooftop solar', 'Turn enquiries into completed installations.'],
    ['shoes', 'Footwear', 'Make enough on each pair to wait for repeat orders.'],
    ['prop', 'Proptech', 'Win trust before closing high-value property deals.'],
    ['deeptech', 'Drones and defence', 'Survive long government tenders until the big orders land.'],
  ] },
] as const;
