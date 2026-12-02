/* Home sections + blog pages */

function useReveal(dep) {
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal:not(.in)').forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

function SecHead({ n, label, title, right }) {
  return (
    <div className="sec-head reveal">
      <div className="sec-idx"><b>{n}</b> / {label}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 24, flexWrap: 'wrap' }}>
        <h2 className="sec-title">{title}</h2>{right}
      </div>
    </div>
  );
}

function About({ data }) {
  const p = data.profile;
  const paras = String(p.about || '').split(/\n\s*\n/).filter(Boolean);
  return (
    <section className="sec" id="about" data-screen-label="About">
      <SecHead n="01" label="About" title={<>Hello, I'm <span className="accent-word">{p.name}</span></>} />
      <div className="about-grid">
        <div />
        <div className="about-text reveal">{paras.map((t, i) => <MD key={i} as="p" text={t} />)}</div>
        <div className="about-side reveal">
          <div className="avatar">{p.avatar ? <img src={p.avatar} alt={p.name} /> : <span>your photo</span>}</div>
          {p.now && <div className="now-box"><small>● Now</small>{p.now}</div>}
        </div>
      </div>
    </section>
  );
}

function Achievements({ data }) {
  if (!data.achievements.length) return null;
  return (
    <section className="sec" id="achievements" data-screen-label="Achievements">
      <SecHead n="02" label="Achievements" title="Milestones" />
      <div className="ach-list">
        {data.achievements.map(a => (
          <div className="ach reveal" key={a.id}>
            <div className="ach-year">{a.year}</div>
            <div><h3>{a.title}</h3>{a.desc && <p>{a.desc}</p>}</div>
            <div className="ach-org">{a.org}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Skills({ data }) {
  if (!data.skills.length) return null;
  const names = data.skills.map(s => s.name);
  const loop = [...names, ...names];
  const cats = {};
  data.skills.forEach(s => { (cats[s.category || 'Other'] = cats[s.category || 'Other'] || []).push(s); });
  return (
    <section className="sec" id="skills" data-screen-label="Skills">
      <SecHead n="03" label="Skills" title="What I work with" />
      <div className="marquee">
        <div className="marquee-track">
          {loop.map((n, i) => <React.Fragment key={i}><span>{n}</span><span className="star">✦</span></React.Fragment>)}
        </div>
      </div>
      <div className="skill-cols">
        {Object.entries(cats).map(([c, list]) => (
          <div className="skill-col reveal" key={c}><h4>{c}</h4><ul>{list.map(s => <li key={s.id}>{s.name}</li>)}</ul></div>
        ))}
      </div>
    </section>
  );
}

function Projects({ data }) {
  const prev = useRef(null);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    let x = 0, y = 0, cx = 0, cy = 0, raf;
    const mv = e => { x = e.clientX; y = e.clientY; };
    window.addEventListener('mousemove', mv);
    const loop = () => { cx += (x - cx) * .14; cy += (y - cy) * .14; if (prev.current) prev.current.style.left = (cx + 30) + 'px', prev.current.style.top = (cy - 130) + 'px'; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('mousemove', mv); };
  }, []);
  if (!data.projects.length) return null;
  const hp = data.projects.find(p => p.id === hover);
  return (
    <section className="sec" id="projects" data-screen-label="Projects">
      <SecHead n="04" label="Projects" title="Selected work" />
      <div className="proj-list">
        {data.projects.map((p, i) => (
          <a className="proj reveal" key={p.id} href={p.url || undefined} target={p.url ? '_blank' : undefined} rel="noopener"
            onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)}>
            <div className="proj-n">{String(i + 1).padStart(2, '0')} — {p.year}</div>
            <div><h3>{p.title}{p.url && <span style={{ fontSize: '.4em', verticalAlign: 'super', marginLeft: 10 }}>↗</span>}</h3>{p.desc && <p>{p.desc}</p>}</div>
            <div className="proj-tags">{(p.tags || []).map(t => <span className="tag" key={t}>{t}</span>)}</div>
          </a>
        ))}
      </div>
      <div className={'proj-preview ' + (hp ? 'show' : '')} ref={prev}>
        {hp && (hp.cover ? <img src={hp.cover} alt="" /> : <span>{hp.title} · cover image</span>)}
      </div>
    </section>
  );
}

function PostCard({ post }) {
  return (
    <a className="post-card reveal" href={'#/blog/' + post.slug}>
      <div className="post-cover" style={post.cover ? { backgroundImage: `url(${post.cover})` } : null}>
        {!post.cover && <Signature className="pc-sig" glow={false} width={6} />}
      </div>
      <div className="post-body">
        <div className="post-meta"><span>{fmtDate(post.date)}</span><span>{readMins(post.blocks)} min read</span></div>
        <h3>{post.title}</h3>
        {post.excerpt && <p>{post.excerpt}</p>}
      </div>
    </a>
  );
}

function Writing({ data }) {
  const posts = data.posts.filter(p => p.status === 'published').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  if (!posts.length) return null;
  return (
    <section className="sec" id="writing" data-screen-label="Writing">
      <SecHead n="05" label="Writing" title="From the blog" right={<a className="link-arrow" href="#/blog">All posts →</a>} />
      <div className="post-cards">{posts.map(p => <PostCard key={p.id} post={p} />)}</div>
    </section>
  );
}

function Interests({ data }) {
  if (!data.interests.length) return null;
  return (
    <section className="sec" id="interests" data-screen-label="Interests">
      <SecHead n="06" label="Interests" title="Off the clock" />
      <div className="int-cloud reveal">
        {data.interests.map((it, i) => <span className="int-pill" key={it.id} style={{ animationDelay: (i * -.7) + 's' }}>{it.name}</span>)}
      </div>
    </section>
  );
}

function Contact({ data }) {
  const p = data.profile;
  return (
    <section className="sec contact" id="contact" data-screen-label="Contact">
      <div className="contact-glow" />
      <div className="contact-kicker reveal">07 / Contact</div>
      <h2 className="contact-big reveal">Let's make<br />something <span className="accent-word">glow</span></h2>
      {p.email && <a className="contact-email reveal" href={'mailto:' + p.email}>{p.email}</a>}
      <div className="contact-links reveal">{data.contacts.map(c => <a key={c.id} href={c.url} target="_blank" rel="noopener">{c.label} ↗</a>)}</div>
    </section>
  );
}

function Footer({ data }) {
  return (
    <footer className="foot">
      <span>© {new Date().getFullYear()} {data.profile.name}</span>
      <span style={{ display: 'flex', gap: 24 }}><a href="admin.html">Admin</a><a href="#/" onClick={e => { e.preventDefault(); location.hash = '#/'; window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top ↑</a></span>
    </footer>
  );
}

/* ---------- Blog index ---------- */
function BlogIndex({ data }) {
  const posts = data.posts.filter(p => p.status === 'published').sort((a, b) => b.date.localeCompare(a.date));
  const tags = [...new Set(posts.flatMap(p => p.tags || []))];
  const [tag, setTag] = useState(null);
  const list = tag ? posts.filter(p => (p.tags || []).includes(tag)) : posts;
  useReveal(tag);
  return (
    <main className="blog-page page-in" data-screen-label="Blog">
      <div className="eyebrow rise">{posts.length} posts · notes, essays, experiments</div>
      <h1 className="blog-h rise" style={{ transitionDelay: '.1s' }}>The <em>blog</em></h1>
      {tags.length > 0 && (
        <div className="blog-tags rise" style={{ transitionDelay: '.2s' }}>
          <button className={!tag ? 'on' : ''} onClick={() => setTag(null)}>All</button>
          {tags.map(t => <button key={t} className={tag === t ? 'on' : ''} onClick={() => setTag(t)}>#{t}</button>)}
        </div>
      )}
      <div className="blog-rows">
        {list.map(p => (
          <a key={p.id} className="blog-row reveal" href={'#/blog/' + p.slug}>
            <div className="post-meta" style={{ flexDirection: 'column', gap: 6 }}><span>{fmtDate(p.date)}</span><span>{readMins(p.blocks)} min</span></div>
            <div><h2>{p.title}</h2>{p.excerpt && <p>{p.excerpt}</p>}</div>
            <div className="post-cover" style={p.cover ? { backgroundImage: `url(${p.cover})` } : null}>{!p.cover && <Signature className="pc-sig" glow={false} width={6} />}</div>
          </a>
        ))}
        {!list.length && <p style={{ color: 'var(--ink-3)', padding: '40px 0' }}>Nothing here yet.</p>}
      </div>
    </main>
  );
}

/* ---------- Single post ---------- */
function PostPage({ data, slug }) {
  const all = data.posts.filter(p => p.status === 'published').sort((a, b) => b.date.localeCompare(a.date));
  const i = all.findIndex(p => p.slug === slug);
  const post = all[i] || data.posts.find(p => p.slug === slug);
  const bar = useRef(null);
  useEffect(() => {
    const on = () => { const h = document.documentElement.scrollHeight - innerHeight; if (bar.current) bar.current.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on);
  }, [slug]);
  if (!post) return <main className="blog-page"><h1 className="blog-h">Not <em>found</em></h1><a className="link-arrow" href="#/blog">← All posts</a></main>;
  const prev = all[i + 1], next = all[i - 1];
  return (
    <main className="post-page page-in" data-screen-label={'Post — ' + post.title}>
      <div className="progress" ref={bar} style={{ width: '100%', transform: 'scaleX(0)' }} />
      <header className="post-hero">
        <div className="eyebrow rise" style={{ justifyContent: 'center' }}>
          <a className="link-arrow" href="#/blog" style={{ color: 'var(--ink-3)' }}>← Blog</a>
          <span>{fmtDate(post.date)}</span><span>{readMins(post.blocks)} min read</span>
          {(post.tags || []).map(t => <span key={t} style={{ color: 'var(--accent)' }}>#{t}</span>)}
        </div>
        <h1 className="rise" style={{ transitionDelay: '.1s' }}>{post.title}</h1>
        {post.excerpt && <p className="lede rise" style={{ transitionDelay: '.2s' }}>{post.excerpt}</p>}
      </header>
      {post.cover && <div className="post-coverbig rise" style={{ transitionDelay: '.3s' }}><img src={post.cover} alt="" /></div>}
      <div className="rise" style={{ transitionDelay: '.35s' }}><Blocks blocks={post.blocks} /></div>
      <nav className="post-end">
        {prev ? <a href={'#/blog/' + prev.slug}><small>← Older</small><b>{prev.title}</b></a> : <span />}
        {next ? <a href={'#/blog/' + next.slug} style={{ textAlign: 'right' }}><small>Newer →</small><b>{next.title}</b></a> : <span />}
      </nav>
    </main>
  );
}

Object.assign(window, { useReveal, About, Achievements, Skills, Projects, Writing, Interests, Contact, Footer, BlogIndex, PostPage });
