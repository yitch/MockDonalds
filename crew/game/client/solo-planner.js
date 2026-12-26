// SPDX-License-Identifier: AGPL-3.0-only
import { $ } from './dom.js';
import { peopleBook, showPeople } from './people.js';
import { runtime } from './state.js';
import { E } from '../engine.js';

let localReady = false;

let localBusy = false;

let planEpoch = 0;

const intents = ['t1', 't2', 't3', 't4', 'quick', 'linger', 'tidy'];

function planStatus() {
  $('localPlans').hidden = false;
  $('localPlans').textContent = localReady ? 'On-device AI on' : 'On-device AI off';
  $('planningInfo').textContent = localReady ? 'Your browser helps regulars plan their next visit.' : 'Regulars plan from memories of this restaurant day.';
}

async function thinkLocally() {
  if (!localReady || localBusy || runtime.s.done || document.hidden) return;
  const i = runtime.s.people.findIndex(a => a.next != null && !a.decided && a.memory.length && a.next - runtime.s.t > 3);
  if (i < 0) return;
  const a = runtime.s.people[i],
    epoch = planEpoch;
  const source = a.memory.at(-1);
  a.decided = true;
  localBusy = true;
  let model;
  try {
    const signal = AbortSignal.timeout(8000);
    const facts = E.recall(a, runtime.s.t, ['spill', 'clean', 'tip', 'welcome', 'wave', 'full']).slice(0, 5).map(e => e.text);
    const prompt = 'You are a returning diner in a family-friendly restaurant game. ' + E.regulars[i].trait + '. Memories ordered by relevance: ' + JSON.stringify(facts) + '. Reflect on one memory and decide what to do next visit. Pick t1 through t4 to prefer a particular table, quick to wait less, linger to stay longer, or tidy to return your tray. Give a first-person reason in 12 words or fewer, consistent with the memories. Return JSON.';
    model = await LanguageModel.create({
      signal
    });
    const raw = await model.prompt(prompt, {
      signal,
      responseConstraint: {
        type: 'object',
        properties: {
          intent: {
            type: 'string',
            enum: intents
          },
          reason: {
            type: 'string'
          }
        },
        required: ['intent', 'reason'],
        additionalProperties: false
      }
    });
    const result = JSON.parse(raw);
    if (epoch !== planEpoch || !localReady || a !== runtime.s.people[i] || a.memory.at(-1) !== source || a.next == null || runtime.s.done || signal.aborted) return;
    if (!intents.includes(result?.intent) || typeof result.reason !== 'string' || !result.reason.trim() || result.reason.length > 120) return;
    a.strategy = result.intent;
    a.insight = result.reason.trim();
    if (peopleBook.open) showPeople();
  } catch {
    if (epoch === planEpoch) {
      localReady = false;
      planStatus();
    }
  } finally {
    model?.destroy();
    localBusy = false;
  }
}

async function checkLocal() {
  try {
    if (typeof LanguageModel !== 'undefined' && (await LanguageModel.availability()) === 'available') {
      localReady = true;
      planStatus();
      thinkLocally();
    }
  } catch {}
}

export function bindSoloPlanner() {
  $('localPlans').onclick = () => {
    localReady = !localReady;
    planEpoch++;
    if (!localReady) for (const a of runtime.s.people) {
      a.insight = null;
      a.strategy = null;
    }
    planStatus();
    thinkLocally();
    if (peopleBook.open) showPeople();
  };
  checkLocal();
}

export { thinkLocally };
