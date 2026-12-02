/* Three hero concepts: SKY (starfield), INK (flashlight type), ORBIT (orbiting universe) */

function Tagline({ text }) {
  // *word* → glowing serif italic accent
  const parts = String(text || '').split(/(\*[^*]+\*)/g);
  return <>{parts.map((p, i) => /^\*[^*]+\*$/.test(p) ? <span key={i} className="accent-word">{p.slice(1, -1)}</span> : <React.Fragment key={i}>{p}</React.Fragment>)}</>;
}

function HeroFoot({ profile }) {
  return (
    <div className="hero-foot">
      <div className="scroll-cue rise" style={{ transitionDelay: '.9s' }}><span />Scroll</div>
      <div className="eyebrow rise" style={{ transitionDelay: '1s' }}>
        <span>{profile.location}</span>
      </div>
    </div>
  );
}

/* ---------------- SKY ---------------- */
function useStarfield(canvasRef, accent) {
  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d');
    let w, h, dpr, stars = [], shoots = [], raf, mx = 0, my = 0, tx = 0, ty = 0, scrollY = 0;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / 2600);
      stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random() ** 2, tw: Math.random() * Math.PI * 2, s: .4 + Math.random() * 1.2, a: Math.random() < .06 }));
    };
    const onMove = e => { mx = (e.clientX / w - .5); my = (e.clientY / h - .5); };
    const onScroll = () => { scrollY = window.scrollY; };
    resize();
    window.addEventListener('resize', resize); window.addEventListener('mousemove', onMove); window.addEventListener('scroll', onScroll, { passive: true });
    let last = performance.now(), nextShoot = 900;
    const draw = now => {
      const dt = Math.min(50, now - last); last = now;
      tx += (mx - tx) * .05; ty += (my - ty) * .05;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.tw += dt * .002 * (0.5 + s.z);
        const depth = 8 + s.z * 70;
        let x = (s.x - tx * depth) % w; if (x < 0) x += w;
        let y = (s.y - ty * depth - scrollY * s.z * .4) % h; if (y < 0) y += h;
        const a = (.25 + .75 * s.z) * (.6 + .4 * Math.sin(s.tw));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.a ? accent : '#fff';
        const r = s.s * (.5 + s.z * 1.2);
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
        if (s.z > .85) { ctx.globalAlpha = a * .15; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.283); ctx.fill(); }
      }
      nextShoot -= dt;
      if (nextShoot < 0) {
        nextShoot = 1800 + Math.random() * 3200;
        const ang = Math.PI * (.12 + Math.random() * .12);
        shoots.push({ x: Math.random() * w * .8, y: Math.random() * h * .4, vx: Math.cos(ang), vy: Math.sin(ang), life: 0, len: 120 + Math.random() * 160, sp: .9 + Math.random() * .6 });
      }
      shoots = shoots.filter(sh => sh.life < 1);
      for (const sh of shoots) {
        sh.life += dt / 1100;
        const d = sh.life * 900 * sh.sp;
        const hx = sh.x + sh.vx * d, hy = sh.y + sh.vy * d;
        const g = ctx.createLinearGradient(hx, hy, hx - sh.vx * sh.len, hy - sh.vy * sh.len);
        g.addColorStop(0, accent); g.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.sin(sh.life * Math.PI);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - sh.vx * sh.len, hy - sh.vy * sh.len); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 1.6, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('mousemove', onMove); window.removeEventListener('scroll', onScroll); };
  }, [accent]);
}

function HeroSky({ data }) {
  const ref = useRef(null);
  const moon = useRef(null);
  const p = data.profile;
  useStarfield(ref, data.settings.accent);
  useEffect(() => {
    const onMove = e => { if (moon.current) moon.current.style.transform = `translate(${(e.clientX / innerWidth - .5) * -30}px, ${(e.clientY / innerHeight - .5) * -30}px)`; };
    window.addEventListener('mousemove', onMove); return () => window.removeEventListener('mousemove', onMove);
  }, []);
  return (
    <section className="hero" data-screen-label="Hero — Sky">
      <canvas ref={ref} className="hero-canvas" />
      <div className="sky-moon" ref={moon} />
      <div className="eyebrow rise" style={{ transitionDelay: '.1s' }}>
        {p.available && <span className="pill-live"><i />Open to opportunities</span>}
        <span>{p.role}</span>
      </div>
      <h1 className="sky-h1 rise" style={{ transitionDelay: '.25s' }}><Tagline text={p.tagline} /></h1>
      <HeroFoot profile={p} />
    </section>
  );
}

