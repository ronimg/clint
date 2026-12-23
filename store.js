import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { LISTS } from './films.js';

export const connected = !!(SUPABASE_URL && SUPABASE_KEY);
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
// Demo votes live only in this browser, so demo mode never runs on the public site.
export const demo = local && (!connected || new URLSearchParams(location.search).has('demo'));

async function rpc(fn, args) {
  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(body?.message || 'network');
  return body;
}

const KEY = 'clint-demo';
const MOMENTS = ['he lit that cigar and said absolutely nothing.', 'Blondie counted to three.', 'Walt growled at the whole neighborhood.', 'he just stood there in the rain.', 'the hat came up and you saw the eyes.', 'the orangutan got the better scene.'];
export function sample() {
  const names = ['Dana', 'Lou', 'Marco', 'Priya', 'Sam', 'Theo', 'Val'];
  const a = ['gbu', 'unforgiven', 'gbu', 'dirty-harry', 'gran-torino', 'gbu', 'unforgiven'];
  const d = ['unforgiven', 'mystic-river', 'unforgiven', 'million-dollar', 'iwo-jima', 'mystic-river', 'unforgiven'];
  return names.map((name, i) => ({ name, acting: a[i], directing: d[i], moment: MOMENTS[i] || '' }));
}
const load = () => JSON.parse(localStorage.getItem(KEY)) || {
  revealed: false, deadline: null,
  voters: sample().map((b, i) => ({ token: 'demo' + i, name: b.name, vote: i > 0 && i < 5 ? b : null })),
};
function fake(fn, a) {
  const s = load(), save = () => localStorage.setItem(KEY, JSON.stringify(s));
  if (fn === 'ballot_host') {
    if (a.p_key !== 'demo') throw new Error('unknown_host');
    if (a.p_action === 'add') s.voters.push({ token: 'demo' + Math.random().toString(36).slice(2), name: a.p_value.trim(), vote: null });
    if (a.p_action === 'remove') s.voters = s.voters.filter(v => v.token !== a.p_value);
    if (a.p_action === 'deadline') s.deadline = a.p_value || null;
    if (a.p_action === 'reveal') s.revealed = a.p_value === 'true';
    save();
    return { revealed: s.revealed, deadline: s.deadline, voters: s.voters.map(v => ({ token: v.token, name: v.name, voted: !!v.vote })) };
  }
  const me = s.voters.find(v => v.token === a.p_token);
  if (!me) throw new Error('unknown_voter');
  if (fn === 'ballot_cast') {
    if (s.revealed) throw new Error('closed');
    if (me.vote) throw new Error('already_voted');
    me.vote = { acting: a.p_acting, directing: a.p_directing, moment: a.p_moment };
    return save();
  }
  return { name: me.name, revealed: s.revealed, deadline: s.deadline, mine: me.vote,
    roster: s.voters.map(v => ({ name: v.name, voted: !!v.vote })),
    ballots: s.revealed ? s.voters.filter(v => v.vote).map(v => ({ ...v.vote, name: v.name })) : null };
}
const call = async (fn, args) => demo ? fake(fn, args) : rpc(fn, args);

export const getState = token => call('ballot_state', { p_token: token });
export const castVote = (token, v) => call('ballot_cast', { p_token: token, p_acting: v.acting, p_directing: v.directing, p_moment: v.moment });
export const host = (key, action = 'state', value = null) => call('ballot_host', { p_key: key, p_action: action, p_value: value });

// Count one category. Unknown film ids are ignored. Everyone tied for first wins.
export function tally(ballots, cat) {
  const n = {};
  for (const b of ballots) if (LISTS[cat].some(f => f.id === b[cat])) n[b[cat]] = (n[b[cat]] || 0) + 1;
  const rows = LISTS[cat].filter(f => n[f.id]).map(film => ({ film, votes: n[film.id] })).sort((x, y) => y.votes - x.votes);
  const winners = rows.filter(x => x.votes === rows[0].votes);
  return { rows, winners, finalists: rows.slice(0, Math.max(3, winners.length)) };
}
