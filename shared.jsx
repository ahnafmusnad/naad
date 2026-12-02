/* Shared pieces: cursive signature, inline markdown, blog block renderer */
const { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } = React;

/* ---------- Store hook ---------- */
function useStore() {
  const [d, setD] = useState(window.MuzieStore.get());
  useEffect(() => window.MuzieStore.subscribe(setD), []);
  return d;
}

/* ---------- Cursive "muzie" — single continuous line, drawn like a signature ---------- */
const SIG_PATHS = [
  // lead-in → m → u → z → i → e → tail
  "M 20 300 C 50 296, 85 240, 104 186 " +
  "C 106 222, 105 258, 103 282 " +
  "C 107 232, 124 183, 148 183 C 172 183, 179 214, 177 282 " +
  "C 181 232, 197 183, 221 183 C 246 183, 251 214, 249 258 C 248 284, 262 291, 282 278 " +
  "C 293 268, 300 222, 302 186 " +
  "C 300 232, 299 282, 329 282 C 358 282, 371 240, 374 186 " +
  "C 372 232, 371 280, 394 282 C 410 283, 422 268, 432 254 " +
  "C 438 236, 436 194, 452 187 C 470 181, 488 194, 508 186 " +
  "C 492 214, 472 250, 456 278 " +
  "C 482 268, 504 284, 503 314 C 502 350, 470 364, 464 342 C 458 318, 500 292, 542 276 " +
  "C 553 262, 560 222, 565 186 " +
  "C 562 232, 560 280, 581 282 C 596 283, 606 274, 618 262 " +
  "C 642 250, 672 230, 670 205 C 668 184, 641 185, 633 211 C 623 246, 636 283, 667 283 " +
  "C 702 283, 730 252, 760 228 C 790 205, 830 214, 842 236",
  // i-dot
  "M 572 140 C 576 136, 581 138, 579 143 C 577 147, 571 146, 572 140"
];

