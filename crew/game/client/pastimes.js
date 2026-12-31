// SPDX-License-Identifier: AGPL-3.0-only
// Original silent micro-shorts. No social account, remote media or tracking.
const clips = [
  ['#634bbb','#ffc793','🛸','🥒','The last pickle leaves Earth','beam'],
  ['#2f7c8f','#ffe297','🐟','🛹','A salmon misses the last bus','skate'],
  ['#cd595a','#ffd66e','🪩','🥦','Broccoli after the fridge door shuts','dance'],
  ['#233b69','#aabdf6','🌏','🍤','One small prawn for mankind','orbit'],
  ['#875b9b','#ffc5bf','🎩','🦆','A magician forgets the rabbit','beam'],
  ['#166f63','#f4dfa2','🍳','🛸','Unidentified frying object','orbit'],
  ['#a83d23','#ffa56e','🐌','🏎️','Snail wins the express lane','skate'],
  ['#4b3479','#bcaeff','🪩','🧻','Two-ply on the dance floor','dance']
];
const shuffle = list => {
  for (let i = list.length - 1; i; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
};

export function pastimes(panel) {
  let timer, clip = 0, best = 0, hearts = new Set();
  function clear() {
    clearTimeout(timer);
    panel.onpointerdown = panel.onpointerup = panel.onkeydown = null;
    panel.replaceChildren();
    panel.className = '';
  }
  function game(title, html) {
    clear();
    panel.innerHTML = `<div class="gameHead"><strong>${title}</strong><button class="small">All activities</button></div>${html}`;
    panel.querySelector('button').onclick = home;
  }
  function home() {
    clear();
    panel.innerHTML = `<h2>While you wait</h2><p>We’ll interrupt when your food arrives.</p>
      <div class="games">
        <button><i>📺</i>OddLoop<small>Swipe through weird clips</small></button>
        <button><i>🍟</i>Fry rush<small>${best ? 'Best score · ' + best : 'Tap the fries'}</small></button>
        <button><i>🃏</i>Tray pairs<small>Match three pairs</small></button>
      </div>`;
    [...panel.querySelectorAll('button')].forEach((b,i) => b.onclick = [feed,rush,pairs][i]);
  }
  function feed() {
    game('OddLoop', `<div class="film"><div class="stage"><i></i><i></i></div><strong></strong></div>
      <div class="swipe"><button aria-label="Previous clip">Prev</button><button aria-label="Like clip"></button><button aria-label="Next clip">Next</button></div>`);
    const film = panel.querySelector('.film');
    const [top,actor] = film.querySelectorAll('i');
    const [prev,heart,next] = panel.querySelectorAll('.swipe button');
    function paint(step) {
      clip = (clip + step + clips.length) % clips.length;
      const [from,to,a,b,title,motion] = clips[clip];
      film.style.background = 'linear-gradient(' + from + ',' + to + ')';
      film.dataset.motion = motion;
      top.textContent = a;
      actor.textContent = b;
      film.querySelector('strong').textContent = title;
      heart.setAttribute('aria-pressed', hearts.has(clip));
      heart.textContent = hearts.has(clip) ? '♥ Liked' : '♡ Like';
    }
    prev.onclick = () => paint(-1);
    next.onclick = () => paint(1);
    heart.onclick = () => { if (hearts.has(clip)) hearts.delete(clip); else hearts.add(clip); paint(0); };
    let y;
    film.onpointerdown = ev => { y = ev.clientY; film.setPointerCapture(ev.pointerId); };
    film.onpointerup = ev => { if (Math.abs(y-ev.clientY)>25) paint(Math.sign(y-ev.clientY)); };
    panel.onkeydown = ev => {
      if (['ArrowUp','ArrowDown'].includes(ev.key)) {
        ev.preventDefault();
        paint(ev.key === 'ArrowUp' ? -1 : 1);
      }
    };
    next.focus({preventScroll:true});
    paint(0);
  }
  function rush() {
    game('Fry rush', '<p>Tap the fries. Leave the onions.</p><div class="tiles"><button></button><button></button><button></button></div><p class="score" role="status"></p>');
    const keys = [...panel.querySelectorAll('.tiles button')];
    const score = panel.querySelector('.score');
    let round = 0, hits = 0;
    function wave() {
      if (++round > 10) {
        best = Math.max(best, hits);
        panel.querySelector('.tiles').innerHTML = '<button class="primary">Play again</button>';
        panel.querySelector('.primary').onclick = rush;
        score.textContent = hits + ' / 10 · Best ' + best;
        return;
      }
      const target = Math.floor(Math.random()*3);
      score.textContent = 'Round ' + round + ' / 10 · ' + hits + ' caught';
      keys.forEach((key,i) => {
        key.disabled = false;
        key.textContent = i === target ? '🍟' : '🧅';
        key.onclick = () => {
          if (i === target) hits++;
          keys.forEach(b => b.disabled = true);
          key.textContent = i === target ? '✓' : '✕';
          clearTimeout(timer);
          timer = setTimeout(wave,250);
        };
      });
      timer = setTimeout(wave,1550-round*65);
    }
    wave();
  }
  function pairs() {
    game('Tray pairs', '<p class="score">Flip two cards to find a pair.</p><div class="tiles pairs"></div>');
    const field = panel.querySelector('.tiles');
    let first, busy = false, found = 0, moves = 0;
    shuffle(['🍿','🥒','🍒','🍿','🥒','🍒']).forEach((v,i) => {
      const key = document.createElement('button');
      const hide = b => { b.textContent = '?'; b.setAttribute('aria-label','Card ' + (Number(b.dataset.card)+1)); };
      key.dataset.card = i;
      hide(key);
      field.append(key);
      key.onclick = () => {
        if (busy || key === first) return;
        key.textContent = v;
        key.removeAttribute('aria-label');
        if (!first) { first = key; return; }
        moves++;
        const a = first;
        first = null;
        if (a.textContent === v) {
          a.disabled = key.disabled = true;
          found++;
        } else {
          busy = true;
          timer = setTimeout(()=>{ hide(a); hide(key); busy = false; },650);
        }
        panel.querySelector('.score').textContent = found + ' / 3 pairs · ' + moves + (moves === 1 ? ' move' : ' moves');
        if (found === 3) {
          field.innerHTML = '<button class="primary">Play again</button>';
          field.firstChild.onclick = pairs;
        }
      };
    });
  }
  return { home, clear };
}
