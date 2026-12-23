import { LISTS, byId, cowboy, squint } from './films.js';
import { getState, getTown, castVote, host, tally, sample, connected, demo } from './store.js';

const app = document.getElementById('app'), $ = (s, el = app) => el.querySelector(s), $$ = (s, el = app) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAT = { acting: 'Best acting', directing: 'Best directing' };
const params = new URLSearchParams(location.hash.slice(1));
let poll;

function show(html, cls = '') {
  clearInterval(poll);
  app.className = cls;
  app.innerHTML = (demo ? '<div class="demo">Demo mode: votes stay in this browser.</div>' : '') + html;
  scrollTo(0, 0);
}
let toastTimer;
function toast(t) {
  const el = document.getElementById('toast'); el.textContent = t;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.textContent = '', 3500);
}
const poster = (f, cat, tag = 'div', attrs = '') => `<${tag} class="poster p-${f.palette}${f.title.length > 22 ? ' long' : ''}" ${attrs}>
  <svg viewBox="0 0 200 200" aria-hidden="true">${f.art}</svg>
  <span class="cap"><b>${esc(f.title)}</b><span>${cat === 'acting' ? `as ${esc(f.role)}, ` : ''}${f.year}</span></span></${tag}>`;
const day = d => new Date(d + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const message = (h, t) => show(`<div class="wrap stack"><h1>${h}</h1><p>${t}</p></div>`);
const errors = {
  unknown_host: ['That’s not the host key', 'Check the key that setup.sql printed and try the link again.'],
};
function fail(e) {
  const [h, t] = errors[e.message] || ['Can’t reach the ballot box', 'Check your connection and reload the page. If it keeps happening, tell the host.'];
  message(h, t);
}

/* ---------- voter ---------- */
// This browser's ballot. It's what limits each phone to one vote.
const TOKEN = demo ? 'clint-demo-token' : 'clint-token';
const token = {
  get() { try { return localStorage.getItem(TOKEN); } catch { return null; } },
  make() { const t = this.get() || [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(TOKEN, t); } catch {} return t; },
};
const base = location.origin + location.pathname;
const invite = d => `*A FISTFUL OF BALLOTS*\nTwo votes for Clint Eastwood: his best acting and his best directing.${d ? ` Vote by ${day(d)}.` : ''}\nCast yours, then pass it on to anyone with an opinion.\n${base}`;
const share = d => `<div class="row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(invite(d))}">Share on WhatsApp</a><button class="btn line" id="copy">Copy the invite</button></div>`;
const wireCopy = d => $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(invite(d)); toast('Invite copied'); } catch { prompt('Copy this invite:', invite(d)); } };

async function town() {
  const t = token.get();
  if (t) try { const s = await getState(t); return s.revealed ? doors(s.ballots) : done(t, s); }
    catch (e) { if (e.message !== 'unknown_voter') throw e; }
  const s = await getTown();
  if (s.revealed) return doors(s.ballots);
  titles(s, ballot);
}

function titles(s, next) {
  show(`<section class="titles"><div class="sun"></div><div class="rider">${cowboy}</div>
    <button class="link corner">Skip titles</button>
    <div class="card"><small>In honor of</small><h1>Clint Eastwood</h1><small>Actor. Director. Squinter.</small></div>
    <div class="card"><small>Starring</small><h1>You</h1><small>as The Voter With No Name</small></div>
    <div class="card"><h1>A Fistful of Ballots</h1><small>Two votes: his best acting and his best directing.${s.deadline ? `<br>Vote by ${day(s.deadline)}.` : ''}</small><button class="btn dark">Choose your films</button></div></section>`);
  const cards = $$('.card'); let i = -1, t;
  const go = n => { clearTimeout(t); i = n; cards.forEach((c, k) => c.classList.toggle('on', k === i));
    if (i < 2) t = setTimeout(() => go(i + 1), 2600); else { $('.corner').hidden = true; $('.card .btn').focus({ preventScroll: true }); } };
  $('.titles').onclick = () => i < 2 && go(i + 1);
  $('.corner').onclick = e => { e.stopPropagation(); go(2); };
  $('.card .btn').onclick = e => { e.stopPropagation(); next(); };
  go(calm ? 2 : 0);
}

