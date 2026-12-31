// SPDX-License-Identifier: AGPL-3.0-only
// Small illustrated menu tiles. All SVG and colours are local constants.
const icon = body => `<svg aria-hidden="true" viewBox="0 0 120 100"><ellipse cx="61" cy="89" rx="43" ry="6" fill="#54241322"/>
  <g stroke="#45281e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
export function burger(garden) {
  return icon(`<rect x="14" y="60" width="92" height="27" rx="12" fill="#e99638"/>
    <rect x="10" y="50" width="100" height="21" rx="10" fill="${garden ? '#739345' : '#7c3e2a'}"/>
    <path d="M18 60h10m7 3h11m28 0h16" stroke="#48281f" opacity=".6"/>
    <path d="M8 47Q12 36 28 40H98Q119 42 108 55L79 54L60 65L39 54H18Z" fill="${garden ? '#eb4732' : '#ffcc22'}"/>
    <path d="M12 44Q4 33 24 34H99Q121 42 105 49Q92 54 83 47Q73 40 62 48Q50 55 39 47Q32 42 23 49Q17 52 12 44Z" fill="#83bf49"/>
    <path d="M14 37C17 -2 102 -2 106 37Q106 43 98 43H22Q13 43 14 37Z" fill="#ffb950"/>
    <path d="M24 30Q30 17 53 15" fill="none" stroke="#ffe194" stroke-width="5"/>
    ${garden ? '' : '<path d="M42 27l4 -2m17 -6h4m13 6l3 2M61 32l4 -1" stroke="#fff1c4"/>'}`);
}
export function fries(size) {
  return icon(`<g transform="translate(60 88) scale(${.72+size*.14}) translate(-60 -88)">
    ${[24,38,52,66,80,94].map((x,i)=>`<rect x="${x-6}" y="${8+(i*7)%17}" width="13" height="60" rx="2" transform="rotate(${i*6-15} ${x} 62)" fill="#ffcc3e"/>`).join('')}
    <path d="M17 38Q61 63 103 38L94 88H26Z" fill="#e54930"/>
    <path d="M28 56l5 23" stroke="#ff8c64" stroke-width="6"/>
    <circle cx="60" cy="66" r="12" fill="#ffd64b"/><path d="M55 66l4 4 7 -9" fill="none"/></g>`);
}
export function drink(i) {
  const hot = i === 2 || i === 5, iced = i < 2;
  const color = ['#a23e2c','#efae24','#684031','#a23e2c','#efae24','#93604a'][i];
  return icon(`${hot ? '<path d="M49 18q-8 -6 0 -12m19 12q9 -5 0 -12" fill="none" stroke="#bc8667"/>' :
    '<path d="M63 34L71 10H87" stroke-width="9" fill="none"/><path d="M63 34L71 10H87" stroke="#ff7047" stroke-width="4" fill="none"/>'}
    <path d="M30 28H90L82 88H38Z" fill="${color}"/><path d="M40 42l4 34" stroke="#ffffff77" stroke-width="5"/>
    <rect x="26" y="24" width="68" height="10" rx="4" fill="${hot ? '#39271c' : '#fff5d8'}"/>
    ${iced ? '<g fill="#bdeaff" stroke="#fff"><rect x="48" y="48" width="14" height="14" rx="3" transform="rotate(18 55 55)"/><rect x="62" y="63" width="12" height="12" rx="3" transform="rotate(-20 68 69)"/></g>' : '<circle cx="60" cy="58" r="13" fill="#fff2ca"/><path d="M55 58h10" stroke="#b53620"/>'}`);
}
export const bell = icon(`<path d="M23 73Q33 68 33 42C33 6 87 6 87 42Q87 66 98 73Z" fill="#ffca37"/>
  <circle cx="60" cy="13" r="6" fill="#f88c35"/><path d="M48 74a12 12 0 0 0 24 0Z" fill="#d66b24"/>
  <path d="M19 72h82" stroke-width="7"/><path d="M19 27q-9 11 -4 23M101 27q10 10 5 23" stroke="#d04427" fill="none"/>`);
export const table = icon(`<path d="M48 58L39 88H28L33 55M72 58L81 88H92L87 55" fill="#995534"/>
  <rect x="12" y="45" width="96" height="17" rx="6" fill="#ffb34b"/><path d="M38 44l7 -34h30l7 34Z" fill="#188070"/>
  <path d="M55 23l6 -5v18m-6 0h12" fill="none" stroke="white" stroke-width="5"/>`);
export const options = [
  [['Cheeseburger','Sesame bun',burger(false)], ['Garden burger','Plain bun',burger(true)]],
  ['Small','Medium','Large'].map((name,i) => [name,'Fries',fries(i)]),
  ['Cola','Lemon soda','Coffee','Cola','Lemon soda','Cocoa'].map((name,i)=>[name,['Ice','Ice','Black','No ice','No ice','Milk'][i],drink(i)])
];
