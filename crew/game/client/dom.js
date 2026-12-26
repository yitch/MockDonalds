// SPDX-License-Identifier: AGPL-3.0-only
const $ = id => document.getElementById(id);

const c = $('map').getContext('2d');

const multiplayer = !!$('lobby');

export { $, c, multiplayer };
