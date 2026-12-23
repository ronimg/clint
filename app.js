import { LISTS, byId, cowboy, squint } from './films.js';
import { getState, castVote, host, tally, sample, connected, demo } from './store.js';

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
  unknown_voter: ['No such stranger', 'This link isn’t on the list. Ask whoever sent it for a fresh one.'],
  unknown_host: ['That’s not the host key', 'Check the key that setup.sql printed and try the link again.'],
};
function fail(e) {
  const [h, t] = errors[e.message] || ['Can’t reach the ballot box', 'Check your connection and reload the page. If it keeps happening, tell the host.'];
  message(h, t);
}

/* ---------- voter ---------- */
async function voter(token) {
  const s = await getState(token);
  if (s.revealed) return doors(s.ballots);
  if (s.mine) return done(token, s);
  titles(s, () => ballot(token, s));
}

function titles(s, next) {
  show(`<section class="titles"><div class="sun"></div><div class="rider">${cowboy}</div>
    <button class="link corner">Skip titles</button>
    <div class="card"><small>In honor of</small><h1>Clint Eastwood</h1><small>Actor. Director. Squinter.</small></div>
    <div class="card"><small>Starring</small><h1>${esc(s.name)}</h1><small>as The Voter With No Name</small></div>
    <div class="card"><h1>A Fistful of Ballots</h1><small>Two votes: his best acting and his best directing.${s.deadline ? `<br>Vote by ${day(s.deadline)}.` : ''}</small><button class="btn dark">Choose your films</button></div></section>`);
  const cards = $$('.card'); let i = -1, t;
  const go = n => { clearTimeout(t); i = n; cards.forEach((c, k) => c.classList.toggle('on', k === i));
    if (i < 2) t = setTimeout(() => go(i + 1), 2600); else { $('.corner').hidden = true; $('.card .btn').focus({ preventScroll: true }); } };
  $('.titles').onclick = () => i < 2 && go(i + 1);
  $('.corner').onclick = e => { e.stopPropagation(); go(2); };
  $('.card .btn').onclick = e => { e.stopPropagation(); next(); };
  go(calm ? 2 : 0);
}