/* ---------------- INK (flashlight typography) ---------------- */
function HeroInk({ data }) {
  const p = data.profile;
  const lines = String(p.heroWords || 'DESIGN\nCODE').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 5);
  const wrap = useRef(null), glow = useRef(null);
  const [fs, setFs] = useState(160);

  useLayoutEffect(() => {
    const fit = () => {
      const el = wrap.current; if (!el) return;
      const W = el.clientWidth;
      const probe = document.createElement('span');
      probe.className = 'ink-line'; probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;display:inline-block';
      document.body.appendChild(probe);
      let max = 1;
      lines.forEach(l => { probe.textContent = l; max = Math.max(max, probe.getBoundingClientRect().width); });
      probe.remove();
      const byW = (W / max) * 100 * 0.98;
      const byH = ((innerHeight - 260) / lines.length) / 0.84;
      setFs(Math.max(48, Math.min(byW, byH)));
    };
    fit(); document.fonts && document.fonts.ready.then(fit);
    window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, [p.heroWords]);

  useEffect(() => {
    let mx = innerWidth * .5, my = innerHeight * .45, cx = mx, cy = my, raf, t = 0;
    let moved = false;
    const onMove = e => { mx = e.clientX; my = e.clientY; moved = true; };
    window.addEventListener('mousemove', onMove);
    const loop = () => {
      t += .012;
      if (!moved) { mx = innerWidth * (.5 + .32 * Math.cos(t)); my = innerHeight * (.48 + .18 * Math.sin(t * 1.7)); }
      cx += (mx - cx) * .12; cy += (my - cy) * .12;
      if (glow.current) glow.current.style.transform = `translate(${cx}px, ${cy}px)`;
      const ls = wrap.current ? wrap.current.querySelectorAll('.ink-line') : [];
      ls.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (cx - r.left) + 'px');
        el.style.setProperty('--my', (cy - r.top) + 'px');
        const dir = i % 2 ? -1 : 1;
        el.style.transform = `translateX(${dir * ((cx / innerWidth) - .5) * 40 - dir * window.scrollY * .25}px)`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('mousemove', onMove); };
  }, []);

  return (
    <section className="hero ink-hero" data-screen-label="Hero — Ink">
      <div className="ink-glow" ref={glow} />
      <div className="eyebrow rise" style={{ transitionDelay: '.1s', marginBottom: 24 }}>
        {p.available && <span className="pill-live"><i />Open to opportunities</span>}
        <span>{p.role}</span>
      </div>
      <div className="ink-stack rise" ref={wrap} style={{ transitionDelay: '.25s', '--r': (fs * 1.6) + 'px' }}>
        {lines.map((l, i) => (
          <span key={i} className="ink-line" style={{ fontSize: fs }}>
            <span className="o">{l}</span><span className="f" aria-hidden="true">{l}</span>
          </span>
        ))}
      </div>
      <div className="hero-foot" style={{ marginTop: 28 }}>
        <p className="ink-tag rise" style={{ transitionDelay: '.5s' }}><Tagline text={p.tagline} /></p>
        <div className="scroll-cue rise" style={{ transitionDelay: '.9s' }}><span />Move your cursor</div>
      </div>
    </section>
  );
}

/* ---------------- ORBIT ---------------- */
function HeroOrbit({ data }) {
  const p = data.profile;
  const items = useMemo(() => {
    const a = data.skills.map(s => s.name), b = data.interests.map(s => s.name);
    return [...a, ...b].slice(0, 18);
  }, [data.skills, data.interests]);
  const stage = useRef(null);

  useEffect(() => {
    let raf, t = 0, mx = 0, my = 0, tx = 0, ty = 0;
    const onMove = e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; };
    window.addEventListener('mousemove', onMove);
    const loop = () => {
      t += .0026; tx += (mx - tx) * .04; ty += (my - ty) * .04;
      const el = stage.current; if (!el) return;
      const W = el.clientWidth, H = el.clientHeight;
      const nodes = el.querySelectorAll('.orbit-item');
      const tilt = .32 + ty * .5;
      nodes.forEach((n, i) => {
        const ring = i % 3;
        const R = Math.min(W * .46, 720) * (0.55 + ring * .22);
        const speed = 1 - ring * .25;
        const ang = (i / nodes.length) * Math.PI * 2 * 3 + t * speed * (ring % 2 ? -1 : 1) + tx * 1.2;
        const x = Math.cos(ang) * R;
        const z = Math.sin(ang);
        const y = z * R * tilt - (ring - 1) * 30;
        const sc = .7 + (z + 1) * .3;
        n.style.transform = `translate(-50%,-50%) translate(${x}px, ${y}px) scale(${sc})`;
        n.style.opacity = .25 + (z + 1) * .375;
        n.style.zIndex = z > 0 ? 3 : 1;
        n.style.filter = z < -.3 ? `blur(${(-z - .3) * 3}px)` : 'none';
      });
      el.querySelectorAll('.orbit-ring').forEach((r, k) => {
        const R = Math.min(W * .46, 720) * (0.55 + k * .22);
        r.style.width = R * 2 + 'px'; r.style.height = R * 2 * tilt + 'px';
        r.style.transform = `translate(-50%,-50%) translateY(${-(k - 1) * 30}px)`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('mousemove', onMove); };
  }, [items.length]);

  return (
    <section className="hero orbit-hero" data-screen-label="Hero — Orbit">
      <div className="orbit-stage" ref={stage}>
        {[0, 1, 2].map(k => <div key={k} className="orbit-ring" />)}
        <div className="orb" style={{ zIndex: 2 }} />
        {items.map((t, i) => <span key={i} className="orbit-item">{t}</span>)}
      </div>
      <div className="eyebrow rise" style={{ transitionDelay: '.1s', justifyContent: 'center', marginBottom: 10 }}>
        {p.available && <span className="pill-live"><i />Open to opportunities</span>}
        <span>{p.role}</span>
      </div>
      <h1 className="orbit-name rise" data-t={p.name} style={{ transitionDelay: '.2s' }}>{p.name}</h1>
      <p className="orbit-tag rise" style={{ transitionDelay: '.45s' }}><Tagline text={p.tagline} /></p>
      <HeroFoot profile={p} />
    </section>
  );
}

Object.assign(window, { HeroSky, HeroInk, HeroOrbit, Tagline });
