const $ = i => document.getElementById(i);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const COL = { k: '#1a1a2c', g: '#fff', t: '#a5bfe8' };
function face(happy) {
  const g = `kkkkkkkkkkkk kggggggggggk kgkkkkkkkkgk kgkttttttkgk kgktkttktkgk kgkttttttkgk ${happy ? 'kgktkttktkgk kgkttkkttkgk' : 'kgkttkkttkgk kgktkttktkgk'} kgkkkkkkkkgk kkkkkkkkkkkk`.split(' ');
  $('face').innerHTML = `<svg viewBox="0 0 12 10" aria-hidden="true">${g.map((r, y) => [...r].map((c, x) => `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${COL[c]}"/>`).join('')).join('')}</svg>`;
}
const LEVELS = [['Blocks people', ['critical']], ['Very hard for people', ['serious']], ['Annoying', ['moderate', 'minor', null, undefined]]];
const TEAM = { web: 'web team', design: 'design team', content: 'content team' };
const FEEL = [['mouse', 'No mouse', 'Use only your keyboard. Click the page address first, then press Tab.'], ['color', 'No color', 'Can you still find errors, links and sale prices?'], ['blur', 'Blurry sight', 'What can you still read?'], ['sun', 'Bright sun', 'Which text disappears first?']];
const places = n => n === 1 ? '1 place' : `${n} places`;
let tab, data, busy = false, role = localStorage.role || 'm', feeling = null;

const run = async (func, args = []) => (await chrome.scripting.executeScript({ target: { tabId: tab }, func, args }))[0].result;
const todo = v => { const r = ruleText(v); return role === 'm' ? `Ask the ${TEAM[r.o]} to fix it. It shows up in ${places(v.count)}.` : r[role]; };

async function scan() {
  if (busy) return; busy = true;
  $('again').disabled = true; $('moved').hidden = true; $('main').hidden = true; $('copy').hidden = true;
  $('head').textContent = 'Checking this page...'; $('sub').textContent = ''; setFeel(null); face(true);
  try {
    [{ id: tab }] = await chrome.tabs.query({ active: true, currentWindow: true });
    await run(pageClear);
    await chrome.scripting.executeScript({ target: { tabId: tab }, files: ['vendor/axe.min.js'] });
    data = await run(pageScan);
    if (!data) throw new Error('no result');
    draw();
  } catch (e) {
    console.warn(e); face(false); data = null;
    $('head').textContent = "I can't check this page yet";
    $('sub').textContent = 'Click the Unblocked button in the Chrome toolbar while you are on the page. Chrome settings, new tabs and the Web Store are off limits to extensions.';
  }
  $('again').disabled = false; busy = false;
}

function draw() {
  const v = data.violations, total = v.reduce((a, x) => a + x.count, 0);
  face(!v.length);
  $('head').textContent = v.length ? `${v.length} ${v.length === 1 ? 'problem' : 'problems'} in ${places(total)}` : 'The scan found no problems';
  $('sub').textContent = data.host;
  $('tools').hidden = !v.length;
  $('maybe').textContent = data.incomplete.length ? 'The scan also wasn\'t sure about: ' + [...new Set(data.incomplete.map(x => ruleText(x).t.toLowerCase()))].join('; ') + '.' : '';
  $('out').replaceChildren(...LEVELS.map(([name, keys]) => {
    const items = v.filter(x => keys.includes(x.impact)).sort((a, b) => b.count - a.count);
    return items.length ? el('div', { className: 'win' }, el('h2', { className: 'bar', textContent: name }), el('div', { className: 'pane items' }, ...items.map(item))) : '';
  }));
  const first = $('out').querySelector('details'); if (first) first.open = true;
  $('main').hidden = false; $('copy').hidden = false; $('copy').textContent = 'Copy report';
}

