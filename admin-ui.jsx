/* Admin building blocks + section managers */

const S = window.MuzieStore;

function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  document.body.appendChild(el); setTimeout(() => el.remove(), 2000);
}

function AutoTA({ value, onChange, className, placeholder, onKeyDown, inputRef, rows = 1, style }) {
  const r = useRef(null);
  const fit = () => { const el = r.current; if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } };
  useLayoutEffect(fit, [value]);
  useEffect(() => { const on = () => fit(); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  return <textarea ref={el => { r.current = el; if (inputRef) inputRef.current = el; }} rows={rows} className={className} value={value || ''} placeholder={placeholder} style={style}
    onChange={e => onChange(e.target.value)} onKeyDown={onKeyDown} />;
}

function Field({ label, hint, children }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
function Text({ label, hint, value, onChange, placeholder, area, rows = 4 }) {
  return (
    <Field label={label} hint={hint}>
      {area ? <textarea className="inp" rows={rows} value={value || ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input className="inp" value={value || ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </Field>
  );
}
function Switch({ label, value, onChange }) {
  return <label className="switch"><input type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)} /><b />{label}</label>;
}

function pickFiles(multiple = false) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = multiple;
    i.onchange = () => res(Array.from(i.files || [])); i.click();
  });
}
function ImagePick({ label, value, onChange, wide, max = 1600 }) {
  const pick = async () => { const [f] = await pickFiles(); if (f) onChange(await S.fileToDataURL(f, max)); };
  return (
    <Field label={label}>
      <div className="img-pick">
        <div className={'img-thumb ' + (wide ? 'wide' : '')} style={value ? { backgroundImage: `url(${value})`, borderStyle: 'solid' } : null}>{!value && 'none'}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn sm" onClick={pick}>Upload</button>
            {value && <button type="button" className="btn sm ghost danger" onClick={() => onChange('')}>Remove</button>}
          </div>
          <input className="inp" style={{ fontSize: 13, padding: '7px 10px' }} placeholder="…or paste an image URL" value={value && !value.startsWith('data:') ? value : ''} onChange={e => onChange(e.target.value)} />
        </div>
      </div>
    </Field>
  );
}