function ballot() {
  const v = { name: '', acting: null, directing: null, moment: '' };
  const wall = cat => {
    const decades = [...new Set(LISTS[cat].map(f => Math.floor(f.year / 10) * 10))];
    show(`<div class="wrap"><h1>${CAT[cat]}</h1><p style="margin-top:1rem">${cat === 'acting'
      ? 'Which performance is the one? Anyone can have directed it.'
      : 'Which film did he direct best? He doesn’t have to be in it.'}</p>
      ${decades.map(d => `<h2 class="decade">${d}s</h2><div class="wall">${LISTS[cat].filter(f => Math.floor(f.year / 10) * 10 === d)
        .map(f => poster(f, cat, 'button', `type="button" data-id="${f.id}" aria-pressed="${v[cat] === f.id}"`)).join('')}</div>`).join('')}</div>
      <div class="bar"><div class="row"><div aria-live="polite"><span>${CAT[cat]}</span><strong id="pick"></strong></div>
      <div class="row" style="flex-wrap:nowrap">${cat === 'directing' ? '<button class="link" id="back">Back</button>' : ''}<button class="btn" id="next"></button></div></div></div>`);
    const paint = () => { $('#pick').textContent = v[cat] ? byId[v[cat]].title : 'Pick one film'; $('#next').disabled = !v[cat];
      $$('button.poster').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === v[cat])); };
    $('#next').textContent = cat === 'acting' ? 'Next: directing' : 'Next: review';
    $$('button.poster').forEach(b => b.onclick = () => { v[cat] = b.dataset.id; paint(); });
    $('#next').onclick = () => cat === 'acting' ? wall('directing') : review();
    if ($('#back')) $('#back').onclick = () => wall('acting');
    paint();
  };
  const review = () => {
    show(`<div class="wrap review"><div class="pair">${['acting', 'directing'].map(c => `<div><h3>${CAT[c]}</h3>${poster(byId[v[c]], c)}<button class="link" data-c="${c}">Change</button></div>`).join('')}</div>
      <form class="stack"><h2><label for="m" style="font-weight:400">It made my day when…</label></h2>
      <p>Finish the line with your favorite Clint moment. Everyone’s lines and picks roll in the end credits.</p>
      <textarea id="m" maxlength="240" placeholder="…he counted to three.">${esc(v.moment)}</textarea>
      <label>Your name for the credits (other voters will see it)<input id="n" maxlength="40" required autocomplete="name" value="${esc(v.name)}"></label>
      <p>One ballot each. Once you cast it, it’s final.</p>
      <p class="err" role="alert"></p><button class="btn">Cast my ballot</button></form></div>`);
    $$('[data-c]').forEach(b => b.onclick = () => wall(b.dataset.c));
    $('#m').oninput = e => v.moment = e.target.value;
    $('#n').oninput = e => v.name = e.target.value;
    $('form').onsubmit = async e => {
      e.preventDefault(); if (!v.name.trim()) { $('.err').textContent = 'Add your name so we know who to credit.'; return $('#n').focus(); }
      const btn = $('form .btn'); btn.disabled = true; btn.textContent = 'Casting…';
      try { await castVote(token.make(), { ...v, name: v.name.trim().replace(/\s+/g, ' '), moment: v.moment.trim().replace(/^(…|\.{3})\s*/, '') }); await town(); }
      catch (err) {
        if (['already_voted', 'closed'].includes(err.message)) return town().catch(fail);
        btn.disabled = false; btn.textContent = 'Cast my ballot'; $('.err').textContent = err.message === 'name_taken' ? 'Someone with that name has already voted. Add an initial so we can tell you apart.'
          : 'Your ballot didn’t go through. Check your connection and try again.';
        if (err.message === 'name_taken') $('#n').focus();
      }
    };
  };
  wall('acting');
}

function done(t, s) {
  show(`<div class="wrap stack"><h1>Your ballot is in, ${esc(s.name)}</h1>
    <p>Results stay sealed until the host calls the premiere. Open this same link on this phone or computer to watch the standoff.</p>
    <div class="review" style="margin-top:2.2rem"><div><div class="pair">${['acting', 'directing'].map(c => byId[s.mine[c]] ? `<div><h3>${CAT[c]}</h3>${poster(byId[s.mine[c]], c)}</div>` : '').join('')}</div>
    ${s.mine.moment ? `<p style="margin-top:1.4rem">It made my day when ${esc(s.mine.moment)}</p>` : ''}</div>
    <div class="stack"><h2>For a Few Votes More</h2><p>Know someone with an opinion on Clint? Pass it on.</p>${share(s.deadline)}
    <h3 style="margin-top:2rem">${plural(s.roster.length)} so far</h3><ul class="roster">${s.roster.map(n => `<li><span>${esc(n)}</span></li>`).join('')}</ul></div></div></div>`);
  wireCopy(s.deadline);
  poll = setInterval(async () => { try { const n = await getState(t);
    if (n.revealed) doors(n.ballots); else if (JSON.stringify(n.roster) !== JSON.stringify(s.roster)) done(t, n); } catch {} }, 20000);
}

