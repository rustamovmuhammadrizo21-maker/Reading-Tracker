/* global module */
/*!
 * <reading-tracker-logo> — Reading Tracker uchun interaktiv logo (Web Component)
 *
 * Belgi: ochiq kitob + xatcho'p lentasi + kunlik maqsad halqasi.
 *  - Sichqoncha ustiga kelsa: bitta sahifa varaqlanadi, logo kursorga qarab ozgina egiladi.
 *  - Bosilganda (yoki Enter/Space): sahifalar shitirlab varaqlanadi, xatcho'p yangi
 *    sahifaga qayta qo'yiladi, halqa to'ladi; 100% bo'lsa kichik "maqsad bajarildi" chaqnashi.
 *  - progress="0.64" berilsa, halqa va o'ng sahifadagi qatorlar shu ulushni ko'rsatadi
 *    (masalan bugungi sahifalar / kunlik maqsad).
 *
 * Atributlar:
 *   variant  = "mark" (plitka, standart) | "bare" (fonsiz) | "lockup" (belgi + "Reading Tracker")
 *   theme    = "dark" (standart) | "light" | "auto"
 *   size     = belgi o'lchami pikselda (standart 40)
 *   progress = 0..1 (berilmasa namoyish rejimi: har bosishda +12%)
 *   focusable — klaviatura bilan tanlash va Enter bilan "varaqlash"
 *   static    — animatsiyasiz
 * Hodisa: "logoturn" (detail: { progress })
 * Statik SVG: ReadingTrackerLogo.svg({ variant, theme, progress, size })
 */
