// SPDX-License-Identifier: AGPL-3.0-only
import { sizes } from './stations.js';

function recipe(j) {
  const v = j.variant || 0,
    hot = j.type === 'hot',
    iced = j.type === 'cold';
  const step = (label, choices = [label], field) => ({
    label,
    choices,
    field
  });
  const timer = (label, stop, ms) => ({
    label,
    stop,
    ms: Math.round(ms * (1 - .07 * (j.level || 0))),
    choices: [label]
  });
  const shelf = step('Place on shelf');
  if (j.type === 'pack') {
    // Stable choice indices let a second player deliver food while packing is open.
    const choices = j.parts.map(p => (p.extra ? 'Add ' : 'Pull ') + p.name);
    const available = j.parts.findIndex(p => p.state === 'ready');
    const steps = j.parts.map((p, i) => step(i < (j.prep?.index || 0) ? 'Packed' : available < 0 ? 'Waiting for food' : choices[available], choices));
    return {
      name: 'Pack #' + j.orderId + (j.table ? ' · Table ' + j.table : j.live ? ' · Pickup' : ''),
      steps: [...steps, step('Hand over order')]
    };
  }
  if (hot || iced) {
    const bases = hot ? ['Coffee', 'Cocoa'] : ['Cola', 'Lemon soda'];
    const base = bases[v % 2],
      milk = hot && (v % 2 === 1 || v % 3 !== 2),
      ice = v % 3 !== 1;
    return {
      name: hot ? base + (milk ? ' with milk' : ' · black') : base + (ice ? ' · ice' : ' · no ice'),
      steps: [step(hot ? 'Paper cup' : 'Cold cup', ['Paper cup', 'Cold cup']), ...(iced ? [step(ice ? 'Add ice' : 'No ice', ['Add ice', 'No ice'], 'ice')] : []), step(base, bases, 'drink'), timer(hot ? 'Start brewing' : 'Start pouring', hot ? 'Stop brewing' : 'Stop pouring', hot ? 5400 : 4400), ...(milk ? [step('Add milk')] : []), step('Take lid'), step('Fit lid'), ...(iced ? [step('Add straw')] : []), shelf]
    };
  }
  if (j.type === 'fries') {
    const size = sizes[v % 3];
    return {
      name: size + ' fries',
      size,
      steps: [step('Load basket'), timer('Lower basket', 'Lift basket', 5900), step('Drain fries'), step('Salt'), step(size + ' box', sizes.map(k => k + ' box'), 'size'), step('Fill box'), shelf]
    };
  }
  const toppings = v % 2 ? ['Lettuce', 'Tomato'] : ['Cheese', 'Pickles'],
    bun = v % 2 ? 'Plain bun' : 'Sesame bun';
  return {
    name: (v % 2 ? 'Garden burger' : 'Cheeseburger') + ' · ' + bun.toLowerCase(),
    bun,
    steps: [timer('Grill patty', 'Flip patty', 4900), timer('Sear second side', 'Take off grill', 3900), step(bun, ['Sesame bun', 'Plain bun']), ...['Patty', ...toppings].map(t => step(t, ['Patty', 'Cheese', 'Pickles', 'Lettuce', 'Tomato', 'Top bun'])), ...(j.sauce ? [step('House sauce')] : []), step('Top bun', ['Patty', 'Cheese', 'Pickles', 'Lettuce', 'Tomato', 'Top bun']), shelf]
  };
}

export { recipe };