/* ---------- standoff ---------- */
let ac;
const sound = {
  on() { try { ac ??= new AudioContext(); ac.resume(); } catch {} },
  note(f, dur, type = 'triangle', vol = .18, end = f) {
    if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(ac.destination); o.start(); o.stop(t + dur);
  },
  tick() { this.note(1900, .05, 'square', .05); },
  twang(i) { const f = [110, 130.8, 98, 146.8][i % 4]; this.note(f, 1.4, 'sawtooth', .09, f * .985); this.note(f * 2, .9, 'triangle', .08); },
  bang() { this.note(150, .9, 'sawtooth', .35, 30); this.note(70, 1.4, 'sine', .4, 28); },
  bell() { [523, 659, 784].forEach(f => this.note(f, 2.4, 'sine', .1)); },
};
const plural = n => `${n} vote${n === 1 ? '' : 's'}`;

function doors(ballots, back) {
  if (!ballots.length) return message('Nobody drew', 'The premiere was called before anyone voted. Ask the host to seal the results and open the ballot again.');
  show(`<section class="stage cut-red"><div class="big"><h1>The Good, the Bad and the Ballot</h1><p>${plural(ballots.length)} in each category. Two winners. Turn the sound up.</p><p><button class="btn dark">Start the standoff</button></p></div></section>`);
  $('.btn').onclick = () => { sound.on(); standoff(ballots, back); };
}

async function standoff(ballots, back) {
  let live = true, wake; const T = {};
  const sleep = ms => new Promise((ok, no) => { if (!live) return no(T); const t = setTimeout(ok, ms); wake = () => { clearTimeout(t); no(T); }; });
  const scene = (html, cls = '') => { show(`<section class="stage ${cls}">${html}<button class="link corner">Skip to the credits</button></section>`);
    $('.corner').onclick = () => { live = false; wake?.(); credits(ballots, back); }; };
  try {
    for (const cat of ['acting', 'directing']) {
      const { finalists, winners, rows } = tally(ballots, cat);
      if (!rows.length) continue;
      sound.twang(0);
      scene(`<div class="big"><h1>${CAT[cat]}</h1></div>`, 'cut-ink'); await sleep(2400);
      if (rows.length > 1) {
        // Finalists line up in film order, so position doesn't give the winner away.
        const line = [...finalists].sort((a, b) => a.film.year - b.film.year || a.film.title.localeCompare(b.film.title));
        const lineup = () => scene(`<div class="duel">${line.map(x => poster(x.film, cat, 'div', `data-id="${x.film.id}"`)).join('')}</div>`);
        lineup(); sound.twang(1); await sleep(3200);
        if (!calm) {
          // Close-ups get faster, but never quicker than 3 cuts a second (photosensitivity).
          const cuts = [2200, 1900, 1600, 1300, 1000, 800, 650, 520, 440, 380, 360, 360, 360];
          for (let i = 0; i < cuts.length; i++) {
            const f = line[i % line.length].film;
            scene(i % 2 ? `<div class="close p-${f.palette}">${squint}</div>` : `<div class="close">${poster(f, cat)}</div>`);
            i < 6 ? sound.twang(i) : sound.tick(); await sleep(cuts[i]);
          }
        }
        lineup(); await sleep(1500); sound.bang();
        $$('.duel .poster').forEach(p => p.classList.toggle('down', !winners.some(w => w.film.id === p.dataset.id)));
        await sleep(calm ? 400 : 1500);
      }
      sound.bell();
      scene(`<div class="win"><h2>${winners.length > 1 ? 'Dead heat' : esc(winners[0].film.title)}</h2>
        <div class="wins">${winners.map(w => poster(w.film, cat)).join('')}</div>
        <p>${CAT[cat]}, ${rows.length === 1 ? 'unanimous' : `with ${plural(winners[0].votes)}${winners.length > 1 ? ' each' : ''}`}</p><button class="btn dark">${cat === 'acting' ? 'Next: best directing' : 'Roll the credits'}</button></div>`);
      await new Promise((ok, no) => { $('.win .btn').onclick = ok; wake = () => no(T); });
    }
    credits(ballots, back);
  } catch (e) { if (e !== T) throw e; }
}

