// live-overlay.js - overlays for a live-driven take (Codex + Playwright MCP). Pass this whole file
// as the `function` argument of browser_evaluate after every full page load. It installs, on window:
//   __setStep(n, title, sub)        persistent lower-third
//   __callout(elOrSelector, note)   ring an element, note beside it (right, else left, else below)
//   __clearCallout()
//   __mark()                        flash the whole viewport magenta for 400 ms: the take starts here.
//                                   Call it once, after login, before beat 1; tighten.sh --from-mark
//                                   cuts everything before the flash, so the login never ships.
//   __moveTo(elOrSelector)          glide the drawn cursor to the element's centre; resolves when there.
//                                   Call it (browser_evaluate with the element ref) BEFORE every click:
//                                   Playwright teleports the mouse, so without this the take has no
//                                   visible pointer and every click is a jump cut.
// Inline styles only (a CSP drops injected <style>). Appended to documentElement, not body, because
// SPA frameworks re-render body and would take the overlay with them. Colours: ACCENT for the
// lower-third, RED for the pointer, ring, and note; change the two constants for another brand.
() => {
  const ACCENT = '#3940F5', RED = '#CC4141';
  const root = document.documentElement;
  const px = (v) => v + 'px';

  // Pointer position survives a full page load (sessionStorage), so the next __moveTo glides from
  // where the pointer was instead of popping in at the target.
  if (!window.__demoState) {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('__demoPos') || 'null'); } catch (e) { saved = null; }
    window.__demoState = saved && typeof saved.x === 'number' ? { x: saved.x, y: saved.y } : { x: -300, y: -300 };
  }
  const st = window.__demoState;

  function add() {
    if (!document.getElementById('__cur')) {
      const cur = document.createElement('div');
      cur.id = '__cur';
      cur.style.cssText = 'position:fixed;z-index:2147483645;margin:-2px 0 0 -2px;pointer-events:none;left:' + px(st.x) + ';top:' + px(st.y) + ';transform-origin:top left;transition:transform .1s ease;';
      cur.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.55));"><path d="M2 2 L2 22 L7 17 L10.5 24 L13.5 22.7 L10 16 L17 16 Z" fill="' + RED + '" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      root.appendChild(cur);
      const rip = document.createElement('div');
      rip.id = '__curR';
      rip.style.cssText = 'position:fixed;z-index:2147483644;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:3px solid ' + RED + ';pointer-events:none;left:-300px;top:-300px;opacity:0;';
      root.appendChild(rip);
    }
    if (!document.getElementById('__lt')) {
      const lt = document.createElement('div');
      lt.id = '__lt';
      lt.style.cssText = 'position:fixed;pointer-events:none;left:40px;bottom:40px;z-index:2147483647;display:flex;align-items:stretch;min-width:560px;max-width:1180px;min-height:88px;background:#fff;border-radius:14px;box-shadow:0 12px 36px rgba(10,20,50,.30);overflow:hidden;font-family:-apple-system,Helvetica,Arial,sans-serif;opacity:0;transform:translateY(16px);transition:opacity .35s ease,transform .35s ease;';
      const body = document.createElement('div');
      body.style.cssText = 'padding:14px 128px 14px 28px;display:flex;flex-direction:column;justify-content:center;gap:4px;flex:1;';
      const k = document.createElement('div'); k.className = 'k';
      k.style.cssText = 'font-size:13px;font-weight:800;letter-spacing:.14em;color:' + ACCENT + ';text-transform:uppercase;';
      const t = document.createElement('div'); t.className = 't';
      t.style.cssText = 'font-size:26px;font-weight:650;color:#10151d;line-height:1.12;';
      const s = document.createElement('div'); s.className = 's';
      s.style.cssText = 'font-size:14.5px;color:#5a6473;line-height:1.2;';
      body.append(k, t, s);
      const e = document.createElement('div'); e.className = 'e';
      e.style.cssText = 'position:absolute;right:0;top:0;bottom:0;width:128px;background:' + ACCENT + ';clip-path:polygon(40% 0,100% 0,100% 100%,0 100%);display:flex;align-items:center;justify-content:flex-end;padding-right:24px;';
      const es = document.createElement('span');
      es.style.cssText = 'color:#fff;font-size:34px;font-weight:800;';
      e.append(es);
      lt.append(body, e);
      root.appendChild(lt);
      if (st.step) window.__setStep(st.step.n, st.step.title, st.step.sub);
    }
  }

  function place(x, y) {
    st.x = x; st.y = y;
    try { sessionStorage.setItem('__demoPos', JSON.stringify({ x, y })); } catch (e) { /* storage blocked: pointer just pops in after a reload */ }
    const cur = document.getElementById('__cur');
    if (cur) { cur.style.left = px(x); cur.style.top = px(y); }
  }

  if (!window.__demoListeners) {
    window.__demoListeners = true;
    addEventListener('mousemove', (ev) => place(ev.clientX, ev.clientY), true);
    addEventListener('mousedown', (ev) => {
      const cur = document.getElementById('__cur'); if (cur) cur.style.transform = 'scale(.55)';
      const r = document.getElementById('__curR');
      if (r) {
        r.style.transition = 'none'; r.style.left = px(ev.clientX); r.style.top = px(ev.clientY);
        r.style.opacity = '.95'; r.style.transform = 'scale(1)';
        requestAnimationFrame(() => { r.style.transition = 'all .45s ease-out'; r.style.opacity = '0'; r.style.transform = 'scale(2.5)'; });
      }
    }, true);
    addEventListener('mouseup', () => { const cur = document.getElementById('__cur'); if (cur) cur.style.transform = 'scale(1)'; }, true);
    new MutationObserver(() => { if (!document.getElementById('__cur') || !document.getElementById('__lt')) add(); })
      .observe(root, { childList: true, subtree: true });
  }

  const resolve = (elOrSel) => typeof elOrSel === 'string' ? document.querySelector(elOrSel) : elOrSel;

  window.__setStep = (n, title, sub) => {
    st.step = { n, title, sub };
    const lt = document.getElementById('__lt'); if (!lt) return 'no lower-third';
    lt.querySelector('.k').textContent = 'Step ' + n;
    lt.querySelector('.t').textContent = title;
    const s = lt.querySelector('.s'); s.textContent = sub || ''; s.style.display = sub ? 'block' : 'none';
    lt.querySelector('.e span').textContent = n;
    lt.style.opacity = '1'; lt.style.transform = 'none';
    return 'step ' + n;
  };

  // Glide the drawn cursor to the element's centre. Speed scales with distance (about 900 px/s,
  // 350 ms minimum, 1.2 s maximum) with ease-in-out, so a short hop and a cross-screen move both
  // read as a hand on a mouse. Scrolls the element into view first if needed.
  window.__moveTo = (elOrSel) => new Promise((done) => {
    const el = resolve(elOrSel);
    if (!el) return done('no element');
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const b = el.getBoundingClientRect();
    const tx = b.x + b.width / 2, ty = b.y + b.height / 2;
    const sx = st.x < 0 ? tx : st.x, sy = st.y < 0 ? ty : st.y;
    const dist = Math.hypot(tx - sx, ty - sy);
    const dur = Math.max(350, Math.min(1200, dist / 0.9));
    const t0 = performance.now();
    const ease = (p) => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const frame = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = ease(p);
      place(sx + (tx - sx) * e, sy + (ty - sy) * e);
      if (p < 1) requestAnimationFrame(frame); else setTimeout(() => done('at ' + Math.round(tx) + ',' + Math.round(ty)), 120);
    };
    requestAnimationFrame(frame);
  });

  // Ring an element and hang a note beside it. Candidate spots in order: right, left, below, above.
  // A spot is taken when readable text sits under it (sampled with elementFromPoint), so the note
  // never hides the target or its neighbours; if every spot has text under it, below wins, as the
  // least likely to cover what the viewer is looking at.
  window.__callout = (elOrSel, note) => {
    const el = resolve(elOrSel);
    if (!el) return 'no element';
    const b = el.getBoundingClientRect();
    document.querySelectorAll('.__co').forEach((x) => x.remove());
    const ring = document.createElement('div');
    ring.className = '__co';
    ring.style.cssText = 'position:fixed;z-index:2147483646;left:' + px(b.x - 9) + ';top:' + px(b.y - 9) + ';width:' + px(b.width + 18) + ';height:' + px(b.height + 18) + ';border:4px solid ' + RED + ';border-radius:12px;box-shadow:0 0 0 2px rgba(255,255,255,.7),0 6px 16px rgba(0,0,0,.28);pointer-events:none;';
    root.appendChild(ring);
    // Pulse for two seconds. A still callout is cut to a short hold by tighten.sh; a moving one is
    // kept as motion, which is exactly the reading time a callout needs.
    (function pulse() {
      const t0 = performance.now();
      const f = (now) => {
        if (!ring.isConnected) return;
        const p = (now - t0) / 2000;
        if (p >= 1) { ring.style.transform = 'none'; ring.style.opacity = '1'; return; }
        const w = 0.5 + 0.5 * Math.cos(p * Math.PI * 4);
        ring.style.transform = 'scale(' + (1 + 0.025 * w) + ')';
        ring.style.opacity = String(0.75 + 0.25 * w);
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    })();
    if (note) {
      const n = document.createElement('div');
      n.className = '__co';
      n.style.cssText = 'position:fixed;z-index:2147483646;max-width:300px;padding:10px 14px;background:' + RED + ';color:#fff;border-radius:10px;font:600 14.5px/1.3 -apple-system,Helvetica,Arial,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.28);pointer-events:none;left:-9999px;top:0;';
      n.textContent = note;
      root.appendChild(n);
      const W = n.offsetWidth, H = n.offsetHeight;
      const clampX = (x) => Math.max(12, Math.min(innerWidth - W - 12, x));
      const clampY = (y) => Math.max(12, Math.min(innerHeight - H - 12, y));
      const spots = [
        { name: 'right', x: b.right + 18, y: clampY(b.y - 6), fits: b.right + 18 + W <= innerWidth - 12 },
        { name: 'left', x: b.x - 18 - W, y: clampY(b.y - 6), fits: b.x - 18 - W >= 12 },
        { name: 'below', x: clampX(b.x), y: b.bottom + 18, fits: b.bottom + 18 + H <= innerHeight - 12 },
        { name: 'above', x: clampX(b.x), y: b.y - 18 - H, fits: b.y - 18 - H >= 12 }
      ];
      const hasText = (x, y) => {
        const hit = document.elementFromPoint(x, y);
        if (!hit || hit === el || el.contains(hit) || hit.closest('.__co,#__lt,#__cur')) return false;
        if (['IMG', 'SVG', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'CANVAS', 'VIDEO'].includes(hit.tagName)) return true;
        // Only the glyphs count, not the element's whole box: a paragraph's empty right half is free.
        for (const c of hit.childNodes) {
          if (c.nodeType !== 3 || !c.textContent.trim()) continue;
          const r = document.createRange(); r.selectNodeContents(c);
          for (const rc of r.getClientRects()) if (x >= rc.left && x <= rc.right && y >= rc.top && y <= rc.bottom) return true;
        }
        return false;
      };
      const taken = (sp) => {
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
          if (hasText(sp.x + (i + 0.5) * W / 3, sp.y + (j + 0.5) * H / 3)) return true;
        }
        return false;
      };
      const free = spots.filter((sp) => sp.fits);
      const pick = free.find((sp) => !taken(sp)) || free.find((sp) => sp.name === 'below') || free[0] || spots[2];
      n.style.left = px(pick.x); n.style.top = px(pick.y);
      n.dataset.spot = pick.name;
    }
    return 'callout';
  };

  window.__mark = () => new Promise((done) => {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#FF00FF;pointer-events:none;';
    root.appendChild(m);
    setTimeout(() => { m.remove(); setTimeout(() => done('marked'), 150); }, 400);
  });

  window.__clearCallout = () => { document.querySelectorAll('.__co').forEach((x) => x.remove()); return 'cleared'; };

  add();
  return 'live overlay ready';
}