function item(v) {
  const r = ruleText(v); let i = -1;
  const show = el('button', { className: 'btn main', textContent: 'Show me on the page' });
  const say = el('p', { role: 'status' }), code = el('pre', { textContent: v.nodes[0].html, tabIndex: 0 });
  show.onclick = async () => {
    i = (i + 1) % v.nodes.length; code.textContent = v.nodes[i].html;
    try {
      const res = await run(pageShow, [v.nodes[i].target]);
      say.textContent = `${i + 1} of ${v.nodes.length}. ` + ({ ok: 'Look for the blue box.', whole: 'This is about the whole page.', hidden: "This one isn't visible right now.", gone: 'This has changed since the scan. Check again.' })[res];
    } catch { say.textContent = 'The page has changed. Click the Unblocked button to check it again.'; }
    if (v.nodes.length > 1) show.textContent = 'Show the next one';
  };
  const wcag = v.tags.filter(t => /^wcag\d{3,}$/.test(t)).map(t => t.slice(4).replace(/^(\d)(\d)(\d+)$/, '$1.$2.$3')).join(', ');
  const dev = el('div', { className: 'dev body', hidden: role !== 'v' }, el('h3', { textContent: 'The code' }), code,
    el('p', {}, wcag ? `WCAG ${wcag}. ` : 'Good practice, not a WCAG rule. ', el('a', { href: v.url, target: '_blank', rel: 'noreferrer', textContent: 'Read the guide' })));
  const act = el('p', { className: 'todo', textContent: todo(v) }); act.rule = v;
  return el('details', {}, el('summary', {}, el('b', { textContent: r.t }), el('i', { ariaHidden: 'true' }), el('small', { textContent: places(v.count) })),
    el('div', { className: 'body' }, el('div', {}, el('h3', { textContent: "What's happening" }), el('p', { textContent: r.w })), el('div', {}, el('h3', { textContent: 'What to do' }), act), dev, show, say));
}

function setFeel(k) { feeling = k; document.querySelectorAll('#feels .btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('feelnote').textContent = k ? 'On now. Press it again, or press Esc on the page, to stop.' : ''; }
$('feels').append(...FEEL.map(([k, name, tip]) => { const b = el('button', { className: 'btn' }, name, el('small', { textContent: tip })); b.dataset.k = k; b.setAttribute('aria-pressed', 'false');
  b.onclick = async () => { try { await run(pageClear); if (feeling === k) return setFeel(null); await run(pageFeel, [k]); setFeel(k); } catch { setFeel(null); $('feelnote').textContent = 'The page has changed. Click the Unblocked button first.'; } }; return b; }));

$('view').onchange = e => { $('list').hidden = e.target.value !== 'list'; $('feel').hidden = e.target.value !== 'feel'; };
$('roles').onchange = e => { role = localStorage.role = e.target.value; document.querySelectorAll('.todo').forEach(p => p.textContent = todo(p.rule)); document.querySelectorAll('.dev').forEach(d => d.hidden = role !== 'v'); $('copy').textContent = 'Copy report'; };
$('again').onclick = scan;
$('copy').onclick = async () => {
  const text = [`${$('head').textContent}: ${data.title || data.host} (${data.host})`, ...LEVELS.flatMap(([name, keys]) => { const l = data.violations.filter(x => keys.includes(x.impact)); return l.length ? ['\n' + name.toUpperCase(), ...l.map(v => { const r = ruleText(v); return `- ${r.t} (${places(v.count)})\n  ${r.w}\n  What to do: ${todo(v)}`; })] : []; }), '\nAn automatic scan only finds some problems. Also check the page by hand.'].join('\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = "Couldn't copy"; }
};
const moved = () => { if (!busy && data) { $('moved').textContent = 'You are on a different page now. Click the Unblocked button in the toolbar to check it.'; $('moved').hidden = false; setFeel(null); } };
chrome.tabs.onActivated.addListener(i => { if (i.tabId !== tab) moved(); else $('moved').hidden = true; });
chrome.tabs.onUpdated.addListener((id, c) => { if (id === tab && c.status === 'loading') moved(); });
chrome.runtime.onMessage.addListener(m => { if (m.type === 'scan') scan(); if (m.type === 'stopped') setFeel(null); });
document.querySelector(`#roles [value=${role}]`).checked = true;
scan();