function credits(ballots, back) {
  const res = { acting: tally(ballots, 'acting'), directing: tally(ballots, 'directing') };
  const title = id => esc(byId[id]?.title || 'a film lost to history');
  const quoted = ballots.filter(b => b.moment), quiet = ballots.filter(b => !b.moment);
  const bill = [...new Set(['acting', 'directing'].flatMap(c => res[c].winners.map(w => w.film.title)))];
  show(`<section class="credits"><h2>It made my day when…</h2>
    ${quoted.map(b => `<blockquote><p>${esc(b.moment)}</p><strong>${esc(b.name)}</strong><br>Acting: ${title(b.acting)}<br>Directing: ${title(b.directing)}</blockquote>`).join('')}
    ${quiet.length ? `<blockquote><p>Said nothing, squinted</p>${quiet.map(b => `<strong>${esc(b.name)}</strong><br>Acting: ${title(b.acting)}<br>Directing: ${title(b.directing)}`).join('<br><br>')}</blockquote>` : ''}
    <h2 style="margin-bottom:1rem">Now showing at movie night</h2><p style="margin:auto">${bill.map(esc).join(' and ')}</p>
    <div class="pair">${['acting', 'directing'].map(c => res[c].winners[0] ? `<div><h3>${CAT[c]}</h3>${res[c].winners.map(w => poster(w.film, c)).join('<br>')}</div>` : '').join('')}</div>
    ${['acting', 'directing'].map(c => `<table class="count"><caption>${CAT[c]}</caption>${res[c].rows.map(x => `<tr><td>${esc(x.film.title)}</td><td>${x.votes}</td></tr>`).join('')}</table>`).join('')}
    <h2 style="margin:12vh 0 2rem">Thanks, Clint.</h2><button class="btn" id="again">Watch the standoff again</button>${back ? ' <button class="btn line" id="home">Back to the host page</button>' : ''}</section>`, 'night');
  $('#again').onclick = () => { sound.on(); standoff(ballots, back); };
  if (back) $('#home').onclick = back;
  if (calm) return;
  let y = 0, last, rolling = true; const el = $('.credits');
  const stop = () => rolling = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, stop, { once: true, passive: true }));
  requestAnimationFrame(function roll(t) {
    if (!rolling || !el.isConnected) return;
    y += Math.min(60, t - (last ?? t)) * .055; last = t; scrollTo(0, y);
    if (y < document.documentElement.scrollHeight - innerHeight) requestAnimationFrame(roll);
  });
}

