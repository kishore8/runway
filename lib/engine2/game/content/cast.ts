// The people in your story. They remember what you did (story flags) and come back.
export type Person = { n: string; r: string; c: string };

export const CAST: Record<string, Person> = {
  you: { n: 'You', r: 'Founder', c: '#f2b134' },
  ira: { n: 'Ira Menon', r: 'Your co-founder', c: '#4c7cf0' },
  amma: { n: 'Amma', r: 'Your mother', c: '#d9534f' },
  kulkarni: { n: 'Kulkarni Uncle', r: 'Family CA, 30 years of tax returns', c: '#3aa37a' },
  zoya: { n: 'Zoya Sheikh', r: 'Angel investor, sold her first company', c: '#e0832b' },
  neel: { n: 'Neel Shah', r: 'Partner, Banyan Ventures', c: '#1f9e95' },
  kartik: { n: 'Kartik Rao', r: 'Founder of your rival', c: '#b23a48' },
  anjali: { n: 'Anjali Desai', r: 'Tech reporter', c: '#c2477e' },
  sameer: { n: 'Sameer', r: 'Your first employee', c: '#2f9fc4' },
  bobby: { n: 'Bobby', r: 'College friend, now in a bank', c: '#7a8b99' },
  fernandes: { n: 'Dr. Fernandes', r: 'Your doctor', c: '#6a86b8' },
  customer: { n: 'A customer', r: 'One of your first', c: '#2f9fc4' },
  team: { n: 'The team', r: 'Everyone, on the group chat', c: '#8c6bd6' },
};
