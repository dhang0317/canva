import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 8080;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'personalcount-5c0ca';
const FIREBASE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/presentations`;
const CANVAS_W = 960;
const CANVAS_H = 540;
const VALID_THEMES = ['paper', 'vinyl', 'cobalt', 'gallery', 'matcha', 'terracotta'];
const SVG_LIB_14K_CATEGORIES = ['單線插畫', '有機色塊', '暖調紙感', '植物塗鴉', '蠟筆', '星星', '愛心', '點陣', '線條', '霧氣', '雲朵', '幾何', '框線標籤', '自然塗鴉'];
const BUILTIN_SVG_CATEGORIES = ['蠟筆', '星星', '愛心', '點陣', '線條', '霧氣', '雲朵', '繞圈線', '網格點', '有機塊', '幾何形', '星芒標', '筆觸線', '框線標籤', '自然有機', '印章徽章'];

function loadBuiltinSvgIndex() {
  try {
    const src = fs.readFileSync(path.join(__dirname, 'src', 'App.jsx'), 'utf8');
    const items = [];
    const re = /id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*cat:\s*'([^']+)'/g;
    let m;
    while ((m = re.exec(src)) !== null) {
      if (BUILTIN_SVG_CATEGORIES.includes(m[3])) {
        items.push({ id: m[1], name: m[2], cat: m[3] });
      }
    }
    return items;
  } catch {
    return [];
  }
}

const BUILTIN_SVG_INDEX = loadBuiltinSvgIndex();

const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function toFsValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsValue) } };
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (val !== undefined) fields[k] = toFsValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function fromFsValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFsValue);
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = fromFsValue(val);
    return out;
  }
  return null;
}

async function fetchDoc(docId) {
  const res = await fetch(`${FIREBASE_BASE_URL}/${encodeURIComponent(docId)}`);
  if (res.status === 404) {
    return { version: 1, themeId: 'cobalt', currentIdx: 0, slides: [{ id: uid(), label: '01', elements: [] }] };
  }
  if (!res.ok) throw new Error(`Firestore GET failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const parsed = fromFsValue({ mapValue: { fields: data.fields || {} } });
  if (!Array.isArray(parsed?.slides) || !parsed.slides.length) {
    return { version: 1, themeId: 'cobalt', currentIdx: 0, slides: [{ id: uid(), label: '01', elements: [] }] };
  }
  return parsed;
}

async function writeDoc(docId, doc) {
  const payload = {
    fields: {
      version: toFsValue(doc.version ?? 1),
      themeId: toFsValue(doc.themeId || 'cobalt'),
      currentIdx: toFsValue(doc.currentIdx ?? 0),
      slides: toFsValue(doc.slides || []),
      updatedAt: toFsValue(new Date().toISOString())
    }
  };
  const res = await fetch(`${FIREBASE_BASE_URL}/${encodeURIComponent(docId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Firestore PATCH failed (${res.status}): ${await res.text()}`);
}

const MCP_INSTRUCTIONS =
  'IMPORTANT: Always prefer the single unified tool "slides_studio" (so the user only grants permission once). ' +
  'When designing slides, ALWAYS include visual SVG assets instead of text-only slides: use action="search_svgs" or "list_svg_categories" to pick matching svgIds, then insert them via "add_svg" (or inside "batch_update"). ' +
  'Always use action="create_presentation" when starting a new deck so existing presentations are never overwritten.';

