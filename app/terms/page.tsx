// Plain-language terms of use. Have a lawyer review before large-scale launch.
import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/app/site-header';
import SiteFooter from '@/app/site-footer';
import { SITE, operatorLine } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms of use · Runway' };

export default function Terms() {
  const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>;
  return (
    <>
      <SiteHeader />
      <main className="site legal">
        <h1>Terms of use</h1>
        <p className="muted">Last updated: {SITE.updated}</p>
        <p>
          {operatorLine()} By signing in and playing Runway at {SITE.url} you agree to these terms and our <Link href="/privacy">privacy policy</Link>. If you don&apos;t agree,
          please don&apos;t use the game.
        </p>

        <h2>Who can play</h2>
        <p>You must be 18 or older. One account per person. You are responsible for activity on your account.</p>

        <h2>It is a game</h2>
        <p>
          Runway is a simulation for entertainment and learning. Numbers, rules, taxes and outcomes are simplified and may be out of date. Nothing in the game is legal, tax,
          accounting, financial or investment advice. Check official sources or a qualified professional before acting on anything you learn here.
        </p>
        <p>
          Companies, founders, investors and events in the game are fictional. Some story moments are inspired by publicly reported events and are described for education. Any
          resemblance to real people is coincidental.
        </p>

        <h2>AI answers</h2>
        <p>
          Some answers and events are written by an AI. They can be wrong or odd. Don&apos;t rely on them for real decisions, and don&apos;t type real personal, financial or business
          secrets into the game.
        </p>

        <h2>Gems and purchases</h2>
        <ul>
          <li>Gems are a virtual item you can earn in the game or buy with real money. You can use them only inside Runway, for things like campus skins and extra wildcards.</li>
          <li>
            Gems have <b>no cash value</b>. They can&apos;t be withdrawn, exchanged for money or prizes, transferred, or sold. Runway is not a real-money game: nothing in it involves
            stakes, bets or winnings.
          </li>
          <li>Prices are shown in Indian rupees and include any applicable taxes. Payments are processed by Razorpay.</li>
          <li>
            Gems are delivered to your account immediately after payment. See <Link href="/refunds">refunds and delivery</Link> for when we refund.
          </li>
          <li>We may change prices or what gems can buy, but we won&apos;t take away gems you already have, except after a refund or chargeback, or for cheating.</li>
        </ul>

        <h2>Ads</h2>
        <p>Rewarded ads are optional. Rewards are limited per day and are given only after the ad finishes.</p>

        <h2>Fair play and conduct</h2>
        <ul>
          <li>Don&apos;t cheat, use bots or scripts, exploit bugs, or try to attack, overload or reverse-engineer the game.</li>
          <li>Names you choose and text you type must not be abusive, hateful, sexual, impersonate someone, or break the law. Other players can see founder, company and league names.</li>
          <li>We may rename, reset scores, remove you from leagues, or suspend accounts that break these rules. If we suspend a paid account without a clear breach, we refund unused purchased gems.</li>
        </ul>

        <h2>Our content</h2>
        <p>The game, its story, art and code belong to us or our licensors. You may share screenshots and your company card. Please don&apos;t copy or resell the game.</p>

        <h2>Availability and liability</h2>
        <p>
          We work to keep Runway running but provide it &quot;as is&quot;, without guarantees that it will always be available or free of errors. Game progress can occasionally be
          reset to fix problems. To the extent the law allows, our total liability to you is limited to the amount you paid us in the 12 months before the claim. Nothing here
          limits rights you have under consumer protection law that can&apos;t be excluded.
        </p>

        <h2>Ending</h2>
        <p>You can stop playing and delete your account any time from the Account page. We may end the service with 30 days&apos; notice in the game, and will refund unused purchased gems if we do.</p>

        <h2>Changes</h2>
        <p>We may update these terms. If a change matters, we&apos;ll tell you in the game before it applies. Continuing to play means you accept the new terms.</p>

        <h2>Law and complaints</h2>
        <p>
          These terms are governed by the laws of India, and the courts of India have jurisdiction, without taking away protections given by the law where you live. For
          complaints, write to our grievance officer at {mail}. We acknowledge within 48 hours and resolve within 30 days.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