/* ---------- Generic list manager ---------- */
function ListManager({ items, onChange, newItem, summary, render, addLabel = 'Add', emptyText = 'Nothing here yet.' }) {
  const [open, setOpen] = useState(null);
  const set = (id, patch) => onChange(items.map(it => it.id === id ? { ...it, ...patch } : it));
  const move = (i, d) => { const a = [...items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const del = id => { if (confirm('Delete this item?')) onChange(items.filter(it => it.id !== id)); };
  const add = () => { const it = { id: S.uid(), ...newItem() }; onChange([it, ...items]); setOpen(it.id); };
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}><button className="btn primary" onClick={add}>＋ {addLabel}</button></div>
      {!items.length && <div className="empty">{emptyText}</div>}
      <div className="rows">
        {items.map((it, i) => {
          const s = summary(it);
          return (
            <div className="row" key={it.id}>
              <div className="row-head" onClick={() => setOpen(open === it.id ? null : it.id)}>
                {s.thumb !== undefined && <div className="img-thumb" style={{ width: 44, height: 44, borderRadius: 8, ...(s.thumb ? { backgroundImage: `url(${s.thumb})`, borderStyle: 'solid' } : {}) }} />}
                <div className="t"><b>{s.title || 'Untitled'}</b><small>{s.sub}</small></div>
                <div className="acts" onClick={e => e.stopPropagation()}>
                  <button className="ibtn" title="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className="ibtn" title="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button className="ibtn del" title="Delete" onClick={() => del(it.id)}>✕</button>
                </div>
                <span style={{ color: 'var(--ink-3)', transform: open === it.id ? 'rotate(180deg)' : '', transition: 'transform .2s' }}>⌄</span>
              </div>
              {open === it.id && <div className="row-body">{render(it, patch => set(it.id, patch))}</div>}
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------- Chip manager (skills / interests) ---------- */
function ChipManager({ items, onChange, placeholder, withCategory, categories = [] }) {
  const [v, setV] = useState(''); const [cat, setCat] = useState(categories[0] || '');
  const add = () => { const n = v.trim(); if (!n) return; onChange([...items, { id: S.uid(), name: n, ...(withCategory ? { category: cat || 'Other' } : {}) }]); setV(''); };
  const groups = withCategory ? [...new Set([...categories, ...items.map(i => i.category || 'Other')])] : [null];
  return (
    <>
      {groups.map(g => {
        const list = items.filter(i => !withCategory || (i.category || 'Other') === g);
        if (withCategory && !list.length) return null;
        return (
          <div key={g || 'all'} style={{ marginBottom: 18 }}>
            {g && <div className="field"><span>{g}</span></div>}
            <div className="chips">{list.map(it => <span className="chip" key={it.id}>{it.name}<button onClick={() => onChange(items.filter(x => x.id !== it.id))}>✕</button></span>)}</div>
          </div>
        );
      })}
      <div className="add-inline">
        <input className="inp" placeholder={placeholder} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        {withCategory && (
          <>
            <input className="inp" style={{ maxWidth: 200 }} list="cats" placeholder="Category" value={cat} onChange={e => setCat(e.target.value)} />
            <datalist id="cats">{groups.map(g => <option key={g} value={g} />)}</datalist>
          </>
        )}
        <button className="btn primary" onClick={add}>Add</button>
      </div>
    </>
  );
}

/* ================= Pages ================= */
function Dashboard({ data, go }) {
  const pub = data.posts.filter(p => p.status === 'published').length;
  const drafts = data.posts.length - pub;
  const stats = [
    ['posts', 'Blog posts', data.posts.length], ['achievements', 'Achievements', data.achievements.length],
    ['projects', 'Projects', data.projects.length], ['skills', 'Skills', data.skills.length]
  ];
  return (
    <>
      <div className="welcome">
        <h2>Welcome back, <em>{data.profile.name}</em></h2>
        <p>Everything on your site is controlled from here. Changes save instantly and show up on the live site.</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn primary" onClick={() => go('posts/new')}>✎ Write a new post</button>
          <button className="btn" onClick={() => go('achievements')}>＋ Add achievement</button>
          <a className="btn ghost" href="index.html" target="_blank">View site ↗</a>
        </div>
      </div>
      <div className="stats">{stats.map(([k, l, n]) => <a key={k} className="stat" href={'#' + k}><b>{n}</b><span>{l}</span></a>)}</div>
      <div className="card">
        <h3>Recent posts</h3>
        <p className="hint">{pub} published · {drafts} draft{drafts === 1 ? '' : 's'}</p>
        <PostTable data={data} go={go} limit={4} />
      </div>
    </>
  );
}

function PostTable({ data, go, limit }) {
  let posts = [...data.posts].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (limit) posts = posts.slice(0, limit);
  if (!posts.length) return <div className="empty">No posts yet. Write your first one.</div>;
  const del = id => { if (confirm('Delete this post permanently?')) S.update(d => { d.posts = d.posts.filter(p => p.id !== id); }); };
  const dup = p => S.update(d => { const c = JSON.parse(JSON.stringify(p)); c.id = S.uid(); c.title += ' (copy)'; c.slug += '-copy'; c.status = 'draft'; d.posts.unshift(c); });
  return (
    <table className="ptable">
      <thead><tr><th>Title</th><th>Status</th><th>Date</th><th /></tr></thead>
      <tbody>
        {posts.map(p => (
          <tr key={p.id}>
            <td><div className="pt-title" onClick={() => go('posts/' + p.id)}>{p.title || 'Untitled'}</div><div className="pt-ex">{p.excerpt}</div></td>
            <td><span className={'status ' + p.status}>{p.status}</span></td>
            <td style={{ fontFamily: 'var(--f-mono)', fontSize: 13, color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>{fmtDate(p.date)}</td>
            <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
              <button className="ibtn" title="Edit" onClick={() => go('posts/' + p.id)}>✎</button>
              <button className="ibtn" title="Duplicate" onClick={() => dup(p)}>⧉</button>
              {p.status === 'published' && <a className="ibtn" title="View" href={'index.html#/blog/' + p.slug} target="_blank" style={{ textDecoration: 'none' }}>↗</a>}
              <button className="ibtn del" title="Delete" onClick={() => del(p.id)}>✕</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ProfilePage({ data }) {
  const p = data.profile;
  const set = (k, v) => S.update(d => { d.profile[k] = v; });
  return (
    <>
      <div className="card">
        <h3>Identity</h3><p className="hint">Shown in the hero, about section and footer.</p>
        <div className="grid2">
          <Text label="Name" value={p.name} onChange={v => set('name', v)} />
          <Text label="Role / title" value={p.role} onChange={v => set('role', v)} />
        </div>
        <Text label="Hero tagline" hint="Wrap a word in *asterisks* to make it glow." value={p.tagline} onChange={v => set('tagline', v)} />
        <Text label="Big hero words (Ink concept)" hint="One word per line — these become the giant flashlight-lit type." area rows={3} value={p.heroWords} onChange={v => set('heroWords', v)} />
        <div className="grid2">
          <Text label="Location" value={p.location} onChange={v => set('location', v)} />
          <Field label="Status"><div style={{ paddingTop: 8 }}><Switch label="Show “Open to opportunities”" value={p.available} onChange={v => set('available', v)} /></div></Field>
        </div>
      </div>
      <div className="card">
        <h3>About</h3><p className="hint">Separate paragraphs with a blank line. The first paragraph is shown large. Supports **bold**, *italic* and [links](https://…).</p>
        <Text label="Description" area rows={8} value={p.about} onChange={v => set('about', v)} />
        <Text label="Now" hint="What you're up to right now — one line." value={p.now} onChange={v => set('now', v)} />
        <ImagePick label="Portrait photo" value={p.avatar} onChange={v => set('avatar', v)} max={900} />
      </div>
    </>
  );
}

function AchievementsPage({ data }) {
  return <ListManager items={data.achievements} addLabel="Add achievement" emptyText="No achievements yet."
    onChange={v => S.update(d => { d.achievements = v; })}
    newItem={() => ({ year: String(new Date().getFullYear()), title: 'New achievement', org: '', desc: '' })}
    summary={a => ({ title: a.title, sub: [a.year, a.org].filter(Boolean).join(' · ') })}
    render={(a, set) => (<>
      <div className="grid3"><Text label="Year" value={a.year} onChange={v => set({ year: v })} /><div style={{ gridColumn: 'span 2' }}><Text label="Title" value={a.title} onChange={v => set({ title: v })} /></div></div>
      <Text label="Organisation / event" value={a.org} onChange={v => set({ org: v })} />
      <Text label="Description" area rows={3} value={a.desc} onChange={v => set({ desc: v })} />
    </>)} />;
}

function ProjectsPage({ data }) {
  return <ListManager items={data.projects} addLabel="Add project" emptyText="No projects yet."
    onChange={v => S.update(d => { d.projects = v; })}
    newItem={() => ({ title: 'New project', year: String(new Date().getFullYear()), desc: '', tags: [], url: '', cover: '' })}
    summary={p => ({ title: p.title, sub: [p.year, (p.tags || []).join(', ')].filter(Boolean).join(' · '), thumb: p.cover || '' })}
    render={(p, set) => (<>
      <div className="grid3"><div style={{ gridColumn: 'span 2' }}><Text label="Title" value={p.title} onChange={v => set({ title: v })} /></div><Text label="Year" value={p.year} onChange={v => set({ year: v })} /></div>
      <Text label="Description" area rows={3} value={p.desc} onChange={v => set({ desc: v })} />
      <div className="grid2">
        <Text label="Link" placeholder="https://" value={p.url} onChange={v => set({ url: v })} />
        <Text label="Tags" hint="Comma separated" value={(p.tags || []).join(', ')} onChange={v => set({ tags: v.split(',').map(s => s.trim()).filter(Boolean) })} />
      </div>
      <ImagePick label="Cover image (shown on hover)" wide value={p.cover} onChange={v => set({ cover: v })} max={1000} />
    </>)} />;
}

function SkillsPage({ data }) {
  return (
    <div className="card"><h3>Skills</h3><p className="hint">Grouped by category on the site, and scroll past in the giant marquee.</p>
      <ChipManager withCategory categories={['Engineering', 'Design', 'Other']} items={data.skills} placeholder="Add a skill…" onChange={v => S.update(d => { d.skills = v; })} />
    </div>
  );
}
function InterestsPage({ data }) {
  return (
    <div className="card"><h3>Interests</h3><p className="hint">Floating pills on the home page.</p>
      <ChipManager items={data.interests} placeholder="Add an interest…" onChange={v => S.update(d => { d.interests = v; })} />
    </div>
  );
}

function ContactPage({ data }) {
  return (
    <>
      <div className="card"><h3>Email</h3><p className="hint">The big glowing address in the contact section.</p>
        <Text label="Email" value={data.profile.email} onChange={v => S.update(d => { d.profile.email = v; })} />
      </div>
      <h3 style={{ fontFamily: 'var(--f-display)', fontWeight: 500, margin: '30px 0 0' }}>Social links</h3>
      <ListManager items={data.contacts} addLabel="Add link" onChange={v => S.update(d => { d.contacts = v; })}
        newItem={() => ({ label: 'New link', url: 'https://' })}
        summary={c => ({ title: c.label, sub: c.url })}
        render={(c, set) => <div className="grid2"><Text label="Label" value={c.label} onChange={v => set({ label: v })} /><Text label="URL" value={c.url} onChange={v => set({ url: v })} /></div>} />
    </>
  );
}

function AppearancePage({ data }) {
  const s = data.settings;
  const set = (k, v) => S.update(d => { d.settings[k] = v; });
  const heroes = [['sky', 'Sky', 'Parallax starfield, shooting stars, a glowing moon. Headline tagline.'], ['ink', 'Ink', 'Giant outlined words that light up under a cursor-driven flashlight.'], ['orbit', 'Orbit', 'Your skills & interests orbit a glowing core around your name.']];
  return (
    <>
      <div className="card"><h3>Hero concept</h3><p className="hint">Pick the first thing visitors see.</p>
        <div className="grid3">
          {heroes.map(([k, l, d]) => (
            <button key={k} onClick={() => set('hero', k)} className="stat" style={{ textAlign: 'left', cursor: 'pointer', background: s.hero === k ? 'color-mix(in oklab, var(--accent) 10%, var(--bg-2))' : undefined, borderColor: s.hero === k ? 'var(--accent)' : undefined }}>
              <b style={{ fontSize: 28 }}>{l}</b><p style={{ color: 'var(--ink-3)', fontSize: 14, margin: '8px 0 0', lineHeight: 1.45 }}>{d}</p>
            </button>
          ))}
        </div>
      </div>
      <div className="card"><h3>Accent glow</h3><p className="hint">The single vivid color used across the whole site.</p>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {['#62F0FF', '#B6FF3B', '#FF4FD8', '#FFB23F', '#8C7BFF'].map(c => (
            <button key={c} onClick={() => set('accent', c)} style={{ width: 44, height: 44, borderRadius: 12, border: s.accent === c ? '2px solid #fff' : '1px solid var(--line-2)', background: c, cursor: 'pointer', boxShadow: s.accent === c ? `0 0 20px ${c}` : 'none' }} />
          ))}
          <input type="color" value={s.accent} onChange={e => set('accent', e.target.value)} style={{ width: 44, height: 44, border: 0, background: 'none', cursor: 'pointer' }} />
        </div>
      </div>
      <div className="card"><h3>Intro</h3><p className="hint">The handwritten “muzie” loading animation.</p>
        <Switch label="Play intro on the home page" value={s.loader} onChange={v => set('loader', v)} />
      </div>
    </>
  );
}

function DataPage() {
  const exp = () => { const b = new Blob([JSON.stringify(S.get(), null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'muzie-site-backup.json'; a.click(); };
  const imp = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json'; i.onchange = async () => { try { const d = JSON.parse(await i.files[0].text()); if (S.save(d)) toast('Imported ✓'); } catch (e) { alert('Not a valid backup file.'); } }; i.click(); };
  const size = (new Blob([JSON.stringify(S.get())]).size / 1024).toFixed(0);
  return (
    <>
      <div className="card"><h3>Backup</h3><p className="hint">Download everything (posts, images, settings) as a single file, or restore from one.</p>
        <div style={{ display: 'flex', gap: 10 }}><button className="btn primary" onClick={exp}>Export backup</button><button className="btn" onClick={imp}>Import backup</button></div>
        <p className="hint" style={{ marginTop: 14, marginBottom: 0 }}>Current size: {size} KB</p>
      </div>
      <div className="card"><h3>Reset</h3><p className="hint">Restore the demo content. This cannot be undone.</p>
        <button className="btn danger" onClick={() => { if (confirm('Reset all content to the demo defaults?')) { S.reset(); toast('Reset ✓'); } }}>Reset to defaults</button>
      </div>
    </>
  );
}

Object.assign(window, { toast, AutoTA, Field, Text, Switch, ImagePick, pickFiles, ListManager, ChipManager, Dashboard, PostTable, ProfilePage, AchievementsPage, ProjectsPage, SkillsPage, InterestsPage, ContactPage, AppearancePage, DataPage });