function ballot(token, s) {
  const v = { acting: null, directing: null, moment: '' };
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
      <p>Once you cast it, your ballot is final.</p>
      <p class="err" role="alert"></p><button class="btn">Cast my ballot</button></form></div>`);
    $$('[data-c]').forEach(b => b.onclick = () => wall(b.dataset.c));
    $('#m').oninput = e => v.moment = e.target.value;
    $('form').onsubmit = async e => {
      e.preventDefault(); const btn = $('form .btn'); btn.disabled = true; btn.textContent = 'Casting…';
      try { await castVote(token, { ...v, moment: v.moment.trim().replace(/^(…|\.{3})\s*/, '') }); await voter(token); }
      catch (err) {
        if (['already_voted', 'closed'].includes(err.message)) return voter(token).catch(fail);
        btn.disabled = false; btn.textContent = 'Cast my ballot'; $('.err').textContent = 'Your ballot didn’t go through. Check your connection and try again.';
      }
    };
  };
  wall('acting');
}

function done(token, s) {
  const out = s.roster.filter(r => !r.voted);
  show(`<div class="wrap stack"><h1>Your ballot is in, ${esc(s.name)}</h1>
    <p>${out.length ? 'Results stay sealed until the host calls the premiere.' : 'Everyone has voted. Now the host calls the premiere.'} Keep this link: it’s your ticket to the standoff.</p>
    <div class="review" style="margin-top:2.2rem"><div><div class="pair">${['acting', 'directing'].map(c => byId[s.mine[c]] ? `<div><h3>${CAT[c]}</h3>${poster(byId[s.mine[c]], c)}</div>` : '').join('')}</div>
    ${s.mine.moment ? `<p style="margin-top:1.4rem">It made my day when ${esc(s.mine.moment)}</p>` : ''}</div>
    <div><h2 style="margin-bottom:1rem">For a Few Votes More</h2>${roster(s.roster)}</div></div></div>`);
  poll = setInterval(async () => { try { const n = await getState(token);
    if (n.revealed) doors(n.ballots); else if (JSON.stringify(n.roster) !== JSON.stringify(s.roster)) done(token, n); } catch {} }, 20000);
}
const roster = r => `<ul class="roster">${r.map(x => `<li><span>${esc(x.name)}</span><strong>${x.voted ? 'Voted' : 'Still at large'}</strong></li>`).join('')}</ul>`;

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
  const s = state || await host(key), base = location.href.split('#')[0];
  const link = v => `${base}#v=${encodeURIComponent(v.token)}`;
  const invite = v => `A FISTFUL OF BALLOTS\nStarring ${v.name} as The Voter With No Name.\nTwo votes for Clint: his best acting and his best directing.${s.deadline ? ` Vote by ${day(s.deadline)}.` : ''}\nThis link is yours alone: ${link(v)}`;
  const out = s.voters.filter(v => !v.voted), run = async (a, v) => { try { const n = await host(key, a, v); hostPage(key, n); return true; } catch { toast('That didn’t save. Check your connection and try again.'); } };
  show(`<div class="wrap"><h1>Host’s saddlebag</h1>
    <p style="margin-top:1rem">${s.voters.length ? `${s.voters.length - out.length} of ${s.voters.length} have voted. ` : ''}You can see who voted, but not what they picked. Keep this page’s address to yourself.</p>
    <div class="host"><div><section class="stack"><h2>The voters</h2>
      <form class="stack"><label>Add friends, one name per line (include yourself)<textarea id="names" style="min-height:5rem"></textarea></label><button class="btn dark">Add voters</button></form>
      ${s.voters.length ? `<ul class="roster">${s.voters.map((v, i) => `<li><span>${esc(v.name)}<br><small>${v.voted ? 'Voted' : 'Still at large'}</small></span><button class="btn small line" data-copy="${i}">Copy invite</button><button class="link" data-rm="${i}" aria-label="Remove ${esc(v.name)}">Remove</button></li>`).join('')}</ul><p>Send each friend only their own invite. Each link holds one ballot.</p>` : '<p>Nobody’s in town yet. Add your first voters above.</p>'}</section>
      <section class="stack"><label>Voting deadline (shown to voters, doesn’t lock the ballot)<input type="date" id="deadline" value="${esc(s.deadline || '')}"></label></section></div>
    <div><section class="stack"><h2>For a Few Votes More</h2>${out.length ? `<p>A wanted poster for everyone who hasn’t voted.</p><canvas width="900" height="1200" role="img" aria-label="Wanted poster naming ${esc(out.map(v => v.name).join(', '))}"></canvas><button class="btn dark" id="save">Download the poster</button>` : `<p>${s.voters.length ? 'Everyone has voted. No posters needed.' : 'The wanted poster appears once you add voters.'}</p>`}</section>
      <section class="stack"><h2>The premiere</h2>${s.revealed
        ? '<p>The results are open. Every voter’s link now plays the standoff.</p><div class="row"><button class="btn line" id="seal">Seal the results again</button></div>'
        : `<p>This closes voting and turns every link into the standoff. Do it when you’re all together.</p><div class="row"><button class="btn" id="reveal" ${s.voters.length === out.length ? 'disabled' : ''}>Call the premiere</button></div>`}
        <button class="link" id="rehearse">Rehearse the standoff with made-up votes</button></section></div></div></div>`);
  $('form').onsubmit = async e => { e.preventDefault();
    const names = $('#names').value.split('\n').map(n => n.trim().slice(0, 40)).filter(Boolean); if (!names.length) return;
    $('form .btn').disabled = true; let n, left = [...names];
    try { while (left.length) { n = await host(key, 'add', left[0]); left.shift(); } } catch { toast('Some names didn’t save. Try those again.'); }
    if (n) await hostPage(key, n); else $('form .btn').disabled = false;
    if (left.length) $('#names').value = left.join('\n'); };
  $$('[data-copy]').forEach(b => b.onclick = async () => { const v = s.voters[b.dataset.copy];
    try { await navigator.clipboard.writeText(invite(v)); toast(`Copied ${v.name}’s invite`); } catch { prompt('Copy this invite:', invite(v)); } });
  $$('[data-rm]').forEach(b => b.onclick = () => { const v = s.voters[b.dataset.rm]; if (confirm(`Remove ${v.name}?${v.voted ? ' Their ballot is deleted too.' : ''} Their link stops working.`)) run('remove', v.token); });
  $('#deadline').onchange = e => run('deadline', e.target.value);
  if ($('#reveal')) $('#reveal').onclick = () => { if (confirm(out.length ? `${out.map(v => v.name).join(', ')} still ${out.length > 1 ? 'haven’t' : 'hasn’t'} voted. Close voting and open the results anyway?` : 'Close voting and open the results to everyone?')) run('reveal', 'true'); };
  if ($('#seal')) $('#seal').onclick = () => run('reveal', 'false');
  $('#rehearse').onclick = () => doors(sample(), () => hostPage(key).catch(fail));
  if ($('canvas')) { await wanted($('canvas'), out.map(v => v.name));
    if ($('#save')) $('#save').onclick = () => $('canvas').toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'wanted.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }
}

async function wanted(cv, names) {
  try { await Promise.all([document.fonts.load('80px Ultra'), document.fonts.load('700 40px "Archivo Narrow"')]); } catch {}
  const x = cv.getContext('2d'), ink = '#17100c';
  x.fillStyle = '#dcc18d'; x.fillRect(0, 0, 900, 1200); x.strokeStyle = ink; x.lineWidth = 10; x.strokeRect(34, 34, 832, 1132);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = ink;
  const fit = (t, y, size, font, max = 760) => { do x.font = font.replace('$', size); while (x.measureText(t).width > max && (size -= 2) > 14); x.fillText(t, 450, y); };
  fit('WANTED', 210, 190, '$px Ultra, serif'); fit('for failure to vote on Clint Eastwood', 275, 42, '700 $px "Archivo Narrow", sans-serif');
  x.fillStyle = '#c5301b'; x.fillRect(90, 315, 720, 555); x.fillStyle = '#f2e0b9';
  const shown = names.length > 12 ? [...names.slice(0, 11), `and ${names.length - 11} more`] : names, cols = shown.length > 6 ? 2 : 1, per = Math.ceil(shown.length / cols), h = Math.min(130, 500 / per);
  shown.forEach((n, i) => { const col = Math.floor(i / per), cx = cols === 1 ? 450 : 275 + col * 350, y = 592 + (i % per - (per - 1) / 2) * h;
    let size = h * .68; do x.font = `${size}px Ultra, serif`; while (x.measureText(n).width > (cols === 1 ? 660 : 320) && (size -= 2) > 14); x.textBaseline = 'middle'; x.fillText(n, cx, y); });
  x.textBaseline = 'alphabetic'; x.fillStyle = ink; fit('Bounty: you buy the popcorn', 985, 62, '$px Ultra, serif');
  fit('Your link is in your messages. Go ahead.', 1050, 42, '700 $px "Archivo Narrow", sans-serif'); fit('FOR A FEW VOTES MORE', 1120, 34, '$px Ultra, serif');
}

/* ---------- start ---------- */
addEventListener('hashchange', () => location.reload());
if (!connected && !demo) message('The town isn’t open yet', 'The host still needs to connect the ballot box. Come back soon.');
else if (params.get('v')) voter(params.get('v')).catch(fail);
else if (params.get('host')) hostPage(params.get('host')).catch(fail);
else if (demo) show(`<div class="wrap stack"><h1>The Good, the Bad and the Ballot</h1><p>Try each part of the trilogy.</p><div class="row"><a class="btn" href="#v=demo0">Vote as Dana</a><a class="btn dark" href="#host=demo">Open the host page</a></div></div>`);
else message('You’ll need an invitation', 'Each voter has their own link. Ask the host to send you yours.');