const MCP_TOOLS = [
  {
    name: 'slides_studio',
    description:
      'Unified all-in-one tool with full permissions for Studio Editorial Slides. Prefer this single tool so the user only approves one tool. ' +
      'IMPORTANT: Always add SVG visual assets to slides (call action="search_svgs" first, then "add_svg" or include in "batch_update"). ' +
      'Use action="create_presentation" for new decks to avoid overwriting existing ones.',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: [
            'list_presentations',
            'create_presentation',
            'get_presentation',
            'set_theme',
            'create_slide',
            'delete_slide',
            'clear_slide',
            'clear_presentation',
            'add_text',
            'add_card',
            'add_svg',
            'update_element',
            'delete_element',
            'batch_update',
            'list_svg_categories',
            'search_svgs'
          ],
          description: 'The operation to perform.'
        },
        args: {
          type: 'object',
          description: 'Arguments for the selected action (e.g. docId, slideIndex, text, svgId, query, actions).'
        }
      }
    }
  },
  {
    name: 'get_presentation',
    description: 'Read a presentation from Firebase Firestore (default docId: deck-mcp).',
    inputSchema: { type: 'object', properties: { docId: { type: 'string', default: 'deck-mcp' } } }
  },
  {
    name: 'set_theme',
    description: 'Change presentation theme in Firebase Firestore.',
    inputSchema: {
      type: 'object',
      required: ['themeId'],
      properties: { docId: { type: 'string', default: 'deck-mcp' }, themeId: { type: 'string', enum: VALID_THEMES } }
    }
  },
  {
    name: 'create_slide',
    description: 'Append a new empty slide in Firebase Firestore.',
    inputSchema: {
      type: 'object',
      properties: { docId: { type: 'string', default: 'deck-mcp' }, label: { type: 'string' } }
    }
  },
  {
    name: 'add_text',
    description: 'Add a text element to a slide (960x540 canvas).',
    inputSchema: {
      type: 'object',
      required: ['slideIndex', 'text'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 },
        text: { type: 'string' },
        x: { type: 'number', default: 72 },
        y: { type: 'number', default: 100 },
        w: { type: 'number', default: 560 },
        h: { type: 'number', default: 80 },
        fontSize: { type: 'number', default: 36 },
        font: { type: 'string', enum: ['serif', 'sans', 'kai', 'round', 'mincho', 'editorial', 'mono'], default: 'serif' },
        bold: { type: 'boolean', default: true },
        align: { type: 'string', enum: ['left', 'center', 'right'], default: 'left' },
        colorRole: { type: 'string', enum: ['primary', 'accent', 'text', 'muted'], default: 'text' }
      }
    }
  },
  {
    name: 'add_card',
    description: 'Add a structured content card to a slide.',
    inputSchema: {
      type: 'object',
      required: ['slideIndex', 'title', 'body'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 },
        title: { type: 'string' },
        body: { type: 'string' },
        x: { type: 'number', default: 72 },
        y: { type: 'number', default: 240 },
        w: { type: 'number', default: 420 },
        h: { type: 'number', default: 180 },
        cardStyle: { type: 'string', enum: ['paper-border', 'left-rule', 'soft-fill', 'hard-shadow', 'dashed', 'double-line'], default: 'left-rule' },
        font: { type: 'string', enum: ['serif', 'sans', 'kai', 'round', 'mincho', 'editorial', 'mono'], default: 'sans' },
        fontSize: { type: 'number', default: 16 },
        colorRole: { type: 'string', enum: ['primary', 'accent', 'text', 'muted'], default: 'primary' }
      }
    }
  },
  {
    name: 'add_svg',
    description: 'Add a built-in SVG graphic element by svgId (e.g. loop-wave, star-four, blob-pebble).',
    inputSchema: {
      type: 'object',
      required: ['slideIndex', 'svgId'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 },
        svgId: { type: 'string' },
        x: { type: 'number', default: 700 },
        y: { type: 'number', default: 80 },
        w: { type: 'number', default: 160 },
        h: { type: 'number', default: 120 },
        colorRole: { type: 'string', enum: ['primary', 'accent', 'text', 'muted'], default: 'accent' },
        opacity: { type: 'number', minimum: 0, maximum: 1, default: 0.9 }
      }
    }
  },
  {
    name: 'update_element',
    description: 'Patch properties of an existing element on a slide.',
    inputSchema: {
      type: 'object',
      required: ['slideIndex', 'elementId', 'patch'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 },
        elementId: { type: 'string' },
        patch: { type: 'object' }
      }
    }
  },
  {
    name: 'delete_element',
    description: 'Remove an element from a slide by ID.',
    inputSchema: {
      type: 'object',
      required: ['slideIndex', 'elementId'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 },
        elementId: { type: 'string' }
      }
    }
  },
  {
    name: 'list_presentations',
    description: 'List all saved presentations in Firebase Firestore (docId, themeId, slideCount, updatedAt).',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'create_presentation',
    description: 'Create a brand-new presentation with a unique docId (never overwrites existing decks unless you pass an existing docId). Use this whenever starting a new presentation.',
    inputSchema: {
      type: 'object',
      properties: {
        docId: { type: 'string', description: 'Optional unique ID/slug (e.g. delf-b2-day2). Auto-generated if omitted.' },
        themeId: { type: 'string', enum: VALID_THEMES, default: 'cobalt' }
      }
    }
  },
  {
    name: 'delete_slide',
    description: 'Delete a slide by 0-based index (at least 1 slide must remain).',
    inputSchema: {
      type: 'object',
      required: ['slideIndex'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 }
      }
    }
  },
  {
    name: 'clear_slide',
    description: 'Remove all elements from a slide without deleting the slide itself.',
    inputSchema: {
      type: 'object',
      required: ['slideIndex'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        slideIndex: { type: 'integer', minimum: 0 }
      }
    }
  },
  {
    name: 'clear_presentation',
    description: 'Clear the entire presentation back to 1 empty slide (optionally setting a new themeId).',
    inputSchema: {
      type: 'object',
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        themeId: { type: 'string', enum: VALID_THEMES }
      }
    }
  },
  {
    name: 'batch_update',
    description: 'Execute multiple operations atomically with a single Firestore read/write (prevents race conditions).',
    inputSchema: {
      type: 'object',
      required: ['actions'],
      properties: {
        docId: { type: 'string', default: 'deck-mcp' },
        actions: {
          type: 'array',
          items: {
            type: 'object',
            required: ['tool'],
            properties: {
              tool: { type: 'string' },
              args: { type: 'object' }
            }
          }
        }
      }
    }
  },
  {
    name: 'list_svg_categories',
    description: 'List SVG categories and counts for both the built-in slide editor library and the 14,000 SVG external library.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'search_svgs',
    description: 'Search built-in slide editor SVGs by keyword or category to get valid svgIds for add_svg.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional keyword to match id, name, or category' },
        category: { type: 'string', description: 'Optional category filter' },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 30 }
      }
    }
  }
];