function Signature({ animate = false, duration = 2600, delay = 0, onDone, stroke = 'currentColor', width = 7, glow = true, className = '', style = {} }) {
  const refs = useRef([]);
  const [ready, setReady] = useState(!animate);

  useLayoutEffect(() => {
    if (!animate) return;
    const paths = refs.current.filter(Boolean);
    const lens = paths.map(p => p.getTotalLength());
    paths.forEach((p, i) => { p.style.strokeDasharray = lens[i] + ' ' + lens[i]; p.style.strokeDashoffset = lens[i]; });
    setReady(true);
    const mainDur = duration * 0.88, dotDur = duration * 0.12;
    let raf, t0;
    // handwriting-ish easing: slow start, steady middle, decel at the end
    const io = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const ease = t => 0.65 * t + 0.35 * io(t);
    const step = now => {
      if (!t0) t0 = now;
      const el = now - t0 - delay;
      if (el < 0) { raf = requestAnimationFrame(step); return; }
      const a = Math.min(1, el / mainDur);
      paths[0].style.strokeDashoffset = lens[0] * (1 - ease(a));
      if (paths[1]) {
        const b = Math.max(0, Math.min(1, (el - mainDur) / dotDur));
        paths[1].style.strokeDashoffset = lens[1] * (1 - b);
      }
      if (el < duration) raf = requestAnimationFrame(step);
      else onDone && onDone();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animate]);

  return (
    <svg className={className} viewBox="0 110 880 280" style={{ overflow: 'visible', ...style, opacity: ready ? 1 : 0 }} aria-label="muzie">
      {glow && (
        <defs>
          <filter id="sigglow" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
      )}
      <g transform="translate(64,0) skewX(-13)" filter={glow ? 'url(#sigglow)' : undefined}>
        {SIG_PATHS.map((d, i) => (
          <path key={i} ref={el => (refs.current[i] = el)} d={d} fill="none" stroke={stroke}
            strokeWidth={i === 1 ? width * 1.25 : width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>
    </svg>
  );
}

/* ---------- Inline markdown: **bold** *italic* `code` [text](url) ---------- */
function escapeHTML(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function mdInline(s) {
  let h = escapeHTML(s);
  h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
  h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  h = h.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  h = h.replace(/\n/g, '<br/>');
  return h;
}
const MD = ({ text, as = 'span', className }) => React.createElement(as, { className, dangerouslySetInnerHTML: { __html: mdInline(text) } });

/* ---------- Embeds ---------- */
function parseEmbed(url) {
  if (!url) return null;
  let m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{6,})/);
  if (m) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${m[1]}` };
  m = url.match(/vimeo\.com\/(\d+)/);
  if (m) return { kind: 'vimeo', src: `https://player.vimeo.com/video/${m[1]}` };
  m = url.match(/(?:twitter\.com|x\.com)\/([^/]+)\/status\/(\d+)/);
  if (m) return { kind: 'tweet', user: m[1], id: m[2], url };
  return { kind: 'link', url };
}
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }

function Embed({ url, caption }) {
  const e = parseEmbed(url);
  if (!e) return <div className="blk-empty">Embed — paste a YouTube, Vimeo or X/Twitter link</div>;
  if (e.kind === 'youtube' || e.kind === 'vimeo') return (
    <figure className="blk-embed">
      <div className="ratio"><iframe src={e.src} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title="embed" /></div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
  if (e.kind === 'tweet') return (
    <a className="blk-tweet" href={e.url} target="_blank" rel="noopener">
      <span className="tw-x">𝕏</span>
      <span><b>@{e.user}</b><small>View post on X →</small></span>
      {caption && <em>{caption}</em>}
    </a>
  );
  return <Bookmark url={url} title={caption} />;
}

function Bookmark({ url, title, desc, image }) {
  if (!url) return <div className="blk-empty">Link card — add a URL</div>;
  return (
    <a className="blk-bookmark" href={url} target="_blank" rel="noopener">
      <div className="bm-text">
        <b>{title || hostOf(url)}</b>
        {desc && <p>{desc}</p>}
        <small>↗ {hostOf(url)}</small>
      </div>
      {image && <div className="bm-img" style={{ backgroundImage: `url(${image})` }} />}
    </a>
  );
}

/* ---------- Block renderer (used by site + admin preview) ---------- */
function Block({ b }) {
  switch (b.type) {
    case 'p': return <MD as="p" className="blk-p" text={b.text} />;
    case 'h2': return <MD as="h2" className="blk-h2" text={b.text} />;
    case 'h3': return <MD as="h3" className="blk-h3" text={b.text} />;
    case 'quote': return (
      <blockquote className="blk-quote"><MD as="p" text={b.text} />{b.cite && <cite>— {b.cite}</cite>}</blockquote>
    );
    case 'callout': return (
      <aside className={'blk-callout tone-' + (b.tone || 'note')}>
        <span className="co-tag">{({ note: 'Note', tip: 'Tip', warn: 'Heads up' })[b.tone || 'note']}</span>
        <MD as="p" text={b.text} />
      </aside>
    );
    case 'list': {
      const items = String(b.items || '').split('\n').filter(s => s.trim());
      const L = b.ordered ? 'ol' : 'ul';
      return React.createElement(L, { className: 'blk-list' }, items.map((t, i) => <li key={i} dangerouslySetInnerHTML={{ __html: mdInline(t) }} />));
    }
    case 'code': return (
      <figure className="blk-code"><figcaption>{b.lang || 'code'}</figcaption><pre><code>{b.code}</code></pre></figure>
    );
    case 'image': return b.src ? (
      <figure className={'blk-image ' + (b.wide ? 'wide' : '')}><img src={b.src} alt={b.caption || ''} />{b.caption && <figcaption>{b.caption}</figcaption>}</figure>
    ) : <div className="blk-empty">Image — upload or paste a URL</div>;
    case 'gallery': {
      const imgs = (b.images || []).filter(i => i.src);
      if (!imgs.length) return <div className="blk-empty">Gallery — add images</div>;
      return (
        <figure className="blk-gallery wide">
          <div className={'g-grid n' + Math.min(imgs.length, 4)}>{imgs.map((im, i) => <img key={i} src={im.src} alt="" />)}</div>
          {b.caption && <figcaption>{b.caption}</figcaption>}
        </figure>
      );
    }
    case 'embed': return <Embed url={b.url} caption={b.caption} />;
    case 'bookmark': return <Bookmark url={b.url} title={b.title} desc={b.desc} image={b.image} />;
    case 'divider': return <div className="blk-divider"><span>✦</span></div>;
    default: return null;
  }
}
function Blocks({ blocks }) { return <div className="prose">{(blocks || []).map(b => <Block key={b.id} b={b} />)}</div>; }

function fmtDate(s) { try { return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return s; } }
function readMins(blocks) {
  const words = (blocks || []).map(b => [b.text, b.items, b.code].filter(Boolean).join(' ')).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

Object.assign(window, { useStore, Signature, MD, mdInline, Block, Blocks, Embed, Bookmark, parseEmbed, hostOf, fmtDate, readMins });
