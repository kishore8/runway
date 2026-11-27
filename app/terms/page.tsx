// TEMPLATE: review with a lawyer before launch.
import SiteHeader from '@/app/site-header';
export default function Terms() {
  return (
    <>
      <SiteHeader />
      <main className="site">
      <h1>Terms of use</h1>
      <p className="muted">Draft for review. Last updated: 27 November 2026.</p>
      <h3>It is a game</h3>
      <p>
        Runway is a simulation for entertainment and learning. Figures, rules and outcomes are simplified. Nothing in the game is legal, tax, accounting or investment
        advice. Check official government portals or a qualified professional before acting on anything you learn here.
      </p>
      <h3>Fair play</h3>
      <p>Don&apos;t try to cheat, automate, attack or overload the game. We may reset scores or close accounts that do.</p>
      <h3>Your moves</h3>
      <p>Moves you type must not be abusive, hateful or illegal. They are processed by an AI provider to run the game.</p>
      <h3>Fictional content</h3>
      <p>Companies, people and investors in the story are fictional. Any resemblance to real persons is coincidental.</p>
      <h3>Contact</h3>
      <p>[Company name, address and email]</p>
    </main>
      </>
  );
}
