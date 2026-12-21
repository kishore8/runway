// What the buyer is asking the company to cover on the first contract.
const costs:Record<string,string>={
 coffee:'tasting packs', chips:'sample packs', skincare:'trial kits', shoes:'fitting samples',
 razor:'starter kits', ev:'test rides', solar:'roof surveys', agri:'crate delivery',
 logistics:'parcel pickups', qcom:'first deliveries', food:'meal deliveries',
 prop:'property visits', health:'initial consultations', edtech:'trial classes',
 upi:'merchant setup', saas:'invoice imports', aiglobal:'store integrations', insure:'KYC checks', gaming:'launch creatives', deeptech:'flight trials'
}
export const launchCost=(sector:string)=>costs[sector]||'onboarding'
