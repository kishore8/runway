/* The co-founder can be a woman (default, "Priya"), a man, or someone whose gender the story never states
   ("Rather not say": they/them). The player chooses at setup (S.cofG = 'f' | 'm' | 'n').
   Names come from the cast pools. Pronouns in the co-founder's lines are written for a woman, so for a man each
   phrase below is swapped for its exact male version. Phrases are specific on purpose: "her" can be "him" or
   "his", and other women in the story (a mentor, an intern) must keep their own pronouns. Applied only to
   scenes and cards that mention the co-founder (core.ts, finish()). */
const PAIRS: [string, string][] = [
  ['She says she wants in', 'He says he wants in'],
  ['Bring her on', 'Bring him on'],
  ['she owns product', 'he owns product'],
  ['She made a call you disagreed with, and she was right.', 'He made a call you disagreed with, and he was right.'],
  ['team she was right', 'team he was right'],
  ['She did not tell me.', 'He did not tell me.'],
  ['if she had?', 'if he had?'],
  ['Give her real ownership', 'Give him real ownership'],
  ['talk to her.', 'talk to him.'],
  ['what she said too', 'what he said too'],
  ['She has been carrying engineering on her back. If she breaks', 'He has been carrying engineering on his back. If he breaks'],
  ['She has been carrying production on her back. If she breaks', 'He has been carrying production on his back. If he breaks'],
  ['Give her the month and cover for her', 'Give him the month and cover for him'],
  ['She comes back sharper than you have seen her in a year.', 'He comes back sharper than you have seen him in a year.'],
  ['Ask her to wait', 'Ask him to wait'],
  ['She nods. She stops staying late.', 'He nods. He stops staying late.'],
  ["mother called me. She fainted", 'mother called me. He fainted'],
  ['let her go.', 'let him go.'],
  ['Go and see her.', 'Go and see him.'],
  ['She will be fine, but she will be out', 'He will be fine, but he will be out'],
  ['engineering under her', 'engineering under him'],
  ['She jokes that she finally got her month off.', 'He jokes that he finally got his month off.'],
  ['looking for her replacement', 'looking for his replacement'],
  ['She knows exactly who', 'He knows exactly who'],
  ['She hired half of them', 'He hired half of them'],
  ['She laughs. ', 'He laughs. '],
  ['She shrugs. ', 'He shrugs. '],
  ['heard you resigned. She', 'heard you resigned. He'],
  ['got the same email. She', 'got the same email. He'],
  ['double her salary', 'double his salary'],
  ['She stays. The team noticed you fought for her.', 'He stays. The team noticed you fought for him.'],
  ['Let her decide', 'Let him decide'],
  ['She stays, for the mission.', 'He stays, for the mission.'],
  ['She stays for the long-term upside.', 'He stays for the long-term upside.'],
  ['She left. The team is rattled.', 'He left. The team is rattled.'],
  ['She says the 4-year vesting', 'He says the 4-year vesting'],
  ['Give her 3% more', 'Give him 3% more'],
  ['She hugs you.', 'He hugs you.'],
  ['She signs, a little quieter', 'He signs, a little quieter'],
  ['She accepts it after a long walk.', 'He accepts it after a long walk.'],
  ['She resigns. Engineering', 'He resigns. Engineering'],
  ['She resigns. Production', 'He resigns. Production'],
  ['Wish her well', 'Wish him well'],
  ['Thank her and move on', 'Thank him and move on'],
  ['She nods, a little quieter', 'He nods, a little quieter'],
  ['She says she is burned out and wants to leave next week, and keep her shares.', 'He says he is burned out and wants to leave next week, and keep his shares.'],
];
/* Rather not say: they/them, with the verbs agreeing ("They want in", "They stay"). */
const THEY: [string, string][] = [
  ['She says she wants in', 'They say they want in'],
  ['Bring her on', 'Bring them on'],
  ['she owns product', 'they own product'],
  ['She made a call you disagreed with, and she was right.', 'They made a call you disagreed with, and they were right.'],
  ['team she was right', 'team they were right'],
  ['She did not tell me.', 'They did not tell me.'],
  ['if she had?', 'if they had?'],
  ['Give her real ownership', 'Give them real ownership'],
  ['talk to her.', 'talk to them.'],
  ['what she said too', 'what they said too'],
  ['She has been carrying engineering on her back. If she breaks', 'They have been carrying engineering on their back. If they break'],
  ['She has been carrying production on her back. If she breaks', 'They have been carrying production on their back. If they break'],
  ['Give her the month and cover for her', 'Give them the month and cover for them'],
  ['She comes back sharper than you have seen her in a year.', 'They come back sharper than you have seen them in a year.'],
  ['Ask her to wait', 'Ask them to wait'],
  ['She nods. She stops staying late.', 'They nod. They stop staying late.'],
  ['mother called me. She fainted', 'mother called me. They fainted'],
  ['let her go.', 'let them go.'],
  ['Go and see her.', 'Go and see them.'],
  ['She will be fine, but she will be out', 'They will be fine, but they will be out'],
  ['engineering under her', 'engineering under them'],
  ['She jokes that she finally got her month off.', 'They joke that they finally got their month off.'],
  ['looking for her replacement', 'looking for their replacement'],
  ['She knows exactly who', 'They know exactly who'],
  ['She hired half of them', 'They hired half of them'],
  ['She laughs. ', 'They laugh. '],
  ['She shrugs. ', 'They shrug. '],
  ['heard you resigned. She', 'heard you resigned. They'],
  ['got the same email. She', 'got the same email. They'],
  ['double her salary', 'double their salary'],
  ['She stays. The team noticed you fought for her.', 'They stay. The team noticed you fought for them.'],
  ['Let her decide', 'Let them decide'],
  ['She stays, for the mission.', 'They stay, for the mission.'],
  ['She stays for the long-term upside.', 'They stay for the long-term upside.'],
  ['She left. The team is rattled.', 'They left. The team is rattled.'],
  ['She says the 4-year vesting', 'They say the 4-year vesting'],
  ['Give her 3% more', 'Give them 3% more'],
  ['She hugs you.', 'They hug you.'],
  ['She signs, a little quieter', 'They sign, a little quieter'],
  ['She accepts it after a long walk.', 'They accept it after a long walk.'],
  ['She resigns. Engineering', 'They resign. Engineering'],
  ['She resigns. Production', 'They resign. Production'],
  ['Wish her well', 'Wish them well'],
  ['Thank her and move on', 'Thank them and move on'],
  ['She nods, a little quieter', 'They nod, a little quieter'],
  ['She says she is burned out and wants to leave next week, and keep her shares.', 'They say they are burned out and want to leave next week, and keep their shares.'],
  [' wants in, for 40%', ' want in, for 40%'],
];
export function theyLines(s: string): string {
  let out = s;
  for (const [f, m] of THEY) if (out.includes(f)) out = out.split(f).join(m);
  return out;
}
export function maleLines(s: string): string {
  let out = s;
  for (const [f, m] of PAIRS) if (out.includes(f)) out = out.split(f).join(m);
  return out;
}
/** Swap the co-founder's pronouns in a scene, card or log entry (any JSON-safe value): g 'm' = he/him, 'n' = they/them. */
export function cofLines(s: string, g: string): string { return g === 'm' ? maleLines(s) : g === 'n' ? theyLines(s) : s }
export function cofounderLines<T>(value: T, g: string, name: string): T {
  if ((g !== 'm' && g !== 'n') || value == null) return value;
  const s = JSON.stringify(value);
  if (!s || !(s.includes(name) || /co-?founder|cofounder/i.test(s))) return value;
  const t = g === 'm' ? maleLines(s) : theyLines(s);
  return t === s ? value : JSON.parse(t);
}
