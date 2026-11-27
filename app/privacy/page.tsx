// TEMPLATE: review with a lawyer before launch. India's Digital Personal Data Protection Act, 2023 applies.
import SiteHeader from '@/app/site-header';
export default function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="site">
      <h1>Privacy policy</h1>
      <p className="muted">Draft for review. Last updated: 27 November 2026.</p>
      <h3>What we collect</h3>
      <p>Your email address (to sign you in), the founder name you choose, your game progress and the moves you type into the game.</p>
      <h3>Why</h3>
      <p>To run your game, save it across devices, show the hall of fame, and keep the game fair. Moves you type are sent to our AI provider (Anthropic) only to decide what happens in the game.</p>
      <h3>What we don&apos;t do</h3>
      <p>We don&apos;t sell your data. Please don&apos;t type real personal or business secrets into the game.</p>
      <h3>Your choices</h3>
      <p>You can ask us to export or delete your account and data at any time by writing to [contact email]. If you are under 18, a parent or guardian must agree before you use the game.</p>
      <h3>Contact</h3>
      <p>[Grievance officer name and email]</p>
    </main>
      </>
  );
}