/* ---------- host ---------- */
async function hostPage(key, state) {
  const s = state || await host(key), n = s.voters.length;
  const run = async (a, v) => { try { hostPage(key, await host(key, a, v)); } catch { toast('That didn’t save. Check your connection and try again.'); } };
  const stale = n && !s.voters[0].acting, y = $('.host') ? scrollY : 0;
  const pick = (v, c) => esc(byId[v[c]]?.title || 'Unknown film');
  const table = c => `<table class="count"><caption>${CAT[c]}</caption>${tally(s.voters, c).rows.map(x => `<tr><td>${esc(x.film.title)}</td><td>${x.votes}</td></tr>`).join('')}</table>`;
  show(`<div class="wrap"><h1>Host’s saddlebag</h1>
    <p style="margin-top:1rem">Only this page shows results before the premiere. Keep its address to yourself, and share the invite below instead.</p>
    <div class="host"><div><section class="stack"><h2>Send the invite</h2><p>One link for everyone. Anyone who gets it can vote and forward it.</p>${share(s.deadline)}
      <label>Voting deadline (shown to voters, doesn’t lock the ballot)<input type="date" id="deadline" value="${esc(s.deadline || '')}"></label></section>
      <section class="stack"><h2>${n ? `${plural(n)} so far` : 'No votes yet'}</h2>${stale ? '<p class="err">To see picks here, run the updated setup.sql in Supabase.</p>' : n ? `<p>Updates by itself every 15 seconds.</p>${table('acting')}${table('directing')}<h3>Who picked what</h3>` : ''}${n ? `<ul class="roster">${s.voters.map((v, i) => `<li><span><strong>${esc(v.name)}</strong>${stale ? '' : `<br>Acting: ${pick(v, 'acting')}<br>Directing: ${pick(v, 'directing')}${v.moment ? `<br>“It made my day when ${esc(v.moment)}”` : ''}`}</span><button class="link" data-rm="${i}" aria-label="Remove ${esc(v.name)}’s ballot">Remove</button></li>`).join('')}</ul><p>Removing a ballot lets that person vote again.</p>` : '<p>Voters appear here once they cast a ballot.</p>'}<button class="btn small line" id="refresh">Refresh</button></section></div>
    <div><section class="stack"><h2>For a Few Votes More</h2><p>A poster for the group chat when votes slow down.</p><canvas width="900" height="1200" role="img" aria-label="Wanted poster asking for more voters"></canvas><button class="btn dark" id="save">Download the poster</button></section>
      <section class="stack"><h2>The premiere</h2>${s.revealed
        ? '<p>The results are open. The link now plays the standoff for everyone.</p><div class="row"><button class="btn line" id="seal">Seal the results again</button></div>'
        : `<p>This closes voting and turns the link into the standoff. Do it when you’re all together.</p><div class="row"><button class="btn" id="reveal" ${n ? '' : 'disabled'}>Call the premiere</button></div>`}
        <button class="link" id="rehearse">Rehearse the standoff with made-up votes</button></section></div></div></div>`);
  scrollTo(0, y);
  const page = $('.host');
  poll = setInterval(async () => { try { const m = await host(key);
    if (page.isConnected && document.activeElement !== $('#deadline') && JSON.stringify(m) !== JSON.stringify(s)) hostPage(key, m); } catch {} }, 15000);
  wireCopy(s.deadline);
  $$('[data-rm]').forEach(b => b.onclick = () => { const v = s.voters[b.dataset.rm]; if (confirm(`Delete ${v.name}’s ballot? This can’t be undone, but they can vote again.`)) run('remove', v.token); });
  $('#deadline').onchange = e => run('deadline', e.target.value);
  $('#refresh').onclick = () => run('state', null);
  if ($('#reveal')) $('#reveal').onclick = () => { if (confirm(`Close voting with ${plural(n)} and open the results to everyone?`)) run('reveal', 'true'); };
  if ($('#seal')) $('#seal').onclick = () => run('reveal', 'false');
  $('#rehearse').onclick = () => doors(sample(), () => hostPage(key).catch(fail));
  const cv = $('canvas'); await wanted(cv, n, s.deadline);
  if (cv.isConnected) $('#save').onclick = () => cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'wanted.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
}

async function wanted(cv, n, deadline) {
  try { await Promise.all([document.fonts.load('80px Ultra'), document.fonts.load('700 40px "Archivo Narrow"')]); } catch {}
  const x = cv.getContext('2d'), ink = '#17100c';
  x.fillStyle = '#dcc18d'; x.fillRect(0, 0, 900, 1200); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(34, 34, 832, 1132);
  x.textAlign = 'center'; x.fillStyle = ink;
  const show = (t, y, size, max = 760) => { do x.font = `${size}px Ultra, serif`; while (x.measureText(t).width > max && (size -= 2) > 14); x.fillText(t, 450, y); };
  const text = (t, y, size) => { do x.font = `700 ${size}px "Archivo Narrow", sans-serif`; while (x.measureText(t).width > 760 && (size -= 2) > 14); x.fillText(t, 450, y); };
  show('WANTED', 210, 190); text('Anyone with an opinion on Clint Eastwood', 275, 42);
  x.fillStyle = '#c5301b'; x.fillRect(90, 315, 720, 555); x.fillStyle = '#f2e0b9';
  if (n) { show(String(n), 660, 300, 660); show(n === 1 ? 'vote so far' : 'votes so far', 790, 80, 660); }
  else { show('Two votes', 565, 110, 660); show('each', 700, 110, 660); }
  x.fillStyle = ink; show('For a Few Votes More', 965, 62); text(deadline ? `Vote by ${day(deadline)}` : 'Best acting. Best directing.', 1035, 44);
  text(base.replace(/^https?:\/\//, '').replace(/\/$/, ''), 1110, 40);
}

/* ---------- start ---------- */
addEventListener('hashchange', () => location.reload());
if (!connected && !demo) message('The town isn’t open yet', 'The host still needs to connect the ballot box. Come back soon.');
else if (params.get('host')) hostPage(params.get('host')).catch(fail);
else town().catch(fail);
