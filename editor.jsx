/* Block-based blog editor */

const BLOCK_TYPES = [
  { type: 'p', label: 'Paragraph', icon: '¶', make: () => ({ text: '' }) },
  { type: 'h2', label: 'Heading', icon: 'H2', make: () => ({ text: '' }) },
  { type: 'h3', label: 'Subheading', icon: 'H3', make: () => ({ text: '' }) },
  { type: 'image', label: 'Image', icon: '▣', make: () => ({ src: '', caption: '', wide: false }) },
  { type: 'gallery', label: 'Gallery', icon: '▦', make: () => ({ images: [], caption: '' }) },
  { type: 'quote', label: 'Quote', icon: '❝', make: () => ({ text: '', cite: '' }) },
  { type: 'list', label: 'List', icon: '•', make: () => ({ items: '', ordered: false }) },
  { type: 'code', label: 'Code', icon: '</>', make: () => ({ code: '', lang: 'js' }) },
  { type: 'callout', label: 'Callout', icon: '!', make: () => ({ text: '', tone: 'tip' }) },
  { type: 'bookmark', label: 'Link card', icon: '↗', make: () => ({ url: '', title: '', desc: '', image: '' }) },
  { type: 'embed', label: 'Embed', icon: '▶', make: () => ({ url: '', caption: '' }) },
  { type: 'divider', label: 'Divider', icon: '—', make: () => ({}) }
];
const TYPE_LABEL = Object.fromEntries(BLOCK_TYPES.map(t => [t.type, t.label]));
const newBlock = type => ({ id: S.uid(), type, ...BLOCK_TYPES.find(t => t.type === type).make() });

/* -------- Inserter (+ between blocks) -------- */
function Inserter({ onPick, last }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', off); return () => document.removeEventListener('mousedown', off);
  }, [open]);
  return (
    <div className={'inserter ' + (open ? 'open ' : '') + (last ? 'last' : '')} ref={ref}>
      <button className="plus" title="Add block" onClick={() => setOpen(o => !o)}>+</button>
      {open && (
        <div className="menu">
          {BLOCK_TYPES.map(t => <button key={t.type} onClick={() => { onPick(t.type); setOpen(false); }}><i>{t.icon}</i>{t.label}</button>)}
        </div>
      )}
    </div>
  );
}

/* -------- Image drop helper -------- */
function DropZone({ onFiles, multiple, children }) {
  const [over, setOver] = useState(false);
  return (
    <div className={'drop-zone ' + (over ? 'over' : '')}
      onClick={async () => { const f = await pickFiles(multiple); if (f.length) onFiles(f); }}
      onDragOver={e => { e.preventDefault(); e.stopPropagation(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); e.stopPropagation(); setOver(false); const f = Array.from(e.dataTransfer.files).filter(x => x.type.startsWith('image/')); if (f.length) onFiles(f); }}>
      {children}
    </div>
  );
}

/* -------- Block editors -------- */
function TextBlock({ b, set, cls, placeholder, onEnter, onBackspaceEmpty, onSlash, focusRef }) {
  const onKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey && onEnter) { e.preventDefault(); onEnter(); }
    if (e.key === 'Backspace' && !b.text && onBackspaceEmpty) { e.preventDefault(); onBackspaceEmpty(); }
  };
  return <AutoTA inputRef={focusRef} className={'ce ' + cls} value={b.text} placeholder={placeholder} onKeyDown={onKeyDown}
    onChange={v => { set({ text: v }); if (onSlash) onSlash(v); }} />;
}

