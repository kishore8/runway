/*
 * Registrations and licences an Indian startup needs, with the 2025-26 government fees plus a typical CA's
 * charge, how long approval takes, and what happens if you are late. Sources: MCA (SPICe+), CBIC (GST),
 * EPFO, ESIC, DPIIT Startup India, FSSAI, NPCI, Karnataka Shops and Establishments Act, Trade Marks Registry.
 */
export type FilingId = 'inc' | 'gst' | 'shops' | 'pt' | 'fssai' | 'dpiit' | 'epf' | 'esi' | 'trademark' | 'npci' | 'dgca' | 'inspace' | 'dpdp' | 'nbfc' | 'nabl' | 'cosmetics' | 'discom' | 'apmc';

export type Filing = {
  id: FilingId;
  name: string;
  what: string;
  fee: number; // government fee and stamp duty
  caFee: number; // a CA does it for you: fewer hours, this fee on top
  hours: number; // founder hours doing it yourself (a CA needs 1 hour of yours)
  weeks: number; // approval time
  needs?: FilingId[];
  /** When the law says you must have it. Before then it is optional (or a benefit). */
  dueWhen: string;
  late: string; // what happens if you are late, in words
  latePerMonth: number; // the penalty charged each month you are late
};

export const FILINGS: Record<FilingId, Filing> = {
  inc: { id: 'inc', name: 'Private limited company', what: 'Incorporate through SPICe+: company, PAN, TAN and bank account in one form.',
    fee: 7000, caFee: 15000, hours: 12, weeks: 2, dueWhen: 'Before you sign partners, sell or raise money.', late: 'You cannot sign contracts or take investment.', latePerMonth: 0 },
  gst: { id: 'gst', name: 'GST registration', what: 'Needed once turnover passes ₹40 lakh (goods) or ₹20 lakh (services), and from day one if you sell through apps or online marketplaces.',
    fee: 0, caFee: 3000, hours: 5, weeks: 1, needs: ['inc'], dueWhen: 'Before your first sale.', late: '10% of the tax due, at least ₹10,000, and marketplaces will delist you.', latePerMonth: 10000 },
  shops: { id: 'shops', name: 'Shops and Establishments', what: 'Karnataka registration for any office or shop with staff.',
    fee: 3000, caFee: 2000, hours: 3, weeks: 2, needs: ['inc'], dueWhen: 'Within 30 days of your first employee.', late: 'Fines from the labour department.', latePerMonth: 5000 },
  pt: { id: 'pt', name: 'Professional tax', what: 'State tax deducted from salaries: ₹200 a month per employee.',
    fee: 0, caFee: 1500, hours: 2, weeks: 1, needs: ['inc'], dueWhen: 'When you hire your first employee.', late: '1.25% interest a month plus a penalty.', latePerMonth: 2000 },
  fssai: { id: 'fssai', name: 'FSSAI food licence', what: 'State licence for anyone selling or storing food (turnover above ₹12 lakh).',
    fee: 7500, caFee: 5000, hours: 6, weeks: 4, needs: ['inc'], dueWhen: 'Before you sell any food.', late: 'You cannot legally sell food; inspectors can seal the premises.', latePerMonth: 50000 },
  dpiit: { id: 'dpiit', name: 'DPIIT startup recognition', what: 'Startup India recognition: tax holiday eligibility, cheaper trademarks, investors like it.',
    fee: 0, caFee: 10000, hours: 6, weeks: 3, needs: ['inc'], dueWhen: 'Optional. Worth having before you raise money.', late: '', latePerMonth: 0 },
  epf: { id: 'epf', name: 'EPF (provident fund)', what: '12% of basic pay into each employee\'s retirement account.',
    fee: 0, caFee: 5000, hours: 4, weeks: 2, needs: ['inc'], dueWhen: 'Within a month of reaching 20 employees.', late: 'Damages up to 25% a year on dues, and an EPFO inspection.', latePerMonth: 40000 },
  esi: { id: 'esi', name: 'ESI (health insurance)', what: 'State health insurance for staff earning up to ₹21,000 a month.',
    fee: 0, caFee: 4000, hours: 3, weeks: 2, needs: ['inc'], dueWhen: 'Within 15 days of reaching 10 employees.', late: 'Interest and damages on dues.', latePerMonth: 20000 },
  trademark: { id: 'trademark', name: 'Trademark', what: 'Protect your company name and logo. Registration takes about a year.',
    fee: 9000, caFee: 6000, hours: 3, weeks: 52, needs: ['inc'], dueWhen: 'Optional, until someone copies your name.', late: '', latePerMonth: 0 },
  npci: { id: 'npci', name: 'NPCI approval (UPI)', what: 'Approval to run UPI through your sponsor bank: security audit, policies, testing.',
    fee: 300000, caFee: 200000, hours: 20, weeks: 12, needs: ['inc'], dueWhen: 'Before any merchant takes a UPI payment through you.', late: 'You cannot process payments.', latePerMonth: 0 },
  dgca: { id: 'dgca', name: 'Drone type certificate', what: 'Certification of your drone model under the Drone Rules 2021 (QCI testing, DigitalSky registration).',
    fee: 250000, caFee: 150000, hours: 24, weeks: 16, needs: ['inc'], dueWhen: 'Before you deliver a drone to anyone.', late: 'You cannot deliver drones.', latePerMonth: 0 },
  inspace: { id: 'inspace', name: 'IN-SPACe authorisation', what: 'Permission to operate a satellite and sell its data under the Indian Space Policy 2023.',
    fee: 100000, caFee: 300000, hours: 30, weeks: 20, needs: ['inc'], dueWhen: 'Before your satellite operates.', late: 'You cannot operate the satellite.', latePerMonth: 0 },
  dpdp: { id: 'dpdp', name: 'Data protection compliance', what: 'Consent, data-handling and breach rules under the Digital Personal Data Protection Act 2023 and its 2025 rules.',
    fee: 0, caFee: 300000, hours: 20, weeks: 6, needs: ['inc'], dueWhen: 'Before you process people\'s data for clients.', late: 'Penalties up to ₹250 crore; clients will not sign without it.', latePerMonth: 0 },
  nbfc: { id: 'nbfc', name: 'NBFC licence (RBI)', what: 'Certificate of registration to lend from your own books. RBI asks for ₹10 crore of net owned funds and checks every director.',
    fee: 0, caFee: 1500000, hours: 40, weeks: 40, needs: ['inc', 'gst'], dueWhen: 'Before you lend your own money. Until then, lend through a partner NBFC.', late: 'Lending without it is illegal.', latePerMonth: 0 },
  nabl: { id: 'nabl', name: 'NABL lab accreditation', what: 'Quality accreditation for a pathology lab (ISO 15189). Doctors and insurers trust accredited labs.',
    fee: 150000, caFee: 200000, hours: 30, weeks: 20, needs: ['inc'], dueWhen: 'Before your own lab reports results.', late: 'Hospitals and insurers will not take your reports.', latePerMonth: 0 },
  cosmetics: { id: 'cosmetics', name: 'Cosmetics licence', what: 'Manufacturing or loan licence from the state drugs controller under the Cosmetics Rules 2020.',
    fee: 10000, caFee: 40000, hours: 10, weeks: 8, needs: ['inc'], dueWhen: 'Before your first product is made for sale.', late: 'Stock can be seized and listings pulled.', latePerMonth: 0 },
  discom: { id: 'discom', name: 'EV charging power connection', what: 'A separate high-tension connection on the EV tariff from the electricity board (BESCOM in Bengaluru).',
    fee: 200000, caFee: 50000, hours: 12, weeks: 8, needs: ['inc'], dueWhen: 'Before a charging hub can switch on.', late: 'Hubs cannot open.', latePerMonth: 0 },
  apmc: { id: 'apmc', name: 'APMC trader licence', what: 'Licence to buy produce in the state\'s regulated markets (mandis).',
    fee: 25000, caFee: 15000, hours: 6, weeks: 3, needs: ['inc'], dueWhen: 'Before you buy in the mandi.', late: 'You can only buy from farmer groups directly.', latePerMonth: 0 },
};
export const FILING_IDS = Object.keys(FILINGS) as FilingId[];

/** Monthly returns: GST (GSTR-1 and 3B), TDS on salaries and vendors, PF and ESI challans. */
export const MONTHLY = {
  hours: 6, // a founder doing it alone, once GST is live; +2 with staff
  caRetainer: 15000, // a CA firm doing it every month
  lateFee: 10000, // GST late fees and interest, TDS interest, rounded for a small company
};
