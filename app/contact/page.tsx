import type { Metadata } from 'next';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { SITE, operatorLine } from '@/lib/site';

export const metadata: Metadata = { title: 'Contact · Runway' };

export default function Contact() {
  const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>Contact us</h1>
        <p>{operatorLine()}</p>
        <dl className="contact">
          <dt>Email</dt>
          <dd>{mail}</dd>
          {SITE.operator && (
            <>
              <dt>Operator</dt>
              <dd>{SITE.operator}</dd>
            </>
          )}
          {SITE.address && (
            <>
              <dt>Address</dt>
              <dd>{SITE.address}</dd>
            </>
          )}
        </dl>
        <p>We reply within 2 business days. For payments, include the email you play with and your Razorpay payment ID.</p>

        <h2>Grievances</h2>
        <p>
          Complaints about the game, your data, payments or another player go to our grievance officer at {mail}
          {SITE.operator ? ` (${SITE.operator})` : ''}. We acknowledge every complaint within 48 hours and resolve it within 30 days, and tell you what we did.
        </p>

        <h2>Report a player or a bug</h2>
        <p>Write to {mail} with the founder or company name and what happened. For bugs, a screenshot and your device and browser help a lot.</p>
      </main>
      <SiteFooter />
    </>
  );
}
