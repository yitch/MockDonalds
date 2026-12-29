// SPDX-License-Identifier: AGPL-3.0-only
// Original small-format illustrations for the office stationery.
const drawing = (width, height, body) => `<svg aria-hidden="true" viewBox="0 0 ${width} ${height}" fill="none" stroke="#382724" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const invitation = drawing(230, 165, `
  <ellipse cx="113" cy="148" rx="89" ry="9" stroke="none" fill="#e5b65f"/>
  <g fill="#ffd353"><path d="M22 28l4 11 11 4-11 4-4 12-4-12-11-4 11-4zM199 7l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>
  <path d="M37 74l79-54 79 54v68H37z" fill="#c75432"/>
  <g transform="rotate(-8 111 86)">
    <rect x="54" y="21" width="119" height="101" rx="5" fill="#fffdf0"/>
    <path d="M68 39h90M68 47h48" stroke="#dca460" stroke-width="4"/>
    <circle cx="144" cy="67" r="23" fill="#1c6358" stroke-width="3"/>
    <path d="M144 51l4 10 11 1-8 8 2 11-9-6-10 6 3-11-9-8 12-1z" stroke="#ffeb93" fill="#ffce48"/>
    <path d="M70 57h34m-34 9h21" stroke="#b99e7b"/>
  </g>
  <path d="M37 73l79 37 79-37v66q0 6-6 6H43q-6 0-6-6z" fill="#ffbe3a"/>
  <path d="M39 142l65-43q12-8 24 0l65 43" fill="#ffdb71"/>
  <path d="M37 73v65q0 7 7 7h144q7 0 7-7V73" stroke-width="3.5"/>
  <g transform="rotate(-26 130 110)">
    <path d="M118 103h79v17h-10v-7h-8v8h-10v-9h-51z" fill="#ffbf20"/>
    <circle cx="108" cy="108" r="21" fill="#ffcf37"/><circle cx="101" cy="108" r="6" fill="#fff9db"/>
    <path d="M96 94q12-7 21 0m16 12h59" stroke="#fff1a2" stroke-width="3"/>
  </g>
  <path d="M33 14v9m-4-5h8m170 27v14m-7-7h14" stroke="#b94227" stroke-width="4"/>`);

export function worker(index) {
  const skin = ['#f3bb87', '#985232', '#e49b66'][index];
  return drawing(46, 46, `
    <circle cx="23" cy="23" r="22" fill="#fff0bb" stroke="none"/>
    <path d="M7 44q1-13 16-13t16 13" fill="#264b46"/>
    <path d="M17 34l6 7 6-7" fill="#ffc631"/>
    <rect x="10" y="8" width="26" height="26" rx="11" fill="${skin}"/>
    <path d="M10 24Q4 8 21 6q18 0 15 18l-5-8-17 1z" fill="#513027"/>
    <path d="M17 21v2m12-2v2m-9 5q3 3 6 0"/>
    <path d="M9 13Q10 2 23 2t14 11v3H9Z" fill="#ffc032"/>
    <path d="M10 13h28l3 4H13z" fill="#f78c2c"/>
    <path d="M21 8h4" stroke="#fff6c6"/>`);
}

export function product(i) {
  if (!i) return drawing(58, 58, `
    <g fill="#ffcf45"><path d="M11 34L5 12l7-2 6 19-2-23 8-1 2 19 2-21 7 1 1 21 6-16 7 2-5 23Z"/>
    <path d="M21 36L15 16l7-2 5 14 5-17 7 2-5 24z"/></g>
    <path d="M7 23q22 11 44 0l-6 29H14z" fill="#c9402c"/>
    <path d="M22 41l4 4 10-10" stroke="#fff6c5" stroke-width="4"/>`);
  return drawing(58, 58, `
    <path d="M30 17l5-12h11" stroke="#313d3b" stroke-width="5"/>
    <path d="M9 17h40l-6 36H15z" fill="${i === 1 ? '#a13d29' : '#6e9a44'}"/>
    <path d="M12 11h34l4 5v4H8v-4z" fill="white"/>
    <path d="M13 26l32 14-1 7-30-13z" fill="#ffda4e" stroke="none"/>
    <circle cx="29" cy="36" r="10" fill="#fff2ab"/>
    <path d="${i === 1 ? 'M31 29l-7 8h7l-4 6' : 'M21 36h16m-8-8v16m-6-14 12 12'}" stroke="#ae5528"/>`);
}

export function truck(load) {
  return drawing(180, 58, `
    <rect x="5" y="5" width="121" height="39" rx="3" fill="#fff5cd"/>
    ${Array.from({ length: 6 }, (_, i) => `<rect x="${10+19*i}" y="11" width="16" height="25" rx="2" fill="${i < load ? '#f9b235' : '#e7dcc2'}" stroke-width="1.4"/>`).join('')}
    <path d="M126 16h29l14 15v13h-43z" fill="#b53526"/>
    <path d="M136 20h17l8 10h-25z" fill="#bae1d8"/>
    <path d="M5 44h170" stroke-width="5"/>
    <g fill="#fff9e5" stroke-width="5"><circle cx="28" cy="46" r="8"/><circle cx="145" cy="46" r="8"/></g>`);
}
