// Inline in the existing unlock sheet. The first receipt stays on screen as the office lights come on.
export function campusKeys(s: any, esc: (text: string) => string, money: (n: number) => string) {
  const receipt = s.firstOrder;
  if (!receipt?.buyer || !(receipt.paid > 0)) return '';
  const lights = Array.from(
    { length: 15 },
    (_, i) =>
      `<rect x="${115 + (i % 5) * 11}" y="${65 - Math.floor(i / 5) * 13}" width="7" height="8" rx="1" style="animation-delay:${220 + i * 52}ms"/>`,
  ).join('');
  return `<figure class="campus-keys">
    <svg aria-hidden="true" viewBox="0 0 190 94">
      <circle cx="97" cy="50" r="31" fill="#ffaf60"/>
      <path fill="#55445b" d="M0 78V42h19V29h11v33h28V41h20v20h6V51h13v-8h27v25h41V43h10V29h9v30h6v25H0Z"/>
      <path fill="#0e1b31" d="M0 82V53l13-7h32l14 7v29h48V29l38-11 31 13v51h14v12H0Z"/>
      <path fill="#f7bc70" d="M9 60h40v22H9z"/><path fill="#522e37" d="M14 73h27v2H14zm3 2h2v7h-2zm20 0h2v7h-2z"/>
      <path stroke="#537791" stroke-width="3" fill="none" d="M107 31l38-10 31 11M55 83h52M3 54h52"/>
      <path stroke="#ffcd7e" stroke-dasharray="3 4" d="M60 75h42m-6-5 6 5-6 5"/>
      <g fill="#ffdc8a">${lights}</g>
    </svg>
    <figcaption><small>Receipt #001 · ${esc(receipt.city || s.city)}</small><strong>${esc(money(receipt.paid))} from ${esc(receipt.buyer)}</strong></figcaption>
  </figure>`;
}