function BlockEditor({ b, set, onEnter, onBackspaceEmpty, onSlash, focusRef }) {
  switch (b.type) {
    case 'p': return <TextBlock {...{ b, set, onEnter, onBackspaceEmpty, onSlash, focusRef }} cls="ce-p" placeholder="Write something… or type / for blocks" />;
    case 'h2': return <TextBlock {...{ b, set, onEnter, onBackspaceEmpty, focusRef }} cls="ce-h2" placeholder="Heading" />;
    case 'h3': return <TextBlock {...{ b, set, onEnter, onBackspaceEmpty, focusRef }} cls="ce-h3" placeholder="Subheading" />;
    case 'quote': return (
      <div style={{ padding: '10px 0' }}>
        <AutoTA inputRef={focusRef} className="ce ce-quote" value={b.text} placeholder="A memorable line…" onChange={v => set({ text: v })} />
        <input className="ce" style={{ textAlign: 'center', fontFamily: 'var(--f-mono)', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-3)' }} placeholder="— who said it (optional)" value={b.cite || ''} onChange={e => set({ cite: e.target.value })} />
      </div>
    );
    case 'list': return (
      <div className="blk-box">
        <div className="bb-row" style={{ marginBottom: 8 }}>
          <div className="seg"><button className={!b.ordered ? 'on' : ''} onClick={() => set({ ordered: false })}>• Bullets</button><button className={b.ordered ? 'on' : ''} onClick={() => set({ ordered: true })}>1. Numbered</button></div>
          <small style={{ color: 'var(--ink-3)' }}>One item per line</small>
        </div>
        <AutoTA inputRef={focusRef} className="ce ce-list" value={b.items} placeholder={'First item\nSecond item'} onChange={v => set({ items: v })} />
      </div>
    );
    case 'code': return (
      <div style={{ margin: '8px 0' }}>
        <div className="bb-row" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 6 }}>
          <input className="inp" style={{ width: 140, fontSize: 12, padding: '5px 9px', fontFamily: 'var(--f-mono)' }} placeholder="language" value={b.lang || ''} onChange={e => set({ lang: e.target.value })} />
        </div>
        <AutoTA inputRef={focusRef} className="ce ce-code" value={b.code} placeholder="// paste or write code" onChange={v => set({ code: v })}
          onKeyDown={e => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart; const v = t.value.slice(0, s) + '  ' + t.value.slice(t.selectionEnd); set({ code: v }); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; }); } }} />
      </div>
    );
    case 'callout': return (
      <div className="blk-box" style={{ borderColor: 'color-mix(in oklab, var(--accent) 35%, transparent)' }}>
        <div className="seg" style={{ marginBottom: 8 }}>{[['note', 'Note'], ['tip', 'Tip'], ['warn', 'Heads up']].map(([k, l]) => <button key={k} className={b.tone === k ? 'on' : ''} onClick={() => set({ tone: k })}>{l}</button>)}</div>
        <AutoTA inputRef={focusRef} className="ce ce-p" style={{ fontSize: 17 }} value={b.text} placeholder="Callout text…" onChange={v => set({ text: v })} />
      </div>
    );
    case 'image': return (
      <div style={{ margin: '10px 0' }}>
        {b.src ? (
          <div className="img-edit">
            <img src={b.src} alt="" />
            <div className="bb-row" style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <input className="inp" style={{ flex: 1, minWidth: 200, fontSize: 14, padding: '8px 11px' }} placeholder="Caption (optional)" value={b.caption || ''} onChange={e => set({ caption: e.target.value })} />
              <div className="seg"><button className={!b.wide ? 'on' : ''} onClick={() => set({ wide: false })}>Normal</button><button className={b.wide ? 'on' : ''} onClick={() => set({ wide: true })}>Wide</button></div>
              <button className="btn sm" onClick={async () => { const [f] = await pickFiles(); if (f) set({ src: await S.fileToDataURL(f) }); }}>Replace</button>
            </div>
          </div>
        ) : (
          <>
            <DropZone onFiles={async ([f]) => set({ src: await S.fileToDataURL(f) })}>Drop an image here, or <b style={{ color: 'var(--accent)' }}>click to upload</b></DropZone>
            <input className="inp" style={{ marginTop: 8, fontSize: 13, padding: '8px 11px' }} placeholder="…or paste an image URL and press Enter" onKeyDown={e => { if (e.key === 'Enter' && e.target.value.trim()) set({ src: e.target.value.trim() }); }} />
          </>
        )}
      </div>
    );
    case 'gallery': {
      const add = async files => { const imgs = await Promise.all(files.map(f => S.fileToDataURL(f, 1200))); set({ images: [...(b.images || []), ...imgs.map(src => ({ src }))] }); };
      return (
        <div className="blk-box">
          {!(b.images || []).length ? <DropZone multiple onFiles={add}>Drop several images, or <b style={{ color: 'var(--accent)' }}>click to choose</b></DropZone> : (
            <div className="gal-grid">
              {b.images.map((im, i) => <div key={i} className="gal-item" style={{ backgroundImage: `url(${im.src})` }}><button onClick={() => set({ images: b.images.filter((_, j) => j !== i) })}>✕</button></div>)}
              <button className="gal-add" onClick={async () => { const f = await pickFiles(true); if (f.length) add(f); }}>＋ Add</button>
            </div>
          )}
          <input className="inp" style={{ marginTop: 10 }} placeholder="Gallery caption (optional)" value={b.caption || ''} onChange={e => set({ caption: e.target.value })} />
        </div>
      );
    }
    case 'bookmark': return (
      <div className="blk-box">
        <div className="grid2" style={{ gap: 8 }}>
          <input className="inp" placeholder="https://link.com" value={b.url || ''} onChange={e => set({ url: e.target.value })} />
          <input className="inp" placeholder="Title (optional)" value={b.title || ''} onChange={e => set({ title: e.target.value })} />
        </div>
        <input className="inp" style={{ marginTop: 8 }} placeholder="Short description (optional)" value={b.desc || ''} onChange={e => set({ desc: e.target.value })} />
        <div className="bb-row" style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="btn sm" onClick={async () => { const [f] = await pickFiles(); if (f) set({ image: await S.fileToDataURL(f, 600) }); }}>{b.image ? 'Change thumbnail' : 'Add thumbnail'}</button>
          {b.image && <button className="btn sm ghost" onClick={() => set({ image: '' })}>Remove</button>}
        </div>
        {b.url && <div className="preview"><div className="prose"><Bookmark url={b.url} title={b.title} desc={b.desc} image={b.image} /></div></div>}
      </div>
    );
    case 'embed': return (
      <div className="blk-box">
        <input className="inp" placeholder="Paste a YouTube, Vimeo or X/Twitter link" value={b.url || ''} onChange={e => set({ url: e.target.value })} />
        <input className="inp" style={{ marginTop: 8 }} placeholder="Caption (optional)" value={b.caption || ''} onChange={e => set({ caption: e.target.value })} />
        {b.url && <div className="preview"><div className="prose"><Embed url={b.url} caption={b.caption} /></div></div>}
      </div>
    );
    case 'divider': return <div className="prose"><div className="blk-divider" style={{ margin: '24px auto' }}><span>✦</span></div></div>;
    default: return null;
  }
}

