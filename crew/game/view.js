// SPDX-License-Identifier: AGPL-3.0-only
import { bindManager, previewLink } from './client/manager.js';
import { bindSession } from './client/session.js';
import { bindDrawing } from './client/drawing.js';
import { bindPeople } from './client/people.js';
import { bindSoloPlanner } from './client/solo-planner.js';
import { bindSocial } from './client/social.js';
import { bindViewport } from './client/viewport.js';
import { bindPointer } from './client/pointer.js';
import { bindStockroom } from './client/stockroom.js';
import { bindOrders } from './client/orders.js';
import { bindKitchen } from './client/kitchen.js';
import { bindQueue } from './client/queue.js';
import { bindJobs } from './client/jobs.js';
import { bindTimeCard } from './client/time-card.js';
import { bindCrewControls } from './client/crew-controls.js';
import { bindKeyboard } from './client/keyboard.js';
import { bindSoloControls } from './client/solo-controls.js';
import { bindCrewStart } from './client/crew-start.js';
import { multiplayer } from './client/dom.js';

const practiceRoles = document.getElementById('practiceRoles');
if (practiceRoles && !previewLink && !/^\/solo\/?$/.test(location.pathname)) {
  practiceRoles.showModal();
  document.getElementById('chooseStaff').onclick = () => practiceRoles.close();
}

bindSession();
bindDrawing();
bindPeople();
if (!multiplayer) bindSoloPlanner();
bindSocial();
bindViewport();
bindPointer();
bindStockroom();
bindOrders();
bindKitchen();
bindQueue();
bindJobs();
bindTimeCard();
if (multiplayer) bindCrewControls();
bindKeyboard();
bindManager();
if (!multiplayer) bindSoloControls();
if (multiplayer) bindCrewStart();
