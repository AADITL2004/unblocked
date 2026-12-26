// These functions run inside the page being checked.
function pageClear() {
  document.querySelectorAll('[data-unblocked]').forEach(e => e.remove());
  if (window.__unblockedEsc) { removeEventListener('keydown', window.__unblockedEsc, true); window.__unblockedEsc = null; }
}
async function pageScan() {
  const r = await axe.run(document, { resultTypes: ['violations', 'incomplete'], iframes: false });
  const cut = s => s.length > 400 ? s.slice(0, 400) + ' ...' : s;
  const small = l => l.map(v => ({ id: v.id, impact: v.impact, help: v.help, description: v.description, url: v.helpUrl,
    tags: v.tags, count: v.nodes.length, nodes: v.nodes.slice(0, 50).map(n => ({ target: n.target[0], html: cut(n.html) })) }));
  return { title: document.title, host: location.host || 'this page', violations: small(r.violations), incomplete: small(r.incomplete) };
}
function pageShow(target) {
  document.querySelectorAll('[data-unblocked=mark]').forEach(e => e.remove());
  let root = document, el = null;
  for (const s of [].concat(target)) { el = root?.querySelector(s); root = el?.shadowRoot; }
  if (!el) return 'gone';
  el.scrollIntoView({ block: 'center', inline: 'center' });
  const b = el.getBoundingClientRect();
  if (!b.width || !b.height) return 'hidden';
  if (el === document.documentElement || el === document.body) return 'whole';
  const m = document.createElement('div');
  m.dataset.unblocked = 'mark';
  m.style.cssText = `all:initial;position:absolute;z-index:2147483647;pointer-events:none;box-sizing:border-box;border:4px solid #24397f;box-shadow:0 0 0 3px #fff,0 0 0 6px #1a1a2c;left:${b.left + scrollX - 6}px;top:${b.top + scrollY - 6}px;width:${b.width + 12}px;height:${b.height + 12}px`;
  document.documentElement.append(m);
  return 'ok';
}
function pageFeel(kind) {
  const add = (tag, css, text) => { const e = document.createElement(tag); e.dataset.unblocked = 'feel'; if (tag === 'style') e.textContent = css; else e.style.cssText = css; if (text) e.textContent = text; document.documentElement.append(e); return e; };
  const cover = 'all:initial;position:fixed;inset:0;z-index:2147483646;';
  if (kind === 'mouse') { const c = add('div', cover + 'cursor:none'); for (const t of ['wheel', 'click', 'mousedown']) c.addEventListener(t, e => e.preventDefault(), { passive: false }); }
  if (kind === 'color') add('style', 'html{filter:grayscale(1)!important}');
  if (kind === 'blur') add('style', 'html{filter:blur(2.5px)!important}');
  if (kind === 'sun') add('div', cover + 'pointer-events:none;background:#fff;opacity:.6');
  add('div', 'all:initial;position:fixed;z-index:2147483647;left:12px;bottom:12px;background:#1a1a2c;color:#fff;font:700 16px/1.4 monospace;padding:10px 14px;border:2px solid #fff', 'Press Esc to go back to normal');
  window.__unblockedEsc = e => { if (e.key === 'Escape') { document.querySelectorAll('[data-unblocked]').forEach(x => x.remove()); removeEventListener('keydown', window.__unblockedEsc, true); window.__unblockedEsc = null; chrome.runtime.sendMessage({ type: 'stopped' }).catch(() => {}); } };
  addEventListener('keydown', window.__unblockedEsc, true);
}