/* -------- Slash menu -------- */
function SlashMenu({ query, onPick, onClose }) {
  const list = BLOCK_TYPES.filter(t => t.type !== 'p' && t.label.toLowerCase().includes(query.toLowerCase()));
  const [hl, setHl] = useState(0);
  useEffect(() => setHl(0), [query]);
  useEffect(() => {
    const on = e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setHl(h => Math.min(list.length - 1, h + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setHl(h => Math.max(0, h - 1)); }
      else if (e.key === 'Enter') { if (list[hl]) { e.preventDefault(); e.stopPropagation(); onPick(list[hl].type); } }
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', on, true); return () => window.removeEventListener('keydown', on, true);
  }, [list, hl]);
  if (!list.length) return null;
  return (
    <div className="slash-menu">
      {list.map((t, i) => <button key={t.type} className={i === hl ? 'hl' : ''} onMouseEnter={() => setHl(i)} onMouseDown={e => { e.preventDefault(); onPick(t.type); }}><i>{t.icon}</i>{t.label}</button>)}
    </div>
  );
}

/* -------- Post editor -------- */
function PostEditor({ id, go }) {
  const stored = S.get().posts.find(p => p.id === id);
  const [post, setPost] = useState(stored);
  const [focus, setFocus] = useState(null);
  const [slash, setSlash] = useState(null); // {id, q}
  const [preview, setPreview] = useState(false);
  const [saved, setSaved] = useState(true);
  const [drag, setDrag] = useState(null); const [dropAt, setDropAt] = useState(null);
  const focusRefs = useRef({});
  const pendingFocus = useRef(null);
  const slugTouched = useRef(!!stored && stored.slug && stored.slug !== S.slugify(stored.title));

  useEffect(() => {
    if (!post) return;
    setSaved(false);
    const t = setTimeout(() => { S.update(d => { const i = d.posts.findIndex(p => p.id === post.id); if (i >= 0) d.posts[i] = post; }); setSaved(true); }, 450);
    return () => clearTimeout(t);
  }, [post]);

  useEffect(() => {
    if (pendingFocus.current) { const el = focusRefs.current[pendingFocus.current]; if (el) { el.focus(); const n = el.value.length; el.setSelectionRange && el.setSelectionRange(n, n); } pendingFocus.current = null; }
  });

  if (!post) return <div className="body"><div className="empty">Post not found. <a href="#posts" style={{ color: 'var(--accent)' }}>Back to posts</a></div></div>;

  const patch = p => setPost(prev => ({ ...prev, ...p }));
  const setBlocks = fn => setPost(prev => ({ ...prev, blocks: fn(prev.blocks) }));
  const setBlock = (bid, p) => setBlocks(bs => bs.map(b => b.id === bid ? { ...b, ...p } : b));
  const insertAt = (i, type) => { const nb = newBlock(type); setBlocks(bs => [...bs.slice(0, i), nb, ...bs.slice(i)]); pendingFocus.current = nb.id; setFocus(nb.id); return nb; };
  const remove = bid => setBlocks(bs => bs.filter(b => b.id !== bid));
  const move = (i, d) => setBlocks(bs => { const a = [...bs]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const dup = i => setBlocks(bs => { const c = { ...JSON.parse(JSON.stringify(bs[i])), id: S.uid() }; return [...bs.slice(0, i + 1), c, ...bs.slice(i + 1)]; });
  const turnInto = (bid, type) => setBlocks(bs => bs.map(b => {
    if (b.id !== bid) return b;
    const text = b.text || b.items || b.code || '';
    const nb = { ...newBlock(type), id: b.id };
    if ('text' in nb) nb.text = text; if ('items' in nb) nb.items = text; if ('code' in nb) nb.code = text;
    return nb;
  }));

  const publish = () => { const next = { ...post, status: post.status === 'published' ? 'draft' : 'published' }; setPost(next); toast(next.status === 'published' ? 'Published ✦ Live on your blog' : 'Moved back to drafts'); };

  // paste image anywhere in canvas → image block after focused block
  const onPaste = async e => {
    const f = Array.from(e.clipboardData.files || []).find(x => x.type.startsWith('image/'));
    if (!f) return;
    e.preventDefault();
    const src = await S.fileToDataURL(f);
    const i = Math.max(0, post.blocks.findIndex(b => b.id === focus) + 1);
    const nb = { ...newBlock('image'), src };
    setBlocks(bs => [...bs.slice(0, i || bs.length), nb, ...bs.slice(i || bs.length)]);
  };

  return (
    <>
      <div className="top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button className="btn ghost sm" onClick={() => go('posts')}>← Posts</button>
          <span className={'status ' + post.status}>{post.status}</span>
          <span className="saved">{saved ? <><i />Saved</> : 'Saving…'}</span>
        </div>
        <div className="top-actions">
          <button className="btn" onClick={() => setPreview(true)}>Preview</button>
          <button className={'btn ' + (post.status === 'published' ? '' : 'primary')} onClick={publish}>{post.status === 'published' ? 'Unpublish' : 'Publish ✦'}</button>
        </div>
      </div>
      <div className="ed">
        <div className="ed-canvas" onPaste={onPaste}>
          <div className="ed-paper">
            <AutoTA className="ed-title" value={post.title} placeholder="Post title"
              onChange={v => patch({ title: v, ...(slugTouched.current ? {} : { slug: S.slugify(v) }) })}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); const el = document.querySelector('.ed-excerpt'); el && el.focus(); } }} />
            <AutoTA className="ed-excerpt" value={post.excerpt} placeholder="A one-line summary (shown on cards)…" onChange={v => patch({ excerpt: v })}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (post.blocks[0]) { pendingFocus.current = post.blocks[0].id; setFocus(post.blocks[0].id); } else insertAt(0, 'p'); } }} />
            <Inserter onPick={t => insertAt(0, t)} />
            {post.blocks.map((b, i) => (
              <React.Fragment key={b.id}>
                <div className={'blk ' + (focus === b.id ? 'focus ' : '') + (drag === b.id ? 'dragging ' : '') + (dropAt && dropAt.id === b.id ? 'drop-' + dropAt.pos : '')}
                  onFocus={() => setFocus(b.id)}
                  onDragOver={e => { if (!drag) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); setDropAt({ id: b.id, pos: e.clientY < r.top + r.height / 2 ? 'above' : 'below' }); }}
                  onDrop={e => { if (!drag) return; e.preventDefault(); setBlocks(bs => { const from = bs.findIndex(x => x.id === drag); const item = bs[from]; const rest = bs.filter(x => x.id !== drag); let to = rest.findIndex(x => x.id === b.id); if (dropAt && dropAt.pos === 'below') to++; return [...rest.slice(0, to), item, ...rest.slice(to)]; }); setDrag(null); setDropAt(null); }}>
                  <div className="blk-gutter">
                    <button className="ibtn drag-h" title="Drag to reorder" draggable onDragStart={e => { setDrag(b.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', b.id); }} onDragEnd={() => { setDrag(null); setDropAt(null); }}>⋮⋮</button>
                    <button className="ibtn" title="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                    <button className="ibtn" title="Move down" disabled={i === post.blocks.length - 1} onClick={() => move(i, 1)}>↓</button>
                  </div>
                  <BlockEditor b={b} set={p => setBlock(b.id, p)}
                    focusRef={{ set current(el) { focusRefs.current[b.id] = el; } }}
                    onEnter={() => insertAt(i + 1, 'p')}
                    onBackspaceEmpty={() => { if (post.blocks.length > 1) { const prev = post.blocks[i - 1]; remove(b.id); if (prev) { pendingFocus.current = prev.id; setFocus(prev.id); } } }}
                    onSlash={v => setSlash(v.startsWith('/') && !v.includes(' ') ? { id: b.id, q: v.slice(1) } : null)} />
                  {slash && slash.id === b.id && <SlashMenu query={slash.q} onClose={() => setSlash(null)} onPick={t => { setBlock(b.id, { text: '' }); turnInto(b.id, t); setSlash(null); pendingFocus.current = b.id; }} />}
                  <div className="blk-tools">
                    <div className="blk-type">{TYPE_LABEL[b.type]}</div>
                    <button className="ibtn" title="Duplicate" onClick={() => dup(i)}>⧉</button>
                    <button className="ibtn del" title="Delete block" onClick={() => remove(b.id)}>✕</button>
                  </div>
                </div>
                <Inserter last={i === post.blocks.length - 1} onPick={t => insertAt(i + 1, t)} />
              </React.Fragment>
            ))}
            {!post.blocks.length && <div className="empty" style={{ marginTop: 10, cursor: 'pointer' }} onClick={() => insertAt(0, 'p')}>Click to start writing, or use ＋ to add an image, quote, code, embed…</div>}
          </div>
        </div>

        <aside className="ed-panel">
          <h4>Post settings</h4>
          <Field label="Status">
            <div className="seg"><button className={post.status === 'draft' ? 'on' : ''} onClick={() => patch({ status: 'draft' })}>Draft</button><button className={post.status === 'published' ? 'on' : ''} onClick={() => patch({ status: 'published' })}>Published</button></div>
          </Field>
          <Field label="Publish date"><input type="date" className="inp" value={post.date} onChange={e => patch({ date: e.target.value })} style={{ colorScheme: 'dark' }} /></Field>
          <Field label="URL slug" hint={'/blog/' + (post.slug || '')}><input className="inp" value={post.slug} onChange={e => { slugTouched.current = true; patch({ slug: S.slugify(e.target.value) }); }} /></Field>
          <Field label="Tags" hint="Comma separated"><input className="inp" value={(post.tags || []).join(', ')} onChange={e => patch({ tags: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></Field>
          <ImagePick label="Cover image" wide value={post.cover} onChange={v => patch({ cover: v })} />
          {focus && post.blocks.find(b => b.id === focus) && ['p', 'h2', 'h3', 'quote', 'list', 'callout', 'code'].includes(post.blocks.find(b => b.id === focus).type) && (
            <Field label="Turn selected block into">
              <select className="inp" value={post.blocks.find(b => b.id === focus).type} onChange={e => turnInto(focus, e.target.value)}>
                {['p', 'h2', 'h3', 'quote', 'list', 'callout', 'code'].map(t => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
              </select>
            </Field>
          )}
          <div className="ed-help" style={{ marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
            <b style={{ color: 'var(--ink-2)' }}>Writing tips</b><br />
            Type <code>/</code> in an empty paragraph for blocks.<br />
            <code>Enter</code> new paragraph · <code>Shift+Enter</code> line break.<br />
            <code>**bold**</code> <code>*italic*</code> <code>`code`</code><br />
            <code>[text](https://url)</code> inline link.<br />
            Paste an image straight into the editor.<br />
            Drag <code>⋮⋮</code> to reorder blocks.
          </div>
          <button className="btn danger" style={{ marginTop: 24, width: '100%', justifyContent: 'center' }} onClick={() => { if (confirm('Delete this post?')) { S.update(d => { d.posts = d.posts.filter(p => p.id !== post.id); }); go('posts'); } }}>Delete post</button>
        </aside>
      </div>

      {preview && (
        <div className="pv">
          <div className="pv-bar"><span>Preview — how readers will see it</span><button className="btn sm" onClick={() => setPreview(false)}>Close ✕</button></div>
          <div className="pv-inner">
            <div style={{ textAlign: 'center', fontFamily: 'var(--f-mono)', fontSize: 12, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 20 }}>{fmtDate(post.date)} · {readMins(post.blocks)} min read</div>
            <h1>{post.title || 'Untitled'}</h1>
            {post.excerpt && <p className="lede">{post.excerpt}</p>}
            {post.cover && <img src={post.cover} alt="" style={{ display: 'block', width: '100%', maxWidth: 1000, margin: '0 auto 60px', borderRadius: 18 }} />}
            <Blocks blocks={post.blocks} />
          </div>
        </div>
      )}
    </>
  );
}

Object.assign(window, { PostEditor, BLOCK_TYPES });
