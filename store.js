/* Muzie data store — everything the admin controls lives here (localStorage). */
(function () {
  const KEY = 'muzie.data.v1';
  const uid = () => Math.random().toString(36).slice(2, 9);

  const DEFAULTS = {
    profile: {
      name: 'Muzie',
      role: 'Engineer · Designer · Writer',
      tagline: 'I build things for the internet that feel *alive*.',
      heroWords: 'DESIGN\nCODE\nSTORIES',
      about: "I'm Muzie — I sit somewhere between engineering and design, and I like it there. I build products end-to-end: from the first sketch on paper to the last line of production code.\n\nMost of what I make is about one thing: making software feel less like a tool and more like a place. When I'm not building, I'm writing about what I learned the hard way.",
      now: 'Currently building my personal corner of the internet — this site.',
      location: 'Earth, GMT+6',
      avatar: '',
      available: true,
      email: 'hello@muzie.dev'
    },
    contacts: [
      { id: uid(), label: 'GitHub', url: 'https://github.com/' },
      { id: uid(), label: 'LinkedIn', url: 'https://linkedin.com/' },
      { id: uid(), label: 'X / Twitter', url: 'https://x.com/' },
      { id: uid(), label: 'Instagram', url: 'https://instagram.com/' }
    ],
    achievements: [
      { id: uid(), year: '2026', title: 'Your latest big win goes here', org: 'Organisation', desc: 'One line on why it mattered. Edit or delete this from the admin.' },
      { id: uid(), year: '2025', title: 'Hackathon winner', org: 'Event name', desc: 'Built a prototype in 36 hours with a team of three.' },
      { id: uid(), year: '2024', title: 'Shipped first product to real users', org: 'Side project', desc: 'Went from zero to the first thousand people.' }
    ],
    skills: [
      { id: uid(), name: 'TypeScript', category: 'Engineering' },
      { id: uid(), name: 'React', category: 'Engineering' },
      { id: uid(), name: 'Node.js', category: 'Engineering' },
      { id: uid(), name: 'Python', category: 'Engineering' },
      { id: uid(), name: 'Product design', category: 'Design' },
      { id: uid(), name: 'Figma', category: 'Design' },
      { id: uid(), name: 'Motion', category: 'Design' },
      { id: uid(), name: 'Technical writing', category: 'Other' },
      { id: uid(), name: 'Public speaking', category: 'Other' }
    ],
    projects: [
      { id: uid(), title: 'Project One', year: '2026', desc: 'A short, punchy description of what this is and why it exists.', tags: ['React', 'Design'], url: '', cover: '' },
      { id: uid(), title: 'Project Two', year: '2025', desc: 'Another thing you built. Replace from the admin panel.', tags: ['Node', 'API'], url: '', cover: '' },
      { id: uid(), title: 'Project Three', year: '2024', desc: 'Covers, links and tags are all editable.', tags: ['Python', 'ML'], url: '', cover: '' }
    ],
    interests: [
      { id: uid(), name: 'Night photography' },
      { id: uid(), name: 'Typography' },
      { id: uid(), name: 'Sci‑fi' },
      { id: uid(), name: 'Football' },
      { id: uid(), name: 'Synthesizers' },
      { id: uid(), name: 'Long walks' }
    ],
    posts: [
      {
        id: uid(), slug: 'hello-world', title: 'Hello, world — again', excerpt: 'Why I rebuilt my site from scratch, and why it has a control room.',
        cover: '', tags: ['meta', 'design'], date: '2026-11-28', status: 'published',
        blocks: [
          { id: uid(), type: 'p', text: "Every few years I tear down my personal site and start again. This time I wanted two things: a front page that makes you go **wow**, and a back office so I never have to open the code to post something." },
          { id: uid(), type: 'h2', text: 'The idea' },
          { id: uid(), type: 'p', text: 'Writing should feel like writing. So posts are made of *blocks* — paragraphs, images, quotes, code, embeds — that you stack in any order. You can drop a [link](https://example.com) right in the middle of a sentence.' },
          { id: uid(), type: 'quote', text: 'Make it work, make it right, make it glow.', cite: 'Me, probably' },
          { id: uid(), type: 'callout', tone: 'tip', text: 'Everything you see here was written in the admin editor.' },
          { id: uid(), type: 'list', ordered: false, items: 'Loader that writes my name\nThree hero concepts\nA block-based blog editor' },
          { id: uid(), type: 'code', lang: 'js', code: "const site = build({ wow: true });\nsite.publish();" },
          { id: uid(), type: 'divider' },
          { id: uid(), type: 'p', text: "More soon. If you're reading this, say hi." }
        ]
      },
      {
        id: uid(), slug: 'notes-on-light', title: 'Notes on light and interfaces', excerpt: 'What night photography taught me about designing dark UIs.',
        cover: '', tags: ['design'], date: '2026-10-12', status: 'published',
        blocks: [{ id: uid(), type: 'p', text: 'A draft-sized post. Open the admin and make it yours.' }]
      }
    ],
    settings: { accent: '#62F0FF', hero: 'sky', loader: true }
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
      const d = JSON.parse(raw);
      // shallow-merge new default keys
      for (const k in DEFAULTS) if (d[k] === undefined) d[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
      d.profile = Object.assign({}, DEFAULTS.profile, d.profile);
      d.settings = Object.assign({}, DEFAULTS.settings, d.settings);
      return d;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULTS)); }
  }

  const listeners = new Set();
  let data = load();

  function save(next) {
    data = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch (e) { alert('Storage is full — try smaller images. (A real backend removes this limit.)'); return false; }
    listeners.forEach(fn => fn(data));
    return true;
  }

  window.addEventListener('storage', e => {
    if (e.key === KEY) { data = load(); listeners.forEach(fn => fn(data)); }
  });

  // Downscale an uploaded image to a data URL
  function fileToDataURL(file, max = 1600, q = 0.82) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onerror = rej;
      r.onload = () => {
        if (file.type === 'image/gif' || file.type === 'image/svg+xml') return res(r.result);
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', q));
        };
        img.onerror = rej;
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  const slugify = s => (s || 'untitled').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'untitled';

  window.MuzieStore = {
    get: () => data,
    save,
    update(fn) { const next = JSON.parse(JSON.stringify(data)); fn(next); return save(next); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    reset() { save(JSON.parse(JSON.stringify(DEFAULTS))); },
    uid, slugify, fileToDataURL, DEFAULTS
  };
})();
