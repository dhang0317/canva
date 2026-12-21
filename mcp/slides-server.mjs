#!/usr/bin/env node
/**
 * Minimal zero-dependency MCP stdio server for Studio Editorial Slides.
 * Operates on a presentation JSON file (SLIDES_FILE, default: ./presentation.json)
 * that can be directly imported/exported in the web editor.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const SLIDES_FILE = path.resolve(process.env.SLIDES_FILE || 'presentation.json');
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'personalcount-5c0ca';
const FIREBASE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/presentations`;
const CANVAS_W = 960;
const CANVAS_H = 540;
const VALID_THEMES = ['paper', 'vinyl', 'cobalt', 'gallery', 'matcha', 'terracotta'];

const uid = () => Math.random().toString(36).slice(2, 9);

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

function loadDoc() {
  if (fs.existsSync(SLIDES_FILE)) {
    return JSON.parse(fs.readFileSync(SLIDES_FILE, 'utf8'));
  }
  return {
    version: 1,
    themeId: 'cobalt',
    currentIdx: 0,
    slides: [
      {
        id: uid(),
        label: '01',
        elements: []
      }
    ]
  };
}

function saveDoc(doc) {
  fs.mkdirSync(path.dirname(SLIDES_FILE), { recursive: true });
  fs.writeFileSync(SLIDES_FILE, JSON.stringify(doc, null, 2) + '\n', 'utf8');
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

const TOOLS = [
  {
    name: 'get_presentation',
    description: 'Read the current presentation JSON (themeId, slides, elements, canvas dimensions).',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'set_theme',
    description: 'Change the presentation theme.',
    inputSchema: {
      type: 'object',
      required: ['themeId'],
      properties: {
        themeId: { type: 'string', enum: VALID_THEMES }
      }
    }
  },
  {
    name: 'create_slide',
    description: 'Append a new empty slide to the presentation.',
    inputSchema: {
      type: 'object',
      properties: {
        label: { type: 'string', description: 'Optional slide label (e.g. "02")' }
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
        slideIndex: { type: 'integer', minimum: 0 }
      }
    }
  },
  {
    name: 'add_text',
    description: 'Add a text element to a slide (canvas is 960x540).',
    inputSchema: {
      type: 'object',
      required: ['slideIndex', 'text'],
      properties: {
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
        slideIndex: { type: 'integer', minimum: 0 },
        elementId: { type: 'string' }
      }
    }
  },
  {
    name: 'save_to_firebase',
    description: 'Upload the current presentation to Firebase Firestore (presentations/{docId}).',
    inputSchema: {
      type: 'object',
      properties: {
        docId: { type: 'string', description: 'Backup ID in Firestore (default: deck-mcp)' }
      }
    }
  },
  {
    name: 'load_from_firebase',
    description: 'Download a presentation from Firebase Firestore (presentations/{docId}) into SLIDES_FILE.',
    inputSchema: {
      type: 'object',
      required: ['docId'],
      properties: {
        docId: { type: 'string', description: 'Backup ID in Firestore' }
      }
    }
  }
];

async function callTool(name, args = {}) {
  const doc = loadDoc();

  switch (name) {
    case 'get_presentation':
      return { file: SLIDES_FILE, canvas: { width: CANVAS_W, height: CANVAS_H }, ...doc };

    case 'set_theme':
      if (!VALID_THEMES.includes(args.themeId)) throw new Error(`Invalid themeId: ${args.themeId}`);
      doc.themeId = args.themeId;
      saveDoc(doc);
      return { ok: true, themeId: doc.themeId };

    case 'create_slide': {
      const idx = doc.slides.length;
      const slide = {
        id: uid(),
        label: args.label || String(idx + 1).padStart(2, '0'),
        elements: []
      };
      doc.slides.push(slide);
      doc.currentIdx = idx;
      saveDoc(doc);
      return { ok: true, slideIndex: idx, slide };
    }

    case 'delete_slide': {
      if (doc.slides.length <= 1) throw new Error('At least 1 slide must remain');
      const idx = args.slideIndex;
      if (!doc.slides[idx]) throw new Error(`Slide ${idx} not found`);
      doc.slides.splice(idx, 1);
      doc.currentIdx = Math.min(doc.currentIdx || 0, doc.slides.length - 1);
      saveDoc(doc);
      return { ok: true, remainingSlides: doc.slides.length };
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
          text: args.text,
          font: args.font || 'serif',
          fontSize: args.fontSize || 36,
          bold: args.bold ?? true,
          align: args.align || 'left',
          lineHeight: 1.3
        });
      } else if (type === 'card') {
        Object.assign(el, {
          title: args.title,
          body: args.body,
          cardStyle: args.cardStyle || 'left-rule',
          font: args.font || 'sans',
          fontSize: args.fontSize || 16
        });
      } else {
        Object.assign(el, {
          svgId: args.svgId,
          opacity: args.opacity ?? 0.9
        });
      }
      slide.elements.push(el);
      saveDoc(doc);
      return { ok: true, element: el };
    }

    case 'update_element': {
      const slide = doc.slides[args.slideIndex];
      if (!slide) throw new Error(`Slide ${args.slideIndex} not found`);
      const target = slide.elements.find((e) => e.id === args.elementId);
      if (!target) throw new Error(`Element ${args.elementId} not found`);
      Object.assign(target, args.patch);
      saveDoc(doc);
      return { ok: true, element: target };
    }

    case 'delete_element': {
      const slide = doc.slides[args.slideIndex];
      if (!slide) throw new Error(`Slide ${args.slideIndex} not found`);
      const before = slide.elements.length;
      slide.elements = slide.elements.filter((e) => e.id !== args.elementId);
      if (slide.elements.length === before) throw new Error(`Element ${args.elementId} not found`);
      saveDoc(doc);
      return { ok: true, elementId: args.elementId };
    }

    case 'save_to_firebase': {
      const docId = String(args.docId || process.env.FIREBASE_DOC_ID || 'deck-mcp').trim();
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
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Firebase PATCH failed (${res.status}): ${errText}`);
      }
      return { ok: true, docId, projectId: FIREBASE_PROJECT_ID };
    }

    case 'load_from_firebase': {
      const docId = String(args.docId || '').trim();
      if (!docId) throw new Error('docId is required');
      const res = await fetch(`${FIREBASE_BASE_URL}/${encodeURIComponent(docId)}`);
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Firebase GET failed (${res.status}): ${errText}`);
      }
      const data = await res.json();
      const loaded = fromFsValue({ mapValue: { fields: data.fields || {} } });
      if (!Array.isArray(loaded?.slides) || !loaded.slides.length) {
        throw new Error('Invalid presentation data in Firestore');
      }
      saveDoc(loaded);
      return { ok: true, docId, file: SLIDES_FILE, slideCount: loaded.slides.length };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  const { id, method, params } = req;

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'canva-studio-slides-mcp', version: '0.2.0' }
        }
      });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const result = await callTool(params?.name, params?.arguments);
      send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
      });
    } else if (id !== undefined) {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: String(err.message || err) }]
        }
      });
    }
  }
});
