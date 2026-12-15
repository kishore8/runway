/*
 * People you can hire. Salaries are monthly cost to the company (CTC) for a startup in Bengaluru, 2025-26
 * (Naukri, AmbitionBox and Instahyre ranges, mid-point). Notice periods are what Indian employers usually ask:
 * 60-90 days for engineers and managers, 30 days for most junior roles.
 */
export type RoleId = 'eng' | 'design' | 'sales' | 'growth' | 'ops' | 'acct' | 'lead';

export type Role = {
  id: RoleId;
  name: string;
  salary: number;
  noticeWeeks: number;
  does: string; // what they change, in one line, shown when hiring
};

export const ROLES: Record<RoleId, Role> = {
  eng: { id: 'eng', name: 'Software engineer', salary: 100000, noticeWeeks: 9, does: 'Builds the product: about +1.5 product a week.' },
  design: { id: 'design', name: 'Product designer', salary: 75000, noticeWeeks: 6, does: 'Makes the product easier to use: +0.6 product a week, and fewer customers leave.' },
  sales: { id: 'sales', name: 'Sales executive', salary: 45000, noticeWeeks: 4, does: 'Signs customers every week (more for B2B businesses).' },
  growth: { id: 'growth', name: 'Growth marketer', salary: 70000, noticeWeeks: 6, does: 'Each one makes paid marketing about 10% cheaper per customer (up to three).' },
  ops: { id: 'ops', name: 'Operations associate', salary: 30000, noticeWeeks: 2, does: 'Looks after customers. Too few and customers leave faster.' },
  acct: { id: 'acct', name: 'Accountant', salary: 45000, noticeWeeks: 4, does: 'Files the monthly GST, TDS and PF returns for you.' },
  lead: { id: 'lead', name: 'Head of operations', salary: 220000, noticeWeeks: 12, does: 'Runs the day to day: gives you back 8 hours a week, and the team works better.' },
};
export const ROLE_IDS = Object.keys(ROLES) as RoleId[];

/** First names for new hires, mixed across India. */
export const NAMES = [
  'Aarav', 'Ananya', 'Rohit', 'Sneha', 'Karthik', 'Divya', 'Imran', 'Fatima', 'Vikram', 'Pooja', 'Arjun', 'Meera', 'Siddharth', 'Lakshmi',
  'Rahul', 'Nisha', 'Harpreet', 'Gurpreet', 'Joseph', 'Mary', 'Suresh', 'Kavya', 'Amit', 'Ritu', 'Naveen', 'Deepa', 'Faisal', 'Zoya',
  'Pranav', 'Shreya', 'Abhishek', 'Tanvi', 'Manoj', 'Bhavana', 'Tenzin', 'Aditi', 'Varun', 'Swati', 'Nikhil', 'Ishita',
];