(() => {
  const VB = 120, R = 47, CIRC = 2 * Math.PI * R;
  const RIB_TOP = 37, RIB_LEN = 57, RX = 64.2, RW = 6.2;

  const THEMES = {
    dark: {
      t1: '#13162C', t2: '#080813', edge: 'rgba(160,189,219,0.18)',
      ink: '#A0BDDB', hi: '#EAF2FB', page: '#10132A', back: '#1B2042',
      line: 'rgba(160,189,219,0.20)', rib: '#E2B65B', ribD: '#B98C38',
      shade: 'rgba(0,0,0,0.45)', word: '#FFFFFF', word2: '#A0BDDB', sheen: 'rgba(160,189,219,0.20)'
    },
    light: {
      t1: '#FFFFFF', t2: '#E6EDF5', edge: 'rgba(38,66,98,0.16)',
      ink: '#2F557D', hi: '#14273D', page: '#FFFFFF', back: '#E4ECF5',
      line: 'rgba(47,85,125,0.22)', rib: '#C8922E', ribD: '#9C6E1E',
      shade: 'rgba(20,39,61,0.16)', word: '#0B1426', word2: '#2F557D', sheen: 'rgba(255,255,255,0.9)'
    }
  };

  const f = n => Math.round(n * 100) / 100;
  const pt = p => f(p[0]) + ',' + f(p[1]);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* Varaqlanayotgan sahifa: a = 0 (o'ngda yotibdi) ... PI (chapga o'tdi).
     Umurtqaga yaqin qismi oldinroq, cheti kechroq buriladi, shuning uchun qog'oz egiladi. */
  function leafD(a) {
    const s = Math.sin(a);
    const P = (dx, y, lift, lag) => {
      const k = Math.cos(a + lag * s);
      return [60 + dx * k, y - (dx / 34) * lift * s];
    };
    const p = [
      P(0, 44, 16, 0), P(8, 38, 16, 0.38), P(22, 36, 16, 0.12), P(34, 39, 16, -0.22),
      P(34, 79, 6, -0.22), P(22, 76, 6, 0.12), P(8, 78, 6, 0.38), P(0, 84, 6, 0)
    ];
    return `M${pt(p[0])}C${pt(p[1])} ${pt(p[2])} ${pt(p[3])}L${pt(p[4])}C${pt(p[5])} ${pt(p[6])} ${pt(p[7])}Z`;
  }
  const RIGHT = 'M60,44C68,38 82,36 94,39L94,79C82,76 68,78 60,84Z';
  const LEFT = 'M60,44C52,38 38,36 26,39L26,79C38,76 52,78 60,84Z';
  const RIGHT_EDGE = 'M60,87C68,81 82,79 94,82';
  const LEFT_EDGE = 'M60,87C52,81 38,79 26,82';
  const lineR = i => { const y = 51 + i * 7; return `M74.5,${y - 0.3}Q82,${y - 2.6} 88.5,${y - 1.6}`; };
  const lineL = i => { const y = 51 + i * 7; return `M53.5,${y + 0.5}Q43,${y - 3} 32,${y - 1.5}`; };

  function ribbonD(len) {
    const L = Math.max(0, len), b = RIB_TOP + L, n = Math.min(4, L);
    return `M${RX},${RIB_TOP}H${RX + RW}V${f(b)}L${f(RX + RW / 2)},${f(b - n)}L${RX},${f(b)}Z`;
  }
  function headPos(p) {
    const a = -Math.PI / 2 + clamp(p) * 2 * Math.PI;
    return [60 + R * Math.cos(a), 60 + R * Math.sin(a)];
  }

  /* Butun belgining SVG matni (statik eksport ham, jonli DOM ham shundan quriladi). */
  function markSVG(o) {
    const c = THEMES[o.theme] || THEMES.dark;
    const p = clamp(o.progress ?? 0.68);
    const tile = o.variant !== 'bare';
    const [hx, hy] = headPos(p);
    const lines = [0, 1, 2, 3];
    const id = o.uid || 'rt';
    const sw = o.simple ? 4.6 : 2.6, rw = o.simple ? 7 : 3.5;
    if (o.simple) lines.length = 0;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB} ${VB}" width="${o.size || 40}" height="${o.size || 40}" role="img" aria-label="Reading Tracker">
<defs>
<linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.t1}"/><stop offset="1" stop-color="${c.t2}"/></linearGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.hi}"/><stop offset="1" stop-color="${c.ink}"/></linearGradient>
<radialGradient id="${id}s" data-k="sheen" cx="0.3" cy="0.15" r="0.75"><stop offset="0" stop-color="${c.sheen}"/><stop offset="1" stop-color="${c.sheen}" stop-opacity="0"/></radialGradient>
</defs>
${tile ? `<rect x="2" y="2" width="116" height="116" rx="30" fill="url(#${id}t)"/>
<rect x="2" y="2" width="116" height="116" rx="30" fill="url(#${id}s)" data-k="sheenRect" opacity="0.55"/>
<rect x="2.5" y="2.5" width="115" height="115" rx="29.5" fill="none" stroke="${c.edge}" data-k="edge"/>` : ''}
<circle cx="60" cy="60" r="${R}" fill="none" stroke="${c.ink}" stroke-opacity="0.16" stroke-width="${rw}"/>
<circle data-k="ring" cx="60" cy="60" r="${R}" fill="none" stroke="url(#${id}r)" stroke-width="${rw}" stroke-linecap="round" stroke-dasharray="${f(CIRC)}" stroke-dashoffset="${f(CIRC * (1 - p))}" transform="rotate(-90 60 60)"${p <= 0.001 ? ' opacity="0"' : ''}/>
<ellipse cx="60" cy="90" rx="31" ry="3.2" fill="${c.shade}"/>
${o.simple ? '' : `<path d="${LEFT_EDGE}" fill="none" stroke="${c.ink}" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>
<path d="${RIGHT_EDGE}" fill="none" stroke="${c.ink}" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>`}
<path d="${LEFT}" fill="${c.page}" stroke="${c.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
<path d="${RIGHT}" fill="${c.page}" stroke="${c.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
${lines.map(i => `<path d="${lineL(i)}" fill="none" stroke="${c.ink}" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>`).join('')}
${lines.map(i => `<path d="${lineR(i)}" fill="none" stroke="${c.line}" stroke-width="2.2" stroke-linecap="round"/>`).join('')}
${lines.map(i => `<path data-k="l${i}" d="${lineR(i)}" pathLength="1" fill="none" stroke="${c.ink}" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="${f(1 - clamp(p * 4 - i))}"${p * 4 - i <= 0.02 ? ' opacity="0"' : ''}/>`).join('')}
<g data-k="ribG"><path data-k="rib" d="${ribbonD(RIB_LEN)}" fill="${c.rib}"/><path d="M${RX},${RIB_TOP}H${RX + RW}V${RIB_TOP + 3}H${RX}Z" fill="${c.ribD}"/></g>
<g data-k="leaves"></g>
<path d="M60,44V84" stroke="${c.ink}" stroke-width="${sw}" stroke-linecap="round"/>
<circle data-k="head" cx="${f(hx)}" cy="${f(hy)}" r="${o.simple ? 6 : 3.6}" fill="${c.hi}"${p <= 0.001 ? ' opacity="0"' : ''}/>
<g data-k="sparks"></g>
</svg>`;
  }

  function lockupSVG(o) {
    const c = THEMES[o.theme] || THEMES.dark;
    const s = o.size || 48;
    const w = Math.round(s * 4.6);
    const inner = markSVG({ ...o, size: s }).replace('<svg xmlns="http://www.w3.org/2000/svg" ', `<svg x="0" y="0" `);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${s}" width="${w}" height="${s}" role="img" aria-label="Reading Tracker">
${inner}
<text x="${f(s * 1.26)}" y="${f(s * 0.66)}" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-size="${f(s * 0.44)}" letter-spacing="${f(-s * 0.009)}"><tspan font-weight="800" fill="${c.word}">Reading</tspan><tspan dx="${f(s * 0.12)}" font-weight="500" fill="${c.word2}">Tracker</tspan></text>
</svg>`;
  }

  const ease = {
    io: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    out: t => 1 - (1 - t) ** 3,
    back: t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2
  };

  const CSS = `
:host{display:inline-flex;align-items:center;gap:calc(var(--s)*0.26);vertical-align:middle;-webkit-tap-highlight-color:transparent;cursor:pointer;--s:40px;line-height:1}
:host([static]){cursor:default}
:host(:focus-visible){outline:2px solid #A0BDDB;outline-offset:4px;border-radius:calc(var(--s)*0.3)}
.w{width:var(--s);height:var(--s);flex:none;transform-style:preserve-3d;will-change:transform}
.w svg{display:block;width:100%;height:100%;overflow:visible}
.wm{font-family:'Plus Jakarta Sans',Inter,system-ui,sans-serif;font-size:calc(var(--s)*0.44);letter-spacing:-0.02em;white-space:nowrap}
.wm b{font-weight:800}.wm i{font-style:normal;font-weight:500;margin-left:.27em}
`;

  const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

  class ReadingTrackerLogo extends Base {
    static get observedAttributes() { return ['progress', 'variant', 'theme', 'size', 'focusable', 'static']; }
    static svg(o = {}) { return (o.variant === 'lockup' ? lockupSVG : markSVG)({ theme: 'dark', variant: 'mark', ...o }); }
    static frameSVG(o = {}) { return frameSVG(o); }

    constructor() {
      super();
      this._root = this.attachShadow({ mode: 'open' });
      this._uid = 'rt' + Math.random().toString(36).slice(2, 8);
      this._demo = 0.64;
      this._tw = []; this._leaves = [];
      this._v = { p: 0, lp: 0, rib: RIB_LEN, sway: 0, swayV: 0, rx: 0, ry: 0, sx: 0.3, sy: 0.15, flash: 0, spark: -1 };
      this._t = { rx: 0, ry: 0, sx: 0.3, sy: 0.15 };
      this._raf = 0; this._busy = false; this._last = 0; this._visible = true;
      this._tick = this._tick.bind(this);
    }

    get progress() { return this.hasAttribute('progress') ? clamp(parseFloat(this.getAttribute('progress')) || 0) : this._demo; }
    set progress(v) { this.setAttribute('progress', String(v)); }
    get _theme() {
      const t = this.getAttribute('theme') || 'dark';
      if (t !== 'auto') return THEMES[t] ? t : 'dark';
      return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    get _reduced() { return this.hasAttribute('static') || matchMedia('(prefers-reduced-motion: reduce)').matches; }

    connectedCallback() {
      this._build();
      this._v.p = this._v.lp = this.progress;
      this._apply();
      const on = (n, h, o) => this.addEventListener(n, h, o);
      if (!this._wired) {
        this._wired = true;
        on('pointerenter', () => this._hover());
        on('pointermove', e => this._move(e));
        on('pointerleave', () => { this._t.rx = this._t.ry = 0; this._t.sx = 0.3; this._t.sy = 0.15; this._run(); });
        on('click', () => this.turn());
        on('keydown', e => { if (this.hasAttribute('focusable') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.turn(); } });
        this._mq = matchMedia('(prefers-color-scheme: light)');
        this._mq.addEventListener?.('change', () => { if (this.getAttribute('theme') === 'auto') { this._build(); this._apply(); } });
      }
      if ('IntersectionObserver' in window) {
        this._io = new IntersectionObserver(es => { this._visible = es[0].isIntersecting; if (this._visible) this._run(); });
        this._io.observe(this);
      }
      clearInterval(this._idle);
      this._idle = setInterval(() => { if (this._visible && !this._busy && !this._reduced && !this.matches(':hover')) { this._v.swayV += 26; this._run(); } }, 9000);
    }
    disconnectedCallback() { cancelAnimationFrame(this._raf); this._raf = 0; clearInterval(this._idle); this._io?.disconnect(); }

    attributeChangedCallback(n, a, b) {
      if (!this._els || a === b) return;
      if (n === 'progress') { this._v.pT = this.progress; this._reduced ? (this._v.p = this._v.lp = this.progress, this._apply()) : this._run(); return; }
      if (n === 'focusable') { this._a11y(); return; }
      this._build(); this._apply();
    }

    _a11y() {
      if (this.hasAttribute('focusable')) { this.tabIndex = 0; this.setAttribute('role', 'button'); this.setAttribute('aria-label', 'Reading Tracker'); }
      else { this.removeAttribute('tabindex'); this.removeAttribute('role'); }
    }

    _build() {
      const size = parseFloat(this.getAttribute('size')) || 40;
      const variant = this.getAttribute('variant') || 'mark';
      const theme = this._theme;
      const c = THEMES[theme];
      this.style.setProperty('--s', size + 'px');
      this._root.innerHTML = `<style>${CSS}</style><div class="w" part="mark">${markSVG({ theme, variant, progress: this.progress, size, uid: this._uid })}</div>` +
        (variant === 'lockup' ? `<span class="wm" part="wordmark"><b style="color:${c.word}">Reading</b><i style="color:${c.word2}">Tracker</i></span>` : '');
      if (variant === 'lockup') this._root.querySelector('svg').setAttribute('aria-hidden', 'true');
      const els = {};
      this._root.querySelectorAll('[data-k]').forEach(e => { els[e.dataset.k] = e; });
      els.wrap = this._root.querySelector('.w');
      this._els = els; this._c = c;
      this._leafEls = []; this._sparkEls = [];
      this._a11y();
    }

    _hover() {
      if (this._reduced || this._busy) return;
      this._busy = true;
      this._leaf(0, 900);
      this._v.swayV += 60;
      this._tween('rib', RIB_LEN, RIB_LEN - 8, 260, ease.out, () => this._tween('rib', RIB_LEN - 8, RIB_LEN, 520, ease.back));
      setTimeout(() => { this._busy = false; }, 950);
      this._run();
    }

    _move(e) {
      if (this._reduced) return;
      const r = this._els.wrap.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height);
      this._t.ry = (x - 0.5) * 22; this._t.rx = -(y - 0.5) * 18;
      this._t.sx = x; this._t.sy = y;
      this._run();
    }

    /** "Bugun o'qidim": sahifalar varaqlanadi, xatcho'p yangi joyga qo'yiladi. */
    turn() {
      if (this.hasAttribute('static')) return;
      let next = this.progress;
      if (!this.hasAttribute('progress')) {
        this._demo = this._demo >= 0.999 ? 0.12 : Math.min(1, +(this._demo + 0.12).toFixed(2));
        next = this._demo;
      }
      this.dispatchEvent(new CustomEvent('logoturn', { detail: { progress: next }, bubbles: true, composed: true }));
      if (this._reduced) { this._v.p = this._v.lp = next; this._apply(); return; }
      this._busy = true;
      const now = performance.now();
      this._tw = this._tw.filter(t => t.key !== 'rib');
      this._tween('rib', this._v.rib, 5, 220, ease.out);
      for (let i = 0; i < 4; i++) this._leaf(i * 115, 640, now);
      const settle = 4 * 115 + 560;
      setTimeout(() => {
        next = this.progress;
        this._v.pT = next;
        this._tween('rib', 5, RIB_LEN, 620, ease.back);
        this._v.swayV += 90;
        if (next >= 0.999) setTimeout(() => this._celebrate(), 420);
        setTimeout(() => { this._busy = false; }, 650);
        this._run();
      }, settle);
      this._run();
    }

    _celebrate() {
      this._tween('flash', 0, 1, 900, t => Math.sin(t * Math.PI));
      this._tween('spark', 0, 1, 750, ease.out, () => { this._v.spark = -1; });
      this._run();
    }

    _leaf(delay, dur, now = performance.now()) { this._leaves.push({ t0: now + delay, dur, a: 0 }); }
    _tween(key, from, to, dur, e = ease.io, done) {
      this._tw = this._tw.filter(t => t.key !== key);
      this._tw.push({ key, from, to, dur, e, done, t0: performance.now() });
    }
    _run() { if (!this._raf && this._visible) { this._last = performance.now(); this._raf = requestAnimationFrame(this._tick); } }

    _tick(now) {
      this._raf = 0;
      const dt = Math.min(0.05, (now - this._last) / 1000); this._last = now;
      const v = this._v, t = this._t;
      let active = false;
      // tweens
      this._tw = this._tw.filter(tw => {
        const k = clamp((now - tw.t0) / tw.dur);
        v[tw.key] = tw.from + (tw.to - tw.from) * tw.e(k);
        if (k >= 1) { tw.done && tw.done(); return false; }
        active = true; return true;
      });
      // sahifalar
      this._leaves = this._leaves.filter(l => {
        const k = clamp((now - l.t0) / l.dur);
        l.a = now < l.t0 ? -1 : ease.io(k) * Math.PI;
        if (k >= 1) return false;
        active = true; return true;
      });
      // halqa (yumshoq yetib boradi)
      if (v.pT != null) {
        const d = v.pT - v.p;
        v.p += d * Math.min(1, dt * 5);
        v.lp += (v.pT - v.lp) * Math.min(1, dt * 3.2);
        if (Math.abs(d) > 0.0008 || Math.abs(v.pT - v.lp) > 0.0008) active = true; else { v.p = v.lp = v.pT; v.pT = null; }
      }
      // xatcho'p tebranishi (so'nuvchi prujina)
      v.swayV += (-90 * v.sway - 7 * v.swayV) * dt;
      v.sway += v.swayV * dt;
      if (Math.abs(v.sway) > 0.05 || Math.abs(v.swayV) > 0.5) active = true; else { v.sway = 0; v.swayV = 0; }
      // egilish va yaltirash
      for (const k of ['rx', 'ry', 'sx', 'sy']) {
        const d = t[k] - v[k];
        v[k] += d * Math.min(1, dt * 9);
        if (Math.abs(d) > (k[0] === 's' ? 0.002 : 0.05)) active = true; else v[k] = t[k];
      }
      this._apply();
      if (active) this._raf = requestAnimationFrame(this._tick);
    }

    _apply() {
      const e = this._els, v = this._v, c = this._c;
      if (!e) return;
      const p = clamp(v.p);
      e.ring.setAttribute('stroke-dashoffset', f(CIRC * (1 - p)));
      e.ring.setAttribute('opacity', p > 0.001 ? 1 : 0);
      e.ring.setAttribute('stroke-width', f(3.5 + 2.4 * v.flash));
      const [hx, hy] = headPos(p);
      e.head.setAttribute('cx', f(hx)); e.head.setAttribute('cy', f(hy));
      e.head.setAttribute('r', f(3.6 + 2.2 * v.flash));
      e.head.setAttribute('opacity', p > 0.001 ? 1 : 0);
      for (let i = 0; i < 4; i++) {
        const r = clamp(v.lp * 4 - i);
        e['l' + i].setAttribute('stroke-dashoffset', f(1 - r));
        e['l' + i].setAttribute('opacity', r > 0.02 ? 1 : 0);
      }
      e.rib.setAttribute('d', ribbonD(v.rib));
      e.ribG.setAttribute('transform', `rotate(${f(v.sway)} ${f(RX + RW / 2)} ${RIB_TOP})`);
      if (e.edge) e.edge.setAttribute('stroke', v.flash > 0.01 ? c.ink : c.edge);
      if (e.edge) e.edge.setAttribute('stroke-opacity', v.flash > 0.01 ? f(0.25 + 0.75 * v.flash) : 1);
      if (e.sheen) { e.sheen.setAttribute('cx', f(v.sx)); e.sheen.setAttribute('cy', f(v.sy)); }
      e.wrap.style.transform = (v.rx || v.ry) ? `perspective(${f(parseFloat(this.style.getPropertyValue('--s')) * 4)}px) rotateX(${f(v.rx)}deg) rotateY(${f(v.ry)}deg)` : '';
      // sahifa elementlari
      const L = this._leaves.filter(l => l.a >= 0);
      while (this._leafEls.length < L.length) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        el.setAttribute('stroke', c.ink); el.setAttribute('stroke-width', '2.6'); el.setAttribute('stroke-linejoin', 'round');
        e.leaves.appendChild(el); this._leafEls.push(el);
      }
      this._leafEls.forEach((el, i) => {
        const l = L[i];
        if (!l) { el.setAttribute('display', 'none'); return; }
        el.removeAttribute('display');
        el.setAttribute('d', leafD(l.a));
        el.setAttribute('fill', Math.cos(l.a) >= 0 ? c.page : c.back);
      });
      // uchqunlar
      if (v.spark >= 0) {
        while (this._sparkEls.length < 8) {
          const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          el.setAttribute('fill', this._sparkEls.length % 2 ? c.rib : c.hi);
          e.sparks.appendChild(el); this._sparkEls.push(el);
        }
        this._sparkEls.forEach((el, i) => {
          const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
          const d = 6 + v.spark * 15, sz = 2.6 * (1 - v.spark * 0.6);
          const x = hx + Math.cos(ang) * d, y = hy + Math.sin(ang) * d;
          el.setAttribute('d', `M${f(x)},${f(y - sz)}L${f(x + sz * 0.6)},${f(y)}L${f(x)},${f(y + sz)}L${f(x - sz * 0.6)},${f(y)}Z`);
          el.setAttribute('opacity', f(1 - v.spark));
          el.removeAttribute('display');
        });
      } else this._sparkEls.forEach(el => el.setAttribute('display', 'none'));
    }
  }

  /* Tekshirish uchun: istalgan holatdagi kadrni statik SVG qilib chizish (Node'da ham ishlaydi). */
  function frameSVG(o) {
    const c = THEMES[o.theme || 'dark'];
    let s = markSVG({ theme: 'dark', variant: 'mark', ...o, size: o.size || 240 });
    if (o.rib != null) s = s.replace(ribbonD(RIB_LEN), ribbonD(o.rib));
    const leaves = (o.leaves || []).map(a => `<path d="${leafD(a)}" fill="${Math.cos(a) >= 0 ? c.page : c.back}" stroke="${c.ink}" stroke-width="2.6" stroke-linejoin="round"/>`).join('');
    s = s.replace('<g data-k="leaves"></g>', `<g data-k="leaves">${leaves}</g>`);
    return s;
  }

  if (typeof customElements !== 'undefined' && !customElements.get('reading-tracker-logo')) {
    customElements.define('reading-tracker-logo', ReadingTrackerLogo);
  }
  if (typeof window !== 'undefined') window.ReadingTrackerLogo = ReadingTrackerLogo;
  if (typeof module !== 'undefined') module.exports = { ReadingTrackerLogo, markSVG, lockupSVG, frameSVG, leafD };
})();