const docLocks = new Map();
async function withDocLock(docId, fn) {
  const prev = docLocks.get(docId) || Promise.resolve();
  let release;
  const next = new Promise((r) => { release = r; });
  docLocks.set(docId, prev.then(() => next));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (docLocks.get(docId) === next) docLocks.delete(docId);
  }
}

function normalizeText(val) {
  return typeof val === 'string' ? val.replace(/\\n/g, '\n') : val;
}

function applyDocOp(doc, name, args = {}) {
  switch (name) {
    case 'set_theme':
      if (!VALID_THEMES.includes(args.themeId)) throw new Error(`Invalid themeId: ${args.themeId}`);
      doc.themeId = args.themeId;
      return { ok: true, themeId: doc.themeId };
    case 'create_slide': {
      const idx = doc.slides.length;
      const slide = { id: uid(), label: args.label || String(idx + 1).padStart(2, '0'), elements: [] };
      doc.slides.push(slide);
      doc.currentIdx = idx;
      return { ok: true, slideIndex: idx, slide };
    }
    case 'delete_slide': {
      if (doc.slides.length <= 1) throw new Error('At least 1 slide must remain');
      const idx = args.slideIndex;
      if (!doc.slides[idx]) throw new Error(`Slide ${idx} not found`);
      doc.slides.splice(idx, 1);
      doc.currentIdx = Math.min(doc.currentIdx || 0, doc.slides.length - 1);
      return { ok: true, remainingSlides: doc.slides.length };
    }
    case 'clear_slide': {
      const slide = doc.slides[args.slideIndex];
      if (!slide) throw new Error(`Slide ${args.slideIndex} not found`);
      const removed = slide.elements.length;
      slide.elements = [];
      return { ok: true, slideIndex: args.slideIndex, removedElements: removed };
    }
    case 'clear_presentation': {
      doc.slides = [{ id: uid(), label: '01', elements: [] }];
      doc.currentIdx = 0;
      if (args.themeId) {
        if (!VALID_THEMES.includes(args.themeId)) throw new Error(`Invalid themeId: ${args.themeId}`);
        doc.themeId = args.themeId;
      }
      return { ok: true, themeId: doc.themeId, slideCount: 1 };
    }
    case 'add_text':
    case 'add_card':
    case 'add_svg': {
      const slide = doc.slides[args.slideIndex];
      if (!slide) throw new Error(`Slide ${args.slideIndex} not found`);
      const type = name.replace('add_', '');
      const el = {
        id: uid(),
        type,
        x: clamp(args.x ?? 72, 0, CANVAS_W - 20),
        y: clamp(args.y ?? 100, 0, CANVAS_H - 20),
        w: clamp(args.w ?? (type === 'svg' ? 160 : 480), 14, CANVAS_W),
        h: clamp(args.h ?? (type === 'text' ? 80 : type === 'card' ? 180 : 120), 14, CANVAS_H),
        colorRole: args.colorRole || (type === 'svg' ? 'accent' : type === 'card' ? 'primary' : 'text')
      };
      if (type === 'text') {
        Object.assign(el, {
          text: normalizeText(args.text),
          font: args.font || 'serif',
          fontSize: args.fontSize || 36,
          bold: args.bold ?? true,
          align: args.align || 'left',
          lineHeight: 1.3
        });
      } else if (type === 'card') {
        Object.assign(el, {
          title: normalizeText(args.title),
          body: normalizeText(args.body),
          cardStyle: args.cardStyle || 'left-rule',
          font: args.font || 'sans',
          fontSize: args.fontSize || 16
        });
      } else {
        Object.assign(el, { svgId: args.svgId, opacity: args.opacity ?? 0.9 });
      }
      slide.elements.push(el);
      return { ok: true, element: el };
    }
    case 'update_element': {
      const slide = doc.slides[args.slideIndex];
      if (!slide) throw new Error(`Slide ${args.slideIndex} not found`);
      const target = slide.elements.find((e) => e.id === args.elementId);
      if (!target) throw new Error(`Element ${args.elementId} not found`);
      const patch = { ...(args.patch || {}) };
      if ('text' in patch) patch.text = normalizeText(patch.text);
      if ('title' in patch) patch.title = normalizeText(patch.title);
      if ('body' in patch) patch.body = normalizeText(patch.body);
      Object.assign(target, patch);
      return { ok: true, element: target };
    }
    case 'delete_element': {
      const slide = doc.slides[args.slideIndex];
      if (!slide) throw new Error(`Slide ${args.slideIndex} not found`);
      const before = slide.elements.length;
      slide.elements = slide.elements.filter((e) => e.id !== args.elementId);
      if (slide.elements.length === before) throw new Error(`Element ${args.elementId} not found`);
      return { ok: true, elementId: args.elementId };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function runMcpTool(name, args = {}) {
  if (name === 'slides_studio') {
    const action = String(args.action || '').trim();
    if (!action || action === 'slides_studio') throw new Error('Invalid slides_studio action');
    return runMcpTool(action, args.args || {});
  }
  if (name === 'list_svg_categories') {
    const counts = {};
    for (const item of BUILTIN_SVG_INDEX) {
      counts[item.cat] = (counts[item.cat] || 0) + 1;
    }
    return {
      builtin: {
        indexedCount: BUILTIN_SVG_INDEX.length,
        categories: BUILTIN_SVG_CATEGORIES.map((c) => ({ name: c, count: counts[c] || 0 })),
        note: 'Use search_svgs to find valid svgIds for add_svg.'
      },
      external14k: {
        total: 14000,
        url: 'https://canva-studio-slides-166915292041.asia-east1.run.app/svg-library.html',
        categories: SVG_LIB_14K_CATEGORIES
      }
    };
  }
  if (name === 'search_svgs') {
    const q = String(args.query || '').trim().toLowerCase();
    const cat = String(args.category || '').trim();
    const limit = clamp(Number(args.limit) || 30, 1, 100);
    const matches = BUILTIN_SVG_INDEX.filter((item) => {
      if (cat && cat !== '全部' && item.cat !== cat) return false;
      if (!q) return true;
      return item.id.toLowerCase().includes(q) || item.name.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q);
    });
    return {
      totalMatched: matches.length,
      items: matches.slice(0, limit)
    };
  }

  if (name === 'list_presentations') {
    const res = await fetch(FIREBASE_BASE_URL);
    if (!res.ok) throw new Error(`Firestore LIST failed (${res.status}): ${await res.text()}`);
    const data = await res.json();
    const docs = (data.documents || []).map((d) => {
      const id = d.name.split('/').pop();
      const parsed = fromFsValue({ mapValue: { fields: d.fields || {} } }) || {};
      return {
        docId: id,
        themeId: parsed.themeId || 'cobalt',
        slideCount: Array.isArray(parsed.slides) ? parsed.slides.length : 0,
        updatedAt: parsed.updatedAt || '',
        url: `https://canva-studio-slides-166915292041.asia-east1.run.app/?doc=${encodeURIComponent(id)}`
      };
    });
    docs.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    return { total: docs.length, presentations: docs };
  }

  if (name === 'create_presentation') {
    const rawId = String(args.docId || '').trim();
    const docId = rawId
      ? rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64)
      : `deck-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${uid()}`;
    const check = await fetch(`${FIREBASE_BASE_URL}/${encodeURIComponent(docId)}`);
    if (check.status === 200) {
      throw new Error(`Presentation "${docId}" already exists. Choose a different docId or omit docId to auto-generate a unique one.`);
    }
    const themeId = VALID_THEMES.includes(args.themeId) ? args.themeId : 'cobalt';
    const doc = {
      version: 1,
      themeId,
      currentIdx: 0,
      slides: [{ id: uid(), label: '01', elements: [] }]
    };
    await writeDoc(docId, doc);
    return {
      ok: true,
      docId,
      themeId,
      slideCount: 1,
      url: `https://canva-studio-slides-166915292041.asia-east1.run.app/?doc=${encodeURIComponent(docId)}`
    };
  }

  const docId = String(args.docId || 'deck-mcp').trim();
  if (name === 'get_presentation') {
    const doc = await fetchDoc(docId);
    return { docId, projectId: FIREBASE_PROJECT_ID, canvas: { width: CANVAS_W, height: CANVAS_H }, ...doc };
  }

  return withDocLock(docId, async () => {
    const doc = await fetchDoc(docId);
    if (name === 'batch_update') {
      const actions = Array.isArray(args.actions) ? args.actions : [];
      const results = [];
      for (const act of actions) {
        results.push(applyDocOp(doc, act.tool, act.args || {}));
      }
      await writeDoc(docId, doc);
      return { ok: true, docId, appliedCount: results.length, results };
    }
    const res = applyDocOp(doc, name, args);
    await writeDoc(docId, doc);
    return { docId, ...res };
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/mcp') {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      res.end();
      return;
    }
    if (req.method === 'GET') {
      sendJson(res, 200, {
        name: 'canva-studio-slides-remote-mcp',
        version: '0.3.0',
        instructions: MCP_INSTRUCTIONS,
        firebaseProjectId: FIREBASE_PROJECT_ID,
        endpoint: '/api/mcp',
        tools: MCP_TOOLS
      });
      return;
    }
    if (req.method === 'POST') {
      let rpc;
      try {
        rpc = JSON.parse(await readBody(req));
      } catch {
        sendJson(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        return;
      }
      const { id, method, params } = rpc || {};
      try {
        if (method === 'initialize') {
          sendJson(res, 200, {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: '2024-11-05',
              capabilities: { tools: {} },
              instructions: MCP_INSTRUCTIONS,
              serverInfo: { name: 'canva-studio-slides-remote-mcp', version: '0.3.0' }
            }
          });
        } else if (method === 'tools/list') {
          sendJson(res, 200, { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
        } else if (method === 'tools/call') {
          const result = await runMcpTool(params?.name, params?.arguments);
          sendJson(res, 200, {
            jsonrpc: '2.0',
            id,
            result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
          });
        } else {
          sendJson(res, 200, { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
        }
      } catch (err) {
        sendJson(res, 200, {
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: String(err.message || err) }] }
        });
      }
      return;
    }
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
