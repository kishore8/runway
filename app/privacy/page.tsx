// Plain-language privacy policy. Written to cover India's DPDP Act 2023, UK/EU GDPR and US state privacy laws.
// Have a lawyer review it before large-scale launch.
import type { Metadata } from 'next';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { SITE, operatorLine } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy policy · Runway' };

export default function Privacy() {
  const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>Privacy policy</h1>
        <p className="muted">Last updated: {SITE.updated}</p>
        <p>
          {operatorLine()} This policy explains what personal data Runway collects, why, who it is shared with and the choices you have. We are the data fiduciary
          (data controller) for this data. Questions or requests: {mail}.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li><b>Account:</b> your email address and Google account ID when you sign in with Google. We never see your Google password. If you play as a guest, we only have a random account ID until you save your game to Google; guest accounts that are never saved are deleted after 30 days without play.</li>
          <li><b>Game data:</b> the founder name and company name you choose, your game progress, scores, leagues you join, and the moves and questions you type into the game.</li>
          <li><b>Purchases:</b> which gem pack you bought, the amount, the date and Razorpay&apos;s order and payment IDs. Your card, UPI or bank details go to Razorpay, not to us.</li>
          <li><b>Technical data:</b> your IP address (used briefly to stop abuse), browser type, and error reports when something breaks. When you open the site we also count the visit with your device type (phone, tablet or computer) and screen width, using a random ID that only lasts until you close the tab, to see where new players get stuck. We do not use this to track you across visits, and we delete it with your account.</li>
          <li><b>On your device:</b> a sign-in cookie, and small settings such as sound and country choice in your browser&apos;s local storage.</li>
        </ul>

        <h2>Why we use it</h2>
        <ul>
          <li>To run the game, save your progress and let you continue on any device (to perform our service to you).</li>
          <li>To show public rankings (hall of fame, city and season boards) and your private leagues. Only your founder name, company name, city and scores appear there, never your email.</li>
          <li>To process purchases and keep records the law requires.</li>
          <li>To keep the game fair and secure: rate limits, cheat and fraud checks, fixing errors.</li>
          <li>To show optional ads (see below).</li>
        </ul>
        <p>Where the law asks for a legal basis, we rely on your consent when you sign up, on performing our service to you, on our legal obligations (tax records), and on our legitimate interest in keeping the game secure.</p>

        <h2>Who we share it with</h2>
        <p>We don&apos;t sell your personal data. We share it only with the services that run Runway for us, under their data-protection terms:</p>
        <ul>
          <li><b>Supabase</b> (database and sign-in), with servers in Japan.</li>
          <li><b>Vercel</b> (website hosting), with servers in Japan and a global network.</li>
          <li><b>Google</b> (sign-in with Google, and ads).</li>
          <li><b>Anthropic</b> (the AI that answers &quot;Ask your team&quot; questions and judges typed moves). It receives only the text you type and your game numbers, not your email. Anthropic does not use this data to train its models.</li>
          <li><b>Razorpay</b> (payments).</li>
        </ul>
        <p>These services may process data outside your country, including in Japan and the United States. We may also disclose data if the law requires it.</p>

        <h2>Ads and cookies</h2>
        <p>
          Runway shows optional rewarded ads from Google: you choose to watch one to get a reward. Google and its partners may use cookies to show and measure ads, including ads
          based on your interests where the law allows. In the UK, the EU and Switzerland you are asked for consent first, through Google&apos;s consent message. You can control ad
          personalisation at <a href="https://myadcenter.google.com">myadcenter.google.com</a> and learn more at{' '}
          <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites that use its services</a>.
        </p>

        <h2>How long we keep it</h2>
        <ul>
          <li>Your account and game progress: until you delete your account.</li>
          <li>Logs of game moves: 30 days. Error reports: 30 days. Anti-abuse counters: a few hours to 60 days.</li>
          <li>Purchase records: 8 years, because Indian tax law requires it.</li>
        </ul>

        <h2>Your rights and choices</h2>
        <ul>
          <li><b>Delete your account</b> at any time from the Account page. Your data is erased straight away, except purchase records we must keep.</li>
          <li><b>Access, correct or export</b> your data, <b>withdraw consent</b>, or <b>nominate</b> someone to act for you: write to {mail}.</li>
          <li>If you are in the UK or EU you can also object to or restrict processing and complain to your data-protection authority (in the UK, the ICO).</li>
          <li>If you are in California or another US state with a privacy law, you have the right to know, delete and correct your data. We don&apos;t sell personal data.</li>
        </ul>
        <p>We reply within 30 days.</p>

        <h2>Age</h2>
        <p>Runway is for people aged 18 and over. We don&apos;t knowingly collect data from anyone younger. If you think a child has signed up, write to us and we will delete the account.</p>

        <h2>Security</h2>
        <p>Data is encrypted in transit, access to the database is restricted to the game server, and we review security regularly. If a breach affects you, we will tell you and the authorities as the law requires.</p>

        <h2>Grievance officer</h2>
        <p>
          {SITE.operator ? `${SITE.operator}, ` : ''}
          {mail}
          {SITE.address ? `, ${SITE.address}` : ''}. We acknowledge complaints within 48 hours and resolve them within 30 days. If you are in India and not satisfied, you can
          complain to the Data Protection Board of India.
        </p>

        <h2>Changes</h2>
        <p>If we change this policy in a way that matters, we will tell you in the game before the change applies.</p>
      </main>
      <SiteFooter />
    </>
  );
}
