/* SMEG One-Pager: Einstiege, Projektstand, interaktives Forschungsmodell.
   Ohne Abhängigkeiten. Ohne JavaScript bleibt jeder Inhalt sichtbar. */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DAY = 86400000;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const parse = (s) => new Date(s + 'T12:00:00');

  /* ---------- Einstiege beim Scrollen ---------- */
  const revealEls = document.querySelectorAll('.reveal, [data-timeline]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- Projektstand: Laufzeitbalken, Status, Zeitleiste ---------- */
  const phases = [...document.querySelectorAll('.tl-phase')].map((el) => ({
    el,
    from: parse(el.dataset.from),
    to: parse(el.dataset.to),
    title: el.querySelector('h3').textContent.trim(),
    date: el.querySelector('.tl-date').textContent.trim(),
  }));

  const progress = document.querySelector('[data-progress]');
  if (progress) {
    const start = parse(progress.dataset.start);
    const end = parse(progress.dataset.end);
    const total = Math.round((end - start) / DAY);
    const done = Math.min(Math.max((today - start) / DAY, 0), total);
    const pct = (done / total) * 100;
    const months = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1;
    const month = (today.getFullYear() - start.getFullYear()) * 12 + today.getMonth() - start.getMonth() + 1;
    const text = progress.querySelector('.progress-text');
    if (today < start) text.textContent = `${months} Monate Laufzeit, Start am 01.08.2026`;
    else if (today > end) text.textContent = 'Projekt abgeschlossen';
    else text.textContent = `Monat ${month} von ${months}`;
    requestAnimationFrame(() => progress.style.setProperty('--p', pct.toFixed(1) + '%'));
    const track = progress.querySelector('.progress-track');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', 'Fortschritt der Projektlaufzeit');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(Math.round(pct)));
  }

  const current = phases.find((p) => today >= p.from && today <= p.to);
  phases.forEach((p) => {
    if (p.to < today) p.el.classList.add('is-done');
    if (p === current) {
      p.el.classList.add('is-now');
      p.el.setAttribute('aria-current', 'step');
    }
  });

  const status = document.querySelector('[data-status]');
  if (status && current) status.textContent = `Aktuell: ${current.title} (${current.date})`;

  const timeline = document.querySelector('[data-timeline]');
  if (timeline) {
    const start = parse(timeline.dataset.start);
    const end = parse(timeline.dataset.end);
    const marker = timeline.querySelector('[data-today]');
    if (today < start || today > end) {
      marker.hidden = true;
    } else {
      /* Position auf der Achse entlang der Spalten (3 : 1 : 3 : 4 Monate), damit
         der Marker über der richtigen Phase steht */
      const cols = getComputedStyle(timeline.querySelector('.tl-phases')).gridTemplateColumns.split(' ').length;
      let pos;
      if (cols === 4) {
        const weights = [3, 2, 3, 4];
        const sum = weights.reduce((a, b) => a + b, 0);
        let acc = 0;
        for (let i = 0; i < phases.length; i++) {
          const p = phases[i];
          if (today >= p.from && today <= p.to) {
            const f = (today - p.from) / (p.to - p.from);
            pos = ((acc + f * weights[i]) / sum) * 100;
            break;
          }
          acc += weights[i];
        }
      }
      if (pos === undefined) pos = ((today - start) / (end - start)) * 100;
      timeline.style.setProperty('--today', pos.toFixed(2) + '%');
    }
  }

  /* ---------- Spiegelung auf den Glaskacheln ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.tile').forEach((tile) => {
      tile.addEventListener('pointermove', (e) => {
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
        tile.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Navigation: aktiver Abschnitt ---------- */
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
        navLinks.forEach((a) => a.hasAttribute('aria-current') && a.setAttribute('aria-current', 'true'));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => navIo.observe(s));
  }

  /* ---------- Forschungsmodell ---------- */
  const model = document.querySelector('[data-model]');
  if (!model) return;

  const svg = model.querySelector('.model-lines');
  const NS = 'http://www.w3.org/2000/svg';
  const patterns = [...model.querySelectorAll('.pattern')];
  const needs = [...model.querySelectorAll('.need')];
  const outcomes = [...model.querySelectorAll('.outcome')];
  const caption = model.querySelector('[data-caption]');
  const defaultCaption = caption.innerHTML;
  const outcomeNames = outcomes.map((o) => { const t = o.querySelector('h3').textContent.trim(); return t.charAt(0).toLowerCase() + t.slice(1); });
  const needName = (key) => model.querySelector(`.need[data-need="${key}"] b`).textContent.trim();
  let pinned = null;
  let lines = [];

  const curve = (x1, y1, x2, y2) => {
    const dx = (x2 - x1) * 0.5;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  function drawLines() {
    if (getComputedStyle(svg).display === 'none') return;
    const box = model.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.replaceChildren();
    lines = [];
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, cy: r.top - box.top + r.height / 2, t: r.top - box.top };
    };
    const add = (d, cls, data, delay) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      Object.assign(p.dataset, data);
      svg.appendChild(p);
      const len = Math.ceil(p.getTotalLength());
      p.style.setProperty('--len', len);
      p.style.setProperty('--ld', `${delay}ms`);
      lines.push(p);
    };
    patterns.forEach((pt, i) => {
      const a = rel(pt);
      const b = rel(model.querySelector(`.need[data-need="${pt.dataset.need}"]`));
      add(curve(a.r, a.cy, b.l, b.cy), 'l-in', { need: pt.dataset.need, pattern: String(i) }, i * 60);
    });
    needs.forEach((nd, i) => {
      const a = rel(nd);
      outcomes.forEach((oc, j) => {
        const node = rel(oc.querySelector('.node'));
        const card = rel(oc);
        add(curve(a.r, a.cy, card.l, node.cy), 'l-out', { need: nd.dataset.need, out: String(j) }, 480 + i * 90 + j * 50);
      });
    });
    if (pinned) apply(pinned);
  }

  function clear() {
    model.classList.remove('has-focus');
    model.querySelectorAll('.is-on').forEach((el) => el.classList.remove('is-on'));
    lines.forEach((l) => l.classList.remove('is-on'));
  }

  function apply(sel) {
    clear();
    if (!sel) {
      caption.innerHTML = defaultCaption;
      return;
    }
    model.classList.add('has-focus');
    const need = sel.dataset.need;
    const isPattern = sel.classList.contains('pattern');
    const activePatterns = isPattern ? [sel] : patterns.filter((p) => p.dataset.need === need);
    activePatterns.forEach((p) => p.classList.add('is-on'));
    model.querySelector(`.need[data-need="${need}"]`).classList.add('is-on');
    outcomes.forEach((o) => o.classList.add('is-on'));
    lines.forEach((l) => {
      if (l.classList.contains('l-out') && l.dataset.need === need) l.classList.add('is-on');
      if (l.classList.contains('l-in') && activePatterns.includes(patterns[Number(l.dataset.pattern)])) l.classList.add('is-on');
    });
    const goals = `${outcomeNames.slice(0, -1).join(', ')} und ${outcomeNames.at(-1)}`;
    const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    const list = (arr) => arr.length > 1 ? `${arr.slice(0, -1).join(', ')} und ${arr.at(-1)}` : arr[0];
    caption.innerHTML = isPattern
      ? `Annahme: <b>${sel.textContent.trim()}</b> befriedigt das Bedürfnis nach <b>${needName(need)}</b> und wirkt darüber auf ${goals}.`
      : `Annahme: Das Bedürfnis nach <b>${needName(need)}</b> wird durch ${list(activePatterns.map((p) => lower(p.textContent.trim())))} befriedigt und wirkt auf ${goals}.`;
  }

  const selectable = [...patterns, ...needs];
  selectable.forEach((el) => {
    el.setAttribute('aria-pressed', 'false');
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pinned) apply(el); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned) apply(null); });
    el.addEventListener('focus', () => { if (!pinned) apply(el); });
    el.addEventListener('blur', () => { if (!pinned) apply(null); });
    el.addEventListener('click', () => {
      const same = pinned === el;
      selectable.forEach((s) => s.setAttribute('aria-pressed', 'false'));
      pinned = same ? null : el;
      if (pinned) pinned.setAttribute('aria-pressed', 'true');
      apply(pinned);
    });
  });
  model.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pinned) {
      pinned.setAttribute('aria-pressed', 'false');
      pinned = null;
      apply(null);
    }
  });

  const redraw = () => requestAnimationFrame(drawLines);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  else redraw();
  if ('ResizeObserver' in window) {
    let w = 0;
    new ResizeObserver((entries) => {
      const nw = Math.round(entries[0].contentRect.width);
      if (nw !== w) { w = nw; redraw(); }
    }).observe(model);
  } else {
    window.addEventListener('resize', redraw);
  }
  if (reduceMotion) model.classList.add('in');
})();
