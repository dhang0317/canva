import React, { useState, useRef, useMemo, useEffect, Component } from 'react';
import {
  Plus,
  Trash2,
  Undo2,
  Redo2,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Square,
  Sparkles,
  Palette,
  Search,
  Lock,
  Unlock,
  RotateCcw,
  Copy,
  Layers,
  Hand,
  MousePointer2,
  Pipette,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Upload,
  Printer,
  RefreshCw,
  MoreHorizontal,
  Play,
  Cloud
} from 'lucide-react';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const CANVAS_W = 960;
const CANVAS_H = 540;
const STORAGE_KEY = 'studio-editorial-slides-v1';

const THEMES = [
  { id: 'paper', name: '紙本明朝', bg: '#F7F4EE', surface: '#FFFFFF', text: '#1F2421', muted: '#6B7068', primary: '#1E4D40', accent: '#C85A3A', border: '#DDD6CA' },
  { id: 'vinyl', name: '前衛黑膠', bg: '#161618', surface: '#222226', text: '#F4F1EA', muted: '#9E9BA3', primary: '#F4F1EA', accent: '#E0533C', border: '#35353B' },
  { id: 'cobalt', name: '摩洛哥鈷藍', bg: '#F4F6FA', surface: '#FFFFFF', text: '#18243E', muted: '#5F6E8B', primary: '#1D438A', accent: '#D97724', border: '#D7DFEC' },
  { id: 'gallery', name: '當代藝廊', bg: '#F5F5F3', surface: '#FFFFFF', text: '#1C1C1C', muted: '#757570', primary: '#4F7CAC', accent: '#E07A5F', border: '#DCDCD8' },
  { id: 'matcha', name: '京都抹茶', bg: '#F3F4ED', surface: '#FCFDF9', text: '#263022', muted: '#66705D', primary: '#4A6B41', accent: '#B87A35', border: '#D5DBC9' },
  { id: 'terracotta', name: '陶土手作', bg: '#F8F2EC', surface: '#FFFBF7', text: '#2E231E', muted: '#7C695F', primary: '#9E4B32', accent: '#3B6E8C', border: '#E3D3C5' }
];

const SWATCHES = [
  '#1F2421', '#1E4D40', '#C85A3A', '#D97724', '#1D438A', '#4A6B41', '#9E4B32', '#3B6E8C',
  '#4F7CAC', '#E07A5F', '#B87A35', '#6B4C7A', '#B5485E', '#2F6F6D', '#5C544B', '#9E9BA3',
  '#F7F4EE', '#FFFFFF', '#F3E5D8', '#E2ECE6', '#E4EAF4', '#F9E6E1', '#F2ECD8', '#EAE2F0',
  '#161618', '#333333', '#666666', '#999999', '#CCCCCC', '#E0533C', '#2B9348', '#FFB703',
  '#0F172A', '#1E293B', '#334155', '#475569', '#64748B', '#94A3B8', '#CBD5E1', '#F1F5F9',
  '#7F1D1D', '#B91C1C', '#DC2626', '#F87171', '#FECACA', '#7C2D12', '#C2410C', '#FB923C',
  '#14532D', '#15803D', '#4ADE80', '#BBF7D0', '#134E4A', '#0F766E', '#2DD4BF', '#CCFBF1',
  '#1E3A8A', '#2563EB', '#60A5FA', '#BFDBFE', '#4C1D95', '#7C3AED', '#A78BFA', '#EDE9FE'
];

const COLOR_ROLES = [
  { id: 'primary', name: '主色' },
  { id: 'accent', name: '強調' },
  { id: 'text', name: '文字' },
  { id: 'muted', name: '次要' }
];

const FONT_OPTIONS = [
  { id: 'serif', name: '思源宋體', css: '"Noto Serif TC", "Songti TC", Georgia, serif' },
  { id: 'sans', name: '思源黑體', css: '"Noto Sans TC", "PingFang TC", system-ui, sans-serif' },
  { id: 'kai', name: '霞鶩文楷', css: '"LXGW WenKai TC", "Kaiti TC", "DFKai-SB", serif' },
  { id: 'round', name: '柔和圓體', css: '"Zen Maru Gothic", "Noto Sans TC", "PingFang TC", sans-serif' },
  { id: 'mincho', name: '古典明朝', css: '"Shippori Mincho", "Noto Serif TC", "Songti TC", serif' },
  { id: 'editorial', name: '編輯襯線', css: '"Playfair Display", "Noto Serif TC", Georgia, serif' },
  { id: 'mono', name: '打字機體', css: '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace' }
];

const CARD_STYLES = [
  { id: 'paper-border', name: '極細紙框' },
  { id: 'left-rule', name: '無框引線' },
  { id: 'soft-fill', name: '柔和底色' },
  { id: 'hard-shadow', name: '硬陰影' },
  { id: 'dashed', name: '手繪虛線' },
  { id: 'double-line', name: '雙線引框' }
];

const BLEND_MODES = [
  { id: 'normal', name: '正常' },
  { id: 'multiply', name: '正片疊底' },
  { id: 'screen', name: '濾色' },
  { id: 'overlay', name: '覆蓋' }
];

const SVG_CATEGORIES = ['全部', '蠟筆', '星星', '愛心', '點陣', '線條', '霧氣', '雲朵', '繞圈線', '網格點', '有機塊', '幾何形', '星芒標', '筆觸線', '框線標籤', '自然有機', '印章徽章'];

const GEOMETRIC_SVGS = [
  {
    id: 'loop-wave', name: '起伏繞圈', cat: '繞圈線', vb: '0 0 220 70',
    render: (c) => `<path d="M10 42 C25 10, 48 10, 44 38 C41 56, 28 52, 34 32 C42 8, 72 8, 68 38 C65 56, 52 52, 58 32 C66 8, 96 8, 92 38 C89 56, 76 52, 82 32 C90 8, 120 8, 116 38 C113 56, 100 52, 106 32 C114 8, 144 8, 140 38 C137 56, 124 52, 130 32 C138 8, 170 8, 168 38 C166 56, 192 54, 210 26" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`
  },
  {
    id: 'loop-infinity', name: '雙環無限', cat: '繞圈線', vb: '0 0 180 70',
    render: (c) => `<path d="M90 35 C65 5, 18 5, 18 35 C18 65, 65 65, 90 35 C115 5, 162 5, 162 35 C162 65, 115 65, 90 35 Z" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`
  },
  {
    id: 'loop-spiral', name: '蝸牛渦旋', cat: '繞圈線', vb: '0 0 100 100',
    render: (c) => `<path d="M50 50 C54 46, 58 50, 56 56 C52 64, 40 62, 38 50 C35 34, 52 24, 66 32 C82 42, 80 70, 60 80 C36 90, 14 70, 18 42 C22 14, 56 4, 82 22" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`
  },
  {
    id: 'loop-ribbon', name: '垂直側繞', cat: '繞圈線', vb: '0 0 60 180',
    render: (c) => `<path d="M30 10 C55 20, 55 42, 28 38 C12 36, 12 24, 32 30 C55 38, 55 68, 28 64 C12 62, 12 50, 32 56 C55 64, 55 94, 28 90 C12 88, 12 76, 32 82 C55 90, 55 120, 28 116 C12 114, 12 102, 32 108 C55 116, 55 148, 28 144 C14 142, 18 162, 30 172" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`
  },
  {
    id: 'grid-dots', name: '圓形點陣', cat: '網格點', vb: '0 0 160 120',
    render: (c) => {
      let s = '';
      for (let r = 0; r < 5; r++) for (let col = 0; col < 7; col++) s += `<circle cx="${16 + col * 21}" cy="${16 + r * 22}" r="3.2" fill="${c}" opacity="0.65"/>`;
      return s;
    }
  },
  {
    id: 'grid-plus', name: '十字對位', cat: '網格點', vb: '0 0 160 120',
    render: (c) => {
      let s = '';
      for (let r = 0; r < 4; r++) for (let col = 0; col < 5; col++) {
        const x = 18 + col * 31;
        const y = 18 + r * 28;
        s += `<path d="M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}" stroke="${c}" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`;
      }
      return s;
    }
  },
  {
    id: 'grid-arch', name: '建築方格', cat: '網格點', vb: '0 0 160 120',
    render: (c) => {
      let s = '';
      for (let i = 0; i <= 4; i++) s += `<line x1="10" y1="${10 + i * 25}" x2="150" y2="${10 + i * 25}" stroke="${c}" stroke-width="1" opacity="0.5"/>`;
      for (let j = 0; j <= 5; j++) s += `<line x1="${10 + j * 28}" y1="10" x2="${10 + j * 28}" y2="110" stroke="${c}" stroke-width="1" opacity="0.5"/>`;
      return s;
    }
  },
  {
    id: 'grid-halftone', name: '漸變網點', cat: '網格點', vb: '0 0 160 120',
    render: (c) => {
      let s = '';
      for (let r = 0; r < 6; r++) for (let col = 0; col < 8; col++) {
        const rad = Math.max(1.2, 5.2 - r * 0.68);
        s += `<circle cx="${14 + col * 19}" cy="${16 + r * 18}" r="${rad}" fill="${c}" opacity="${(0.85 - r * 0.1).toFixed(2)}"/>`;
      }
      return s;
    }
  },
  {
    id: 'blob-pebble', name: '有機鵝卵石', cat: '有機塊', vb: '0 0 140 110',
    render: (c) => `<path d="M26 56 C18 28, 52 10, 82 16 C116 22, 130 52, 114 80 C98 106, 52 106, 36 86 C28 76, 30 68, 26 56 Z" fill="${c}"/>`
  },
  {
    id: 'blob-highlight', name: '螢光筆刷', cat: '有機塊', vb: '0 0 240 44',
    render: (c) => `<path d="M8 16 C64 8, 178 10, 232 14 L228 34 C168 38, 56 36, 12 30 Z" fill="${c}"/>`
  },
  {
    id: 'blob-arch', name: '雜誌拱門', cat: '有機塊', vb: '0 0 100 130',
    render: (c) => `<path d="M12 122 V56 A38 38 0 0 1 88 56 V122 Z" fill="${c}"/>`
  },
  {
    id: 'geo-rings', name: '透疊雙圓', cat: '幾何形', vb: '0 0 140 90',
    render: (c) => `<circle cx="52" cy="45" r="32" fill="${c}" opacity="0.16" stroke="${c}" stroke-width="1.8"/><circle cx="88" cy="45" r="32" fill="none" stroke="${c}" stroke-width="1.8" stroke-dasharray="4 4"/>`
  },
  {
    id: 'geo-bauhaus', name: '包浩斯半圓', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<path d="M20 100 A40 40 0 0 1 100 100 Z" fill="${c}" opacity="0.26"/><circle cx="60" cy="42" r="14" fill="none" stroke="${c}" stroke-width="2.2"/><line x1="12" y1="100" x2="108" y2="100" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'geo-diamond', name: '雙線菱框', cat: '幾何形', vb: '0 0 100 100',
    render: (c) => `<polygon points="50,8 92,50 50,92 8,50" fill="none" stroke="${c}" stroke-width="1.8"/><polygon points="50,20 80,50 50,80 20,50" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.6"/>`
  },
  {
    id: 'star-four', name: '四芒星標', cat: '星芒標', vb: '0 0 80 80',
    render: (c) => `<path d="M40 6 Q42 38 74 40 Q42 42 40 74 Q38 42 6 40 Q38 38 40 6 Z" fill="${c}"/>`
  },
  {
    id: 'star-burst', name: '編輯星芒', cat: '星芒標', vb: '0 0 80 80',
    render: (c) => `<g stroke="${c}" stroke-width="2.2" stroke-linecap="round"><line x1="40" y1="8" x2="40" y2="72"/><line x1="8" y1="40" x2="72" y2="40"/><line x1="18" y1="18" x2="62" y2="62"/><line x1="62" y1="18" x2="18" y2="62"/></g>`
  },
  {
    id: 'stroke-double', name: '出版雙底線', cat: '筆觸線', vb: '0 0 220 28',
    render: (c) => `<path d="M6 10 Q110 4 214 11" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><path d="M18 20 Q112 15 202 21" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>`
  },
  {
    id: 'stroke-arrow', name: '手繪彎箭頭', cat: '筆觸線', vb: '0 0 140 60',
    render: (c) => `<path d="M10 44 Q62 6 124 28" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><path d="M110 18 L126 28 L112 40" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'brush-marker-tilt', name: '斜切螢光筆', cat: '筆觸線', vb: '0 0 240 48',
    render: (c) => `<path d="M14 10 L232 8 C236 18, 230 30, 224 38 L6 40 C2 30, 8 18, 14 10 Z" fill="${c}"/>`
  },
  {
    id: 'brush-dry-stroke', name: '乾筆飛白刷', cat: '筆觸線', vb: '0 0 240 46',
    render: (c) => `<path d="M10 18 Q70 10 130 15 T230 14 L226 28 Q160 34 95 29 T14 31 Z" fill="${c}"/><path d="M24 35 Q110 39 196 34" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`
  },
  {
    id: 'brush-double-mark', name: '雙層螢光刷', cat: '筆觸線', vb: '0 0 240 58',
    render: (c) => `<path d="M8 14 Q120 9 232 13 L228 29 Q118 33 10 27 Z" fill="${c}"/><path d="M18 32 Q128 28 224 33 L220 46 Q124 50 14 44 Z" fill="${c}"/>`
  },
  {
    id: 'brush-underline-mark', name: '厚實底線刷', cat: '筆觸線', vb: '0 0 240 34',
    render: (c) => `<path d="M10 22 Q68 12 126 17 T230 15" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/>`
  },
  {
    id: 'brush-circle-mark', name: '手繪螢光圈', cat: '筆觸線', vb: '0 0 220 110',
    render: (c) => `<path d="M110 16 C174 12, 206 30, 204 56 C202 84, 162 98, 108 96 C48 94, 16 78, 18 52 C20 26, 58 14, 124 20" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/>`
  },
  {
    id: 'frame-oval', name: '手繪圈選框', cat: '框線標籤', vb: '0 0 220 110',
    render: (c) => `<path d="M112 10 C176 8, 212 28, 210 56 C208 86, 166 102, 108 100 C46 98, 10 80, 12 52 C14 24, 56 10, 128 16" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`
  },
  {
    id: 'frame-ticket', name: '票券邊框', cat: '框線標籤', vb: '0 0 200 90',
    render: (c) => `<path d="M12 12 H188 V34 A11 11 0 0 0 188 56 V78 H12 V56 A11 11 0 0 0 12 34 Z" fill="none" stroke="${c}" stroke-width="1.8" stroke-dasharray="5 3"/>`
  },
  {
    id: 'frame-tape', name: '紙膠帶貼條', cat: '框線標籤', vb: '0 0 160 40',
    render: (c) => `<polygon points="8,6 152,4 146,36 2,34" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1" stroke-dasharray="3 3"/>`
  },
  {
    id: 'nat-leaf', name: '極簡枝葉', cat: '自然有機', vb: '0 0 90 120',
    render: (c) => `<path d="M45 112 Q42 60 48 12" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M46 78 Q18 72 16 48 Q38 46 46 78 Z" fill="${c}" opacity="0.26" stroke="${c}" stroke-width="1.6"/><path d="M46 58 Q74 52 76 28 Q54 26 46 58 Z" fill="${c}" opacity="0.26" stroke="${c}" stroke-width="1.6"/>`
  },
  {
    id: 'nat-mountains', name: '山巒等高線', cat: '自然有機', vb: '0 0 180 80',
    render: (c) => `<path d="M8 68 Q46 14 82 50 T172 34" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M8 74 Q54 34 94 58 T172 48" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.55" stroke-linecap="round"/>`
  },
  {
    id: 'badge-seal', name: '郵戳圓印', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="2"/><circle cx="50" cy="50" r="32" fill="none" stroke="${c}" stroke-width="1.2" stroke-dasharray="3 3"/><line x1="18" y1="50" x2="82" y2="50" stroke="${c}" stroke-width="1.4"/><text x="50" y="45" text-anchor="middle" font-size="11" fill="${c}" font-family="serif" letter-spacing="2">ISSUE</text><text x="50" y="64" text-anchor="middle" font-size="11" fill="${c}" font-family="serif" letter-spacing="2">2026</text>`
  },
  {
    id: 'badge-nodes', name: '三節點流程', cat: '印章徽章', vb: '0 0 180 50',
    render: (c) => `<line x1="25" y1="25" x2="155" y2="25" stroke="${c}" stroke-width="1.8" stroke-dasharray="4 4"/><circle cx="25" cy="25" r="9" fill="${c}" opacity="0.2" stroke="${c}" stroke-width="2"/><circle cx="90" cy="25" r="9" fill="${c}" opacity="0.5" stroke="${c}" stroke-width="2"/><circle cx="155" cy="25" r="9" fill="${c}"/>`
  },
  {
    id: 'frame-brackets', name: '建築角括框', cat: '框線標籤', vb: '0 0 180 120',
    render: (c) => `<path d="M10 34 V10 H34 M146 10 H170 V34 M170 86 V110 H146 M34 110 H10 V86" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="square"/>`
  },
  {
    id: 'frame-capsule', name: '膠囊標籤框', cat: '框線標籤', vb: '0 0 200 68',
    render: (c) => `<rect x="8" y="8" width="184" height="52" rx="26" fill="none" stroke="${c}" stroke-width="2.2"/><rect x="14" y="14" width="172" height="40" rx="20" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="3 3"/>`
  },
  {
    id: 'frame-ribbon', name: '燕尾書籤標', cat: '框線標籤', vb: '0 0 200 64',
    render: (c) => `<path d="M12 12 H188 L172 32 L188 52 H12 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'frame-editorial-box', name: '雙框目錄卡', cat: '框線標籤', vb: '0 0 180 120',
    render: (c) => `<rect x="10" y="10" width="152" height="92" fill="none" stroke="${c}" stroke-width="2"/><rect x="18" y="18" width="152" height="92" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.65"/>`
  },
  {
    id: 'frame-polaroid', name: '極簡相紙框', cat: '框線標籤', vb: '0 0 140 160',
    render: (c) => `<rect x="10" y="10" width="120" height="140" rx="2" fill="none" stroke="${c}" stroke-width="2"/><rect x="18" y="18" width="104" height="96" fill="none" stroke="${c}" stroke-width="1.4"/><line x1="36" y1="132" x2="104" y2="132" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`
  },
  {
    id: 'brush-taper-slash', name: '尖尾筆鋒撇', cat: '筆觸線', vb: '0 0 220 44',
    render: (c) => `<path d="M8 32 Q66 10 146 14 Q188 16 212 10 Q180 24 134 26 Q62 30 8 32 Z" fill="${c}"/>`
  },
  {
    id: 'brush-wavy-mark', name: '波浪馬克筆', cat: '筆觸線', vb: '0 0 220 48',
    render: (c) => `<path d="M12 26 Q38 10 64 26 T116 26 T168 26 T208 22" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`
  },
  {
    id: 'brush-cross-slash', name: '交叉飛白痕', cat: '筆觸線', vb: '0 0 140 90',
    render: (c) => `<path d="M16 74 Q64 42 124 16" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M22 18 Q74 48 118 72" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`
  },
  {
    id: 'brush-arc-sweep', name: '半弧刷筆觸', cat: '筆觸線', vb: '0 0 180 70',
    render: (c) => `<path d="M16 54 Q90 6 164 48 Q90 22 16 54 Z" fill="${c}"/>`
  },
  {
    id: 'brush-triple-dash', name: '三段頓筆線', cat: '筆觸線', vb: '0 0 220 34',
    render: (c) => `<path d="M12 18 H72 M92 18 H152 M172 18 H208" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`
  },
  {
    id: 'badge-wax-seal', name: '波邊火漆印', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<path d="M50 8 L58 14 L68 12 L72 22 L82 24 L82 34 L90 42 L86 52 L90 62 L82 68 L80 78 L70 82 L64 90 L54 88 L46 92 L36 86 L26 86 L22 76 L14 70 L16 60 L10 50 L16 40 L14 30 L24 24 L28 14 L38 14 Z" fill="none" stroke="${c}" stroke-width="2"/><circle cx="50" cy="50" r="26" fill="none" stroke="${c}" stroke-width="1.4"/>`
  },
  {
    id: 'badge-date-pill', name: '圓章編號標', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="2.2"/><rect x="20" y="39" width="60" height="22" rx="11" fill="none" stroke="${c}" stroke-width="1.5"/><text x="50" y="54" text-anchor="middle" font-size="11" font-family="serif" fill="${c}" letter-spacing="1.5">NO.01</text>`
  },
  {
    id: 'badge-shield', name: '極簡盾牌印', cat: '印章徽章', vb: '0 0 100 110',
    render: (c) => `<path d="M50 10 L86 24 V54 C86 78 68 94 50 102 C32 94 14 78 14 54 V24 Z" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M50 20 V90" stroke="${c}" stroke-width="1.4" stroke-dasharray="3 3"/><line x1="22" y1="50" x2="78" y2="50" stroke="${c}" stroke-width="1.4"/>`
  },
  {
    id: 'badge-compass-seal', name: '星軌羅盤印', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="36" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3"/><polygon points="50,14 57,43 86,50 57,57 50,86 43,57 14,50 43,43" fill="none" stroke="${c}" stroke-width="1.8"/>`
  },
  {
    id: 'badge-vertical-chop', name: '直式落款章', cat: '印章徽章', vb: '0 0 60 120',
    render: (c) => `<rect x="10" y="10" width="40" height="100" rx="4" fill="none" stroke="${c}" stroke-width="2.2"/><rect x="16" y="16" width="28" height="88" rx="2" fill="none" stroke="${c}" stroke-width="1"/><text x="30" y="48" text-anchor="middle" font-size="16" font-family="serif" fill="${c}">出</text><text x="30" y="84" text-anchor="middle" font-size="16" font-family="serif" fill="${c}">版</text>`
  },
  {
    id: 'geo-iso-cube', name: '等角立方體', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<polygon points="60,12 104,36 104,84 60,108 16,84 16,36" fill="none" stroke="${c}" stroke-width="2"/><path d="M16 36 L60 60 L104 36 M60 60 V108" fill="none" stroke="${c}" stroke-width="1.6"/>`
  },
  {
    id: 'geo-colonnade', name: '拱門迴廊', cat: '幾何形', vb: '0 0 180 100',
    render: (c) => `<path d="M12 88 V44 A22 22 0 0 1 56 44 V88 M68 88 V44 A22 22 0 0 1 112 44 V88 M124 88 V44 A22 22 0 0 1 168 44 V88 M8 88 H172 M8 14 H172" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`
  },
  {
    id: 'geo-steps', name: '階梯建築線', cat: '幾何形', vb: '0 0 160 100',
    render: (c) => `<path d="M12 88 V70 H42 V52 H72 V34 H102 V16 H148 V88 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="miter"/>`
  },
  {
    id: 'geo-arch-blueprint', name: '雙拱透視圖', cat: '幾何形', vb: '0 0 120 140',
    render: (c) => `<path d="M18 130 V58 A42 42 0 0 1 102 58 V130" fill="none" stroke="${c}" stroke-width="2"/><path d="M34 130 V66 A26 26 0 0 1 86 66 V130" fill="none" stroke="${c}" stroke-width="1.4" stroke-dasharray="4 3"/><line x1="60" y1="8" x2="60" y2="132" stroke="${c}" stroke-width="1" stroke-dasharray="3 3"/><line x1="8" y1="58" x2="112" y2="58" stroke="${c}" stroke-width="1" stroke-dasharray="3 3"/>`
  },
  {
    id: 'geo-radial-grid', name: '扇形極座標', cat: '幾何形', vb: '0 0 140 120',
    render: (c) => `<path d="M20 100 A80 80 0 0 1 100 20 M20 100 A54 54 0 0 1 74 46 M20 100 A28 28 0 0 1 48 72 M20 100 H116 M20 100 V10 M20 100 L90 30 M20 100 L66 18 M20 100 L108 64" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`
  },
  {
    id: 'loop-ribbon-wave', name: '波浪絲帶', cat: '繞圈線', vb: '0 0 220 70',
    render: (c) => `<path d="M10 35 Q45 5 80 35 T150 35 T210 35" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><path d="M10 48 Q45 18 80 48 T150 48 T210 48" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`
  },
  {
    id: 'loop-chain-circles', name: '連環圓圈', cat: '繞圈線', vb: '0 0 220 70',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="2"><circle cx="38" cy="35" r="22"/><circle cx="74" cy="35" r="22"/><circle cx="110" cy="35" r="22"/><circle cx="146" cy="35" r="22"/><circle cx="182" cy="35" r="22"/></g>`
  },
  {
    id: 'loop-square-spiral', name: '螺旋方框', cat: '繞圈線', vb: '0 0 120 120',
    render: (c) => `<path d="M60 60 H74 V46 H46 V74 H88 V32 H32 V88 H102 V18 H18 V102" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="square"/>`
  },
  {
    id: 'loop-figure-eight', name: '8字繞結', cat: '繞圈線', vb: '0 0 80 160',
    render: (c) => `<path d="M40 80 C12 56 12 18 40 18 C68 18 68 56 40 80 C12 104 12 142 40 142 C68 142 68 104 40 80 Z" fill="none" stroke="${c}" stroke-width="2.4"/>`
  },
  {
    id: 'loop-ecg-pulse', name: '心電脈衝', cat: '繞圈線', vb: '0 0 220 70',
    render: (c) => `<path d="M8 38 H56 L70 14 L86 58 L104 22 L118 46 L132 38 H212" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'loop-spring-coil', name: '彈簧線圈', cat: '繞圈線', vb: '0 0 220 70',
    render: (c) => `<path d="M12 35 C20 10 42 10 38 35 C34 60 22 60 28 35 C36 10 66 10 62 35 C58 60 46 60 52 35 C60 10 90 10 86 35 C82 60 70 60 76 35 C84 10 114 10 110 35 C106 60 94 60 100 35 C108 10 138 10 134 35 C130 60 118 60 124 35 C132 10 162 10 158 35 C154 60 142 60 148 35 C156 10 190 10 186 35 C182 60 202 52 210 35" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round"/>`
  },
  {
    id: 'loop-tri-spiral', name: '漩渦三角', cat: '繞圈線', vb: '0 0 120 110',
    render: (c) => `<path d="M60 14 L106 94 L14 94 L60 26 L94 86 L26 86 L60 38 L82 78 L38 78 L60 50" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'loop-double-braid', name: '雙線交織', cat: '繞圈線', vb: '0 0 220 70',
    render: (c) => `<path d="M10 18 Q36 62 62 18 T114 18 T166 18 T210 52" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M10 52 Q36 8 62 52 T114 52 T166 52 T210 18" fill="none" stroke="${c}" stroke-width="2.2"/>`
  },
  {
    id: 'loop-s-curve', name: 'S型迴旋', cat: '繞圈線', vb: '0 0 120 160',
    render: (c) => `<path d="M90 16 C20 16 20 80 60 80 C100 80 100 144 30 144" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/><circle cx="90" cy="16" r="5" fill="${c}"/><circle cx="30" cy="144" r="5" fill="${c}"/>`
  },
  {
    id: 'loop-switchback', name: '折返蛇行', cat: '繞圈線', vb: '0 0 160 120',
    render: (c) => `<path d="M20 20 H126 A14 14 0 0 1 126 48 H34 A14 14 0 0 0 34 76 H126 A14 14 0 0 1 126 104 H20" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`
  },
  {
    id: 'loop-water-layers', name: '水波層疊', cat: '繞圈線', vb: '0 0 220 80',
    render: (c) => `<path d="M8 20 Q34 8 60 20 T112 20 T164 20 T212 20 M8 40 Q34 28 60 40 T112 40 T164 40 T212 40 M8 60 Q34 48 60 60 T112 60 T164 60 T212 60" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`
  },
  {
    id: 'loop-orbit-rings', name: '軌道雙環', cat: '繞圈線', vb: '0 0 160 120',
    render: (c) => `<ellipse cx="80" cy="60" rx="64" ry="24" transform="rotate(-18 80 60)" fill="none" stroke="${c}" stroke-width="2"/><ellipse cx="80" cy="60" rx="64" ry="24" transform="rotate(18 80 60)" fill="none" stroke="${c}" stroke-width="2"/><circle cx="80" cy="60" r="8" fill="${c}"/>`
  },
  {
    id: 'grid-diag-dots', name: '斜向點陣', cat: '網格點', vb: '0 0 160 120',
    render: (c) => {
      let s = '';
      for (let r = 0; r < 5; r++) for (let col = 0; col < 6; col++) s += `<circle cx="${18 + col * 24 + (r % 2) * 12}" cy="${16 + r * 22}" r="3" fill="${c}"/>`;
      return s;
    }
  },
  {
    id: 'grid-diamond-mesh', name: '菱形網格', cat: '網格點', vb: '0 0 160 120',
    render: (c) => `<path d="M0 60 L80 0 L160 60 L80 120 Z M40 30 L120 90 M40 90 L120 30 M20 45 L100 105 M60 15 L140 75 M20 75 L100 15 M60 105 L140 45" fill="none" stroke="${c}" stroke-width="1.3"/>`
  },
  {
    id: 'grid-hex-honeycomb', name: '六角蜂巢', cat: '網格點', vb: '0 0 160 120',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="1.6"><polygon points="40,18 62,30 62,56 40,68 18,56 18,30"/><polygon points="84,18 106,30 106,56 84,68 62,56 62,30"/><polygon points="128,18 150,30 150,56 128,68 106,56 106,30"/><polygon points="62,56 84,68 84,94 62,106 40,94 40,68"/><polygon points="106,56 128,68 128,94 106,106 84,94 84,68"/></g>`
  },
  {
    id: 'grid-dashed-concentric', name: '同心虛線圓', cat: '網格點', vb: '0 0 140 140',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 4"><circle cx="70" cy="70" r="18"/><circle cx="70" cy="70" r="34"/><circle cx="70" cy="70" r="50"/><circle cx="70" cy="70" r="64"/></g>`
  },
  {
    id: 'grid-radial-dots', name: '輻射點群', cat: '網格點', vb: '0 0 140 140',
    render: (c) => {
      let s = `<circle cx="70" cy="70" r="4" fill="${c}"/>`;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        s += `<circle cx="${(70 + Math.cos(a) * 26).toFixed(1)}" cy="${(70 + Math.sin(a) * 26).toFixed(1)}" r="2.6" fill="${c}"/>`;
        s += `<circle cx="${(70 + Math.cos(a) * 48).toFixed(1)}" cy="${(70 + Math.sin(a) * 48).toFixed(1)}" r="3.4" fill="${c}"/>`;
      }
      return s;
    }
  },
  {
    id: 'grid-triangle-mesh', name: '三角形網格', cat: '網格點', vb: '0 0 160 120',
    render: (c) => `<path d="M16 104 L48 16 L80 104 L112 16 L144 104 Z M16 104 H144 M32 60 H128 M48 16 H112" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>`
  },
  {
    id: 'grid-brick-lines', name: '磚牆格線', cat: '網格點', vb: '0 0 160 120',
    render: (c) => `<path d="M10 15 H150 M10 45 H150 M10 75 H150 M10 105 H150 M10 15 V45 M56 15 V45 M104 15 V45 M150 15 V45 M34 45 V75 M80 45 V75 M126 45 V75 M10 75 V105 M56 75 V105 M104 75 V105 M150 75 V105" fill="none" stroke="${c}" stroke-width="1.5"/>`
  },
  {
    id: 'grid-polar-net', name: '極座標圓網', cat: '網格點', vb: '0 0 140 140',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="1.3"><circle cx="70" cy="70" r="20"/><circle cx="70" cy="70" r="40"/><circle cx="70" cy="70" r="60"/><line x1="70" y1="10" x2="70" y2="130"/><line x1="10" y1="70" x2="130" y2="70"/><line x1="27" y1="27" x2="113" y2="113"/><line x1="113" y1="27" x2="27" y2="113"/></g>`
  },
  {
    id: 'grid-cross-gradient', name: '十字漸變陣', cat: '網格點', vb: '0 0 160 120',
    render: (c) => {
      let s = '';
      for (let r = 0; r < 4; r++) for (let col = 0; col < 5; col++) {
        const x = 20 + col * 30;
        const y = 20 + r * 26;
        const arm = 3 + col * 1.4;
        s += `<path d="M${x - arm} ${y}H${x + arm}M${x} ${y - arm}V${y + arm}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
      }
      return s;
    }
  },
  {
    id: 'grid-wave-dots', name: '波浪點線', cat: '網格點', vb: '0 0 220 80',
    render: (c) => {
      let s = '';
      for (let i = 0; i < 14; i++) {
        const x = 12 + i * 15;
        const y = 40 + Math.sin(i * 0.65) * 20;
        s += `<circle cx="${x}" cy="${y.toFixed(1)}" r="3.4" fill="${c}"/>`;
      }
      return s;
    }
  },
  {
    id: 'grid-step-squares', name: '階梯方格', cat: '網格點', vb: '0 0 140 120',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="1.8"><rect x="14" y="80" width="24" height="24"/><rect x="44" y="80" width="24" height="24"/><rect x="44" y="50" width="24" height="24"/><rect x="74" y="80" width="24" height="24"/><rect x="74" y="50" width="24" height="24"/><rect x="74" y="20" width="24" height="24"/><rect x="104" y="80" width="24" height="24"/></g>`
  },
  {
    id: 'grid-corner-dots', name: '角落三角點', cat: '網格點', vb: '0 0 120 120',
    render: (c) => {
      let s = '';
      for (let r = 0; r < 6; r++) for (let col = 0; col <= r; col++) s += `<circle cx="${16 + col * 18}" cy="${16 + r * 18}" r="3.2" fill="${c}"/>`;
      return s;
    }
  },
  {
    id: 'blob-cloud-soft', name: '雲朵軟塊', cat: '有機塊', vb: '0 0 180 110',
    render: (c) => `<path d="M44 88 H138 A26 26 0 0 0 138 36 A30 30 0 0 0 82 28 A26 26 0 0 0 44 88 Z" fill="${c}"/>`
  },
  {
    id: 'blob-droplet', name: '水滴剪影', cat: '有機塊', vb: '0 0 100 130',
    render: (c) => `<path d="M50 10 C50 10 88 60 88 86 A38 38 0 0 1 12 86 C12 60 50 10 50 10 Z" fill="${c}"/>`
  },
  {
    id: 'blob-organic-tri', name: '不規則三角', cat: '有機塊', vb: '0 0 130 120',
    render: (c) => `<path d="M68 12 C96 10 122 80 108 100 C92 118 28 112 18 88 C8 64 42 14 68 12 Z" fill="${c}"/>`
  },
  {
    id: 'blob-bean', name: '雙瓣豆形', cat: '有機塊', vb: '0 0 160 110',
    render: (c) => `<path d="M36 18 C72 8 82 42 118 28 C148 16 156 68 126 88 C94 110 74 72 38 92 C10 108 4 28 36 18 Z" fill="${c}"/>`
  },
  {
    id: 'blob-fluid-ribbon', name: '流體緞帶', cat: '有機塊', vb: '0 0 220 90',
    render: (c) => `<path d="M10 38 C56 4 112 72 164 24 C188 2 208 26 212 46 C172 86 112 22 58 66 C34 86 16 64 10 38 Z" fill="${c}"/>`
  },
  {
    id: 'blob-crescent', name: '半月孤塊', cat: '有機塊', vb: '0 0 120 120',
    render: (c) => `<path d="M74 14 A46 46 0 1 0 106 86 A38 38 0 1 1 74 14 Z" fill="${c}"/>`
  },
  {
    id: 'blob-pebble-trio', name: '碎石三連', cat: '有機塊', vb: '0 0 180 100',
    render: (c) => `<ellipse cx="44" cy="56" rx="28" ry="20" transform="rotate(-14 44 56)" fill="${c}"/><ellipse cx="104" cy="40" rx="24" ry="18" transform="rotate(12 104 40)" fill="${c}"/><ellipse cx="146" cy="70" rx="20" ry="14" transform="rotate(-8 146 70)" fill="${c}"/>`
  },
  {
    id: 'blob-torn-strip', name: '撕紙條塊', cat: '有機塊', vb: '0 0 220 60',
    render: (c) => `<polygon points="8,14 34,8 68,16 108,8 148,16 184,10 212,16 208,46 178,52 138,44 96,52 54,44 12,50" fill="${c}"/>`
  },
  {
    id: 'blob-rounded-l', name: '圓角L形塊', cat: '有機塊', vb: '0 0 120 120',
    render: (c) => `<path d="M18 18 A18 18 0 0 1 54 18 V66 H102 A18 18 0 0 1 102 102 H18 Z" fill="${c}"/>`
  },
  {
    id: 'blob-fan-wedge', name: '扇形色塊', cat: '有機塊', vb: '0 0 130 130',
    render: (c) => `<path d="M18 112 V18 A94 94 0 0 1 112 112 Z" fill="${c}"/>`
  },
  {
    id: 'blob-wave-horizon', name: '波浪地平塊', cat: '有機塊', vb: '0 0 220 90',
    render: (c) => `<path d="M8 42 Q58 8 112 42 T212 36 V82 H8 Z" fill="${c}"/>`
  },
  {
    id: 'geo-concentric-3', name: '同心三圓', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="2.2"><circle cx="60" cy="60" r="16"/><circle cx="60" cy="60" r="32"/><circle cx="60" cy="60" r="48"/></g>`
  },
  {
    id: 'geo-offset-frames', name: '錯位雙框', cat: '幾何形', vb: '0 0 140 120',
    render: (c) => `<rect x="14" y="14" width="90" height="70" fill="none" stroke="${c}" stroke-width="2.2"/><rect x="36" y="36" width="90" height="70" fill="none" stroke="${c}" stroke-width="2.2"/>`
  },
  {
    id: 'geo-split-semicircle', name: '切割半圓', cat: '幾何形', vb: '0 0 140 100',
    render: (c) => `<path d="M14 44 A56 56 0 0 1 126 44 Z" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M14 58 A56 56 0 0 0 126 58 Z" fill="none" stroke="${c}" stroke-width="2.2"/>`
  },
  {
    id: 'geo-hatched-square', name: '等距斜線方', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<rect x="16" y="16" width="88" height="88" fill="none" stroke="${c}" stroke-width="2"/><path d="M16 40 L40 16 M16 64 L64 16 M16 88 L88 16 M24 104 L104 24 M48 104 L104 48 M72 104 L104 72" stroke="${c}" stroke-width="1.6"/>`
  },
  {
    id: 'geo-hexagon', name: '正六邊形', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<polygon points="60,12 102,36 102,84 60,108 18,84 18,36" fill="none" stroke="${c}" stroke-width="2.4"/><polygon points="60,28 88,44 88,76 60,92 32,76 32,44" fill="none" stroke="${c}" stroke-width="1.4"/>`
  },
  {
    id: 'geo-pentagon-star', name: '五角星框', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<polygon points="60,10 74,44 110,46 82,70 92,106 60,86 28,106 38,70 10,46 46,44" fill="none" stroke="${c}" stroke-width="2.1" stroke-linejoin="round"/>`
  },
  {
    id: 'geo-window-pane', name: '建築窗格', cat: '幾何形', vb: '0 0 120 140',
    render: (c) => `<rect x="18" y="14" width="84" height="112" rx="42" fill="none" stroke="${c}" stroke-width="2.2"/><line x1="60" y1="14" x2="60" y2="126" stroke="${c}" stroke-width="1.6"/><line x1="18" y1="56" x2="102" y2="56" stroke="${c}" stroke-width="1.6"/><line x1="18" y1="90" x2="102" y2="90" stroke="${c}" stroke-width="1.6"/>`
  },
  {
    id: 'geo-corridor', name: '透視走廊', cat: '幾何形', vb: '0 0 140 120',
    render: (c) => `<rect x="10" y="10" width="120" height="100" fill="none" stroke="${c}" stroke-width="2"/><rect x="44" y="38" width="52" height="44" fill="none" stroke="${c}" stroke-width="2"/><line x1="10" y1="10" x2="44" y2="38" stroke="${c}" stroke-width="1.6"/><line x1="130" y1="10" x2="96" y2="38" stroke="${c}" stroke-width="1.6"/><line x1="10" y1="110" x2="44" y2="82" stroke="${c}" stroke-width="1.6"/><line x1="130" y1="110" x2="96" y2="82" stroke="${c}" stroke-width="1.6"/>`
  },
  {
    id: 'geo-pyramid', name: '階梯金字塔', cat: '幾何形', vb: '0 0 160 100',
    render: (c) => `<path d="M16 88 H144 M28 70 H132 M40 52 H120 M54 34 H106 M68 16 H92" stroke="${c}" stroke-width="3" stroke-linecap="square"/>`
  },
  {
    id: 'geo-crosshair', name: '十字準星', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<circle cx="60" cy="60" r="36" fill="none" stroke="${c}" stroke-width="2"/><line x1="60" y1="8" x2="60" y2="112" stroke="${c}" stroke-width="1.8"/><line x1="8" y1="60" x2="112" y2="60" stroke="${c}" stroke-width="1.8"/><circle cx="60" cy="60" r="6" fill="${c}"/>`
  },
  {
    id: 'geo-hourglass', name: '沙漏雙三角', cat: '幾何形', vb: '0 0 100 120',
    render: (c) => `<polygon points="18,14 82,14 50,60" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><polygon points="50,60 82,106 18,106" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'geo-quarter-grid', name: '圓弧四分格', cat: '幾何形', vb: '0 0 120 120',
    render: (c) => `<path d="M14 60 A46 46 0 0 1 60 14 M106 60 A46 46 0 0 0 60 14 M14 60 A46 46 0 0 0 60 106 M106 60 A46 46 0 0 1 60 106 M60 14 V106 M14 60 H106" fill="none" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'star-six-line', name: '六芒線星', cat: '星芒標', vb: '0 0 100 100',
    render: (c) => `<polygon points="50,10 84,70 16,70" fill="none" stroke="${c}" stroke-width="2"/><polygon points="50,90 84,30 16,30" fill="none" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'star-eight-compass', name: '八芒羅盤', cat: '星芒標', vb: '0 0 100 100',
    render: (c) => `<polygon points="50,6 56,42 94,50 56,58 50,94 44,58 6,50 44,42" fill="${c}"/><line x1="22" y1="22" x2="78" y2="78" stroke="${c}" stroke-width="2"/><line x1="78" y1="22" x2="22" y2="78" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'star-double-spark', name: '雙層閃星', cat: '星芒標', vb: '0 0 100 100',
    render: (c) => `<path d="M36 16 Q38 40 60 42 Q38 44 36 68 Q34 44 12 42 Q34 40 36 16 Z" fill="${c}"/><path d="M72 48 Q73 64 88 65 Q73 66 72 82 Q71 66 56 65 Q71 64 72 48 Z" fill="${c}"/>`
  },
  {
    id: 'star-shooting', name: '流星拖尾', cat: '星芒標', vb: '0 0 180 80',
    render: (c) => `<path d="M16 62 L134 24 M34 66 L130 34 M56 64 L126 42" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M148 8 Q150 22 164 24 Q150 26 148 40 Q146 26 132 24 Q146 22 148 8 Z" fill="${c}"/>`
  },
  {
    id: 'star-sun-rays', name: '太陽放射', cat: '星芒標', vb: '0 0 100 100',
    render: (c) => {
      let s = `<circle cx="50" cy="50" r="18" fill="none" stroke="${c}" stroke-width="2.2"/>`;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        s += `<line x1="${(50 + Math.cos(a) * 26).toFixed(1)}" y1="${(50 + Math.sin(a) * 26).toFixed(1)}" x2="${(50 + Math.cos(a) * 42).toFixed(1)}" y2="${(50 + Math.sin(a) * 42).toFixed(1)}" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;
      }
      return s;
    }
  },
  {
    id: 'star-cross-dust', name: '十字星塵', cat: '星芒標', vb: '0 0 140 80',
    render: (c) => `<g stroke="${c}" stroke-width="2.2" stroke-linecap="round"><path d="M24 20V36M16 28H32"/><path d="M74 44V62M65 53H83"/><path d="M114 14V26M108 20H120"/></g><circle cx="48" cy="58" r="3" fill="${c}"/><circle cx="102" cy="54" r="2.5" fill="${c}"/>`
  },
  {
    id: 'star-constellation', name: '三星連線', cat: '星芒標', vb: '0 0 160 80',
    render: (c) => `<path d="M20 56 L78 24 L140 44" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="20" cy="56" r="5" fill="${c}"/><circle cx="78" cy="24" r="7" fill="${c}"/><circle cx="140" cy="44" r="4" fill="${c}"/>`
  },
  {
    id: 'star-diamond-glow', name: '菱形光芒', cat: '星芒標', vb: '0 0 100 100',
    render: (c) => `<polygon points="50,16 68,50 50,84 32,50" fill="none" stroke="${c}" stroke-width="2.2"/><line x1="12" y1="50" x2="88" y2="50" stroke="${c}" stroke-width="1.8"/><line x1="50" y1="6" x2="50" y2="94" stroke="${c}" stroke-width="1.8"/>`
  },
  {
    id: 'star-spark-cluster', name: '點綴星群', cat: '星芒標', vb: '0 0 140 100',
    render: (c) => `<path d="M40 20 Q42 36 58 38 Q42 40 40 56 Q38 40 22 38 Q38 36 40 20 Z" fill="${c}"/><path d="M98 14 Q99 26 110 27 Q99 28 98 40 Q97 28 86 27 Q97 26 98 14 Z" fill="${c}"/><path d="M84 54 Q85 68 98 69 Q85 70 84 84 Q83 70 70 69 Q83 68 84 54 Z" fill="${c}"/>`
  },
  {
    id: 'star-corona', name: '日冕環芒', cat: '星芒標', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="22" fill="none" stroke="${c}" stroke-width="2"/><circle cx="50" cy="50" r="34" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="2 8"/>`
  },
  {
    id: 'star-orbit-cross', name: '星軌交叉', cat: '星芒標', vb: '0 0 120 120',
    render: (c) => `<ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(-35 60 60)" fill="none" stroke="${c}" stroke-width="1.8"/><ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(35 60 60)" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M60 44 Q62 58 76 60 Q62 62 60 76 Q58 62 44 60 Q58 58 60 44 Z" fill="${c}"/>`
  },
  {
    id: 'brush-long-wave', name: '長浪單線', cat: '筆觸線', vb: '0 0 240 40',
    render: (c) => `<path d="M8 24 C48 4 88 38 128 20 C168 4 200 32 232 16" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`
  },
  {
    id: 'brush-zigzag-bolt', name: '折線閃電', cat: '筆觸線', vb: '0 0 200 50',
    render: (c) => `<polyline points="8,36 42,14 68,36 102,12 132,38 164,14 192,30" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'brush-dashed-arch', name: '虛線弧橋', cat: '筆觸線', vb: '0 0 220 70',
    render: (c) => `<path d="M12 58 Q110 4 208 58" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="10 8"/>`
  },
  {
    id: 'brush-curly-braces', name: '雙撇括弧', cat: '筆觸線', vb: '0 0 120 120',
    render: (c) => `<path d="M36 16 Q16 16 16 40 V48 Q16 60 6 60 Q16 60 16 72 V80 Q16 104 36 104 M84 16 Q104 16 104 40 V48 Q104 60 114 60 Q104 60 104 72 V80 Q104 104 84 104" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`
  },
  {
    id: 'brush-dry-slash', name: '飛白斜刷', cat: '筆觸線', vb: '0 0 180 80',
    render: (c) => `<path d="M16 68 L156 12" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M28 72 L166 20" stroke="${c}" stroke-width="2.5" stroke-linecap="round"/>`
  },
  {
    id: 'brush-dotted-line', name: '點畫虛線', cat: '筆觸線', vb: '0 0 240 24',
    render: (c) => `<line x1="12" y1="12" x2="228" y2="12" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 16"/>`
  },
  {
    id: 'brush-sawtooth', name: '鋸齒律動', cat: '筆觸線', vb: '0 0 220 40',
    render: (c) => `<polyline points="8,30 28,10 48,30 68,10 88,30 108,10 128,30 148,10 168,30 188,10 208,30" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="miter"/>`
  },
  {
    id: 'brush-paint-block', name: '筆刷方塊', cat: '筆觸線', vb: '0 0 180 80',
    render: (c) => `<path d="M12 16 Q90 10 168 18 L164 62 Q86 68 16 60 Z" fill="${c}"/>`
  },
  {
    id: 'brush-wavy-ring', name: '手繪波浪圈', cat: '筆觸線', vb: '0 0 120 120',
    render: (c) => `<path d="M60 12 C90 10 110 34 106 62 C102 92 84 108 58 106 C30 104 12 84 14 58 C16 30 34 14 60 12 Z" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`
  },
  {
    id: 'brush-vertical-drip', name: '垂直滴墨', cat: '筆觸線', vb: '0 0 80 140',
    render: (c) => `<path d="M22 14 V96 M40 14 V124 M58 14 V76" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="126" r="5" fill="${c}"/>`
  },
  {
    id: 'brush-taper-line', name: '粗細漸變線', cat: '筆觸線', vb: '0 0 240 30',
    render: (c) => `<polygon points="8,15 232,6 232,24" fill="${c}"/>`
  },
  {
    id: 'frame-chamfer', name: '圓角切角框', cat: '框線標籤', vb: '0 0 200 100',
    render: (c) => `<polygon points="24,10 176,10 190,24 190,76 176,90 24,90 10,76 10,24" fill="none" stroke="${c}" stroke-width="2.2"/>`
  },
  {
    id: 'frame-speech', name: '對話氣泡框', cat: '框線標籤', vb: '0 0 200 110',
    render: (c) => `<path d="M20 12 H180 A10 10 0 0 1 190 22 V68 A10 10 0 0 1 180 78 H64 L36 98 V78 H20 A10 10 0 0 1 10 68 V22 A10 10 0 0 1 20 12 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'frame-twin-bookmark', name: '雙耳書籤', cat: '框線標籤', vb: '0 0 200 70',
    render: (c) => `<path d="M28 12 H172 L190 35 L172 58 H28 L10 35 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'frame-folded-note', name: '折角便條紙', cat: '框線標籤', vb: '0 0 160 120',
    render: (c) => `<path d="M12 12 H148 V86 L124 108 H12 Z M124 108 V86 H148" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'frame-stamp-edge', name: '郵票齒邊框', cat: '框線標籤', vb: '0 0 160 120',
    render: (c) => `<rect x="14" y="14" width="132" height="92" fill="none" stroke="${c}" stroke-width="4" stroke-dasharray="6 6"/><rect x="24" y="24" width="112" height="72" fill="none" stroke="${c}" stroke-width="1.4"/>`
  },
  {
    id: 'frame-hazard-stripe', name: '斜紋警告條', cat: '框線標籤', vb: '0 0 220 40',
    render: (c) => `<rect x="8" y="8" width="204" height="24" fill="none" stroke="${c}" stroke-width="2"/><path d="M20 32 L36 8 M44 32 L60 8 M68 32 L84 8 M92 32 L108 8 M116 32 L132 8 M140 32 L156 8 M164 32 L180 8 M188 32 L204 8" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'frame-hanging-tag', name: '懸掛吊牌', cat: '框線標籤', vb: '0 0 180 80',
    render: (c) => `<path d="M36 12 H168 V68 H36 L12 40 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="38" cy="40" r="6" fill="none" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'frame-bracket-pair', name: '括號對稱框', cat: '框線標籤', vb: '0 0 200 90',
    render: (c) => `<path d="M36 12 H14 V78 H36 M164 12 H186 V78 H164" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="square"/>`
  },
  {
    id: 'frame-top-tab', name: '頂端頁籤框', cat: '框線標籤', vb: '0 0 200 110',
    render: (c) => `<path d="M12 28 V14 H76 L88 28 H188 V98 H12 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'frame-parallelogram', name: '平行四邊框', cat: '框線標籤', vb: '0 0 200 80',
    render: (c) => `<polygon points="30,12 188,12 170,68 12,68" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`
  },
  {
    id: 'frame-cross-corner', name: '十字角落框', cat: '框線標籤', vb: '0 0 180 110',
    render: (c) => `<path d="M20 8 V32 M8 20 H32 M160 8 V32 M148 20 H172 M20 78 V102 M8 90 H32 M160 78 V102 M148 90 H172" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`
  },
  {
    id: 'nat-ginkgo', name: '銀杏扇葉', cat: '自然有機', vb: '0 0 120 120',
    render: (c) => `<path d="M60 110 V76 M60 76 L16 42 Q40 12 60 32 Q80 12 104 42 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'nat-pine-branch', name: '松針枝條', cat: '自然有機', vb: '0 0 140 120',
    render: (c) => `<path d="M18 102 L118 22 M44 82 L30 56 M44 82 L70 86 M72 58 L58 34 M72 58 L98 62 M98 38 L86 16 M98 38 L122 42" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`
  },
  {
    id: 'nat-ocean-crest', name: '波浪海面', cat: '自然有機', vb: '0 0 220 70',
    render: (c) => `<path d="M8 46 Q38 14 68 46 T128 46 T188 46 T212 30" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`
  },
  {
    id: 'nat-moon-phases', name: '新月盈虧', cat: '自然有機', vb: '0 0 220 60',
    render: (c) => `<circle cx="30" cy="30" r="16" fill="none" stroke="${c}" stroke-width="2"/><path d="M84 14 A16 16 0 1 0 84 46 A10 16 0 1 1 84 14 Z" fill="${c}"/><circle cx="136" cy="30" r="16" fill="${c}"/><path d="M188 14 A16 16 0 1 1 188 46 A10 16 0 1 0 188 14 Z" fill="${c}"/>`
  },
  {
    id: 'nat-cloud-arcs', name: '雲層雙弧', cat: '自然有機', vb: '0 0 200 80',
    render: (c) => `<path d="M16 58 H184 M36 58 A22 22 0 0 1 78 46 A28 28 0 0 1 132 42 A20 20 0 0 1 164 58" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`
  },
  {
    id: 'nat-sprout', name: '種子萌芽', cat: '自然有機', vb: '0 0 100 120',
    render: (c) => `<path d="M50 106 V58 M50 76 Q22 68 18 42 Q44 40 50 76 Z M50 64 Q78 56 82 30 Q56 28 50 64 Z M26 106 H74" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'nat-feather', name: '羽毛輕拂', cat: '自然有機', vb: '0 0 100 140',
    render: (c) => `<path d="M22 126 Q54 70 76 14 M36 96 L56 88 M44 74 L68 64 M54 50 L74 42 M38 92 L32 68 M48 68 L44 44" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`
  },
  {
    id: 'nat-stone-stack', name: '鵝卵石堆', cat: '自然有機', vb: '0 0 120 120',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="2.2"><ellipse cx="60" cy="96" rx="42" ry="14"/><ellipse cx="60" cy="68" rx="30" ry="12"/><ellipse cx="60" cy="44" rx="20" ry="10"/><ellipse cx="60" cy="24" rx="11" ry="8"/></g>`
  },
  {
    id: 'nat-ripples', name: '漣漪三環', cat: '自然有機', vb: '0 0 180 90',
    render: (c) => `<g fill="none" stroke="${c}" stroke-width="1.8"><ellipse cx="90" cy="45" rx="26" ry="10"/><ellipse cx="90" cy="45" rx="52" ry="20"/><ellipse cx="90" cy="45" rx="78" ry="30"/></g>`
  },
  {
    id: 'nat-tree-minimal', name: '極簡樹影', cat: '自然有機', vb: '0 0 100 140',
    render: (c) => `<line x1="50" y1="126" x2="50" y2="54" stroke="${c}" stroke-width="2.6"/><circle cx="50" cy="46" r="28" fill="none" stroke="${c}" stroke-width="2.2"/><line x1="50" y1="84" x2="34" y2="68" stroke="${c}" stroke-width="2"/><line x1="50" y1="74" x2="66" y2="58" stroke="${c}" stroke-width="2"/>`
  },
  {
    id: 'badge-double-date', name: '雙圈日期印', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="2.2"/><circle cx="50" cy="50" r="34" fill="none" stroke="${c}" stroke-width="1.2"/><text x="50" y="54" text-anchor="middle" font-size="13" font-family="serif" fill="${c}" letter-spacing="1">2026</text>`
  },
  {
    id: 'badge-hex-cert', name: '六角認證章', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<polygon points="50,8 88,28 88,72 50,92 12,72 12,28" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M34 50 L46 62 L68 38" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'badge-ribbon-medal', name: '絲帶獎章', cat: '印章徽章', vb: '0 0 100 120',
    render: (c) => `<circle cx="50" cy="44" r="28" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M34 68 L26 110 L50 96 L74 110 L66 68" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`
  },
  {
    id: 'badge-gear', name: '齒輪徽記', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="18" fill="none" stroke="${c}" stroke-width="2.2"/><circle cx="50" cy="50" r="32" fill="none" stroke="${c}" stroke-width="8" stroke-dasharray="10 10"/>`
  },
  {
    id: 'badge-barcode', name: '條碼裝飾', cat: '印章徽章', vb: '0 0 180 60',
    render: (c) => `<path d="M14 10 V50 M22 10 V50 M34 10 V50 M40 10 V50 M54 10 V50 M68 10 V50 M74 10 V50 M90 10 V50 M100 10 V50 M112 10 V50 M126 10 V50 M134 10 V50 M148 10 V50 M158 10 V50 M166 10 V50" stroke="${c}" stroke-width="3"/>`
  },
  {
    id: 'badge-check-circle', name: '對勾圓章', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M30 52 L44 66 L72 34" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  {
    id: 'badge-diamond-wax', name: '菱形封蠟', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<polygon points="50,8 92,50 50,92 8,50" fill="none" stroke="${c}" stroke-width="2.4"/><circle cx="50" cy="50" r="18" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="50" cy="50" r="5" fill="${c}"/>`
  },
  {
    id: 'badge-globe', name: '地球經緯印', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="2.2"/><ellipse cx="50" cy="50" rx="18" ry="38" fill="none" stroke="${c}" stroke-width="1.6"/><line x1="12" y1="50" x2="88" y2="50" stroke="${c}" stroke-width="1.6"/><line x1="18" y1="30" x2="82" y2="30" stroke="${c}" stroke-width="1.2"/><line x1="18" y1="70" x2="82" y2="70" stroke="${c}" stroke-width="1.2"/>`
  },
  {
    id: 'badge-clock', name: '時鐘刻度印', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<circle cx="50" cy="50" r="38" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M50 18 V24 M50 76 V82 M18 50 H24 M76 50 H82 M50 50 V30 M50 50 L66 60" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`
  },
  {
    id: 'badge-cycle', name: '雙箭循環標', cat: '印章徽章', vb: '0 0 100 100',
    render: (c) => `<path d="M22 44 A28 28 0 0 1 76 36 M78 56 A28 28 0 0 1 24 64" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><polyline points="68,26 78,38 64,42" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><polyline points="32,74 22,62 36,58" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
  }
];

// ===== 程序化確定性亂數與 1,000 款擴充向量元素生成引擎 =====
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (n) => Number(n).toFixed(1);
const f2 = (n) => Number(n).toFixed(2);
const pad3 = (n) => String(n).padStart(3, '0');
const safeIdStr = (s) => String(s || '').replace(/[^a-zA-Z0-9]/g, '');

function polyPath(pts, closed = true) {
  if (!pts.length) return '';
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L${f1(pts[i][0])} ${f1(pts[i][1])}`;
  }
  return closed ? `${d} Z` : d;
}

function jitterPoints(pts, rng, jitter = 1.6, stepLen = 9, closed = false) {
  const out = [];
  const count = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < count; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.min(18, Math.ceil(dist / stepLen)));
    const nx = dist > 0.001 ? -dy / dist : 0;
    const ny = dist > 0.001 ? dx / dist : 0;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const off = (rng() - 0.5) * 2 * jitter;
      out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
  }
  if (!closed && pts.length) {
    const last = pts[pts.length - 1];
    out.push([last[0] + (rng() - 0.5) * jitter, last[1] + (rng() - 0.5) * jitter]);
  }
  return out;
}

function crayonStrokeSvg(pts, c, width, rng, closed = false) {
  const p1 = jitterPoints(pts, rng, width * 0.16, 10, closed);
  const p2 = jitterPoints(pts, rng, width * 0.28, 12, closed);
  let out = `<path d="${polyPath(p1, closed)}" fill="none" stroke="${c}" stroke-width="${f1(width)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`;
  out += `<path d="${polyPath(p2, closed)}" fill="none" stroke="${c}" stroke-width="${f1(Math.max(1.2, width * 0.52))}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${f1(4 + rng() * 7)} ${f1(2 + rng() * 4)}" opacity="0.62"/>`;
  const stride = Math.max(1, Math.floor(p1.length / 10));
  for (let i = 0; i < p1.length; i += stride) {
    const pt = p1[i];
    const spread = width * 0.65;
    out += `<circle cx="${f1(pt[0] + (rng() - 0.5) * spread)}" cy="${f1(pt[1] + (rng() - 0.5) * spread)}" r="${f1(0.8 + rng() * Math.min(2.2, width * 0.18))}" fill="${c}" opacity="${f2(0.45 + rng() * 0.45)}"/>`;
  }
  return out;
}

function starPts(cx, cy, n, rOut, rIn, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = i % 2 === 0 ? rOut : rIn;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function roundedStarPath(cx, cy, n, rOut, rIn, rot = -Math.PI / 2) {
  const pts = starPts(cx, cy, n, rOut, rIn, rot);
  const len = pts.length;
  const sx = (pts[len - 1][0] + pts[0][0]) / 2;
  const sy = (pts[len - 1][1] + pts[0][1]) / 2;
  let d = `M${f1(sx)} ${f1(sy)}`;
  for (let i = 0; i < len; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % len];
    d += ` Q${f1(cur[0])} ${f1(cur[1])} ${f1((cur[0] + next[0]) / 2)} ${f1((cur[1] + next[1]) / 2)}`;
  }
  return `${d} Z`;
}

function fourSparkPath(cx, cy, rx, ry, pinch = 0.08, rot = 0) {
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const tr = (lx, ly) => [cx + lx * cosR - ly * sinR, cy + lx * sinR + ly * cosR];
  const pT = tr(0, -ry), pR = tr(rx, 0), pB = tr(0, ry), pL = tr(-rx, 0);
  const c1 = tr(rx * pinch, -ry * pinch);
  const c2 = tr(rx * pinch, ry * pinch);
  const c3 = tr(-rx * pinch, ry * pinch);
  const c4 = tr(-rx * pinch, -ry * pinch);
  return `M${f1(pT[0])} ${f1(pT[1])} Q${f1(c1[0])} ${f1(c1[1])} ${f1(pR[0])} ${f1(pR[1])} Q${f1(c2[0])} ${f1(c2[1])} ${f1(pB[0])} ${f1(pB[1])} Q${f1(c3[0])} ${f1(c3[1])} ${f1(pL[0])} ${f1(pL[1])} Q${f1(c4[0])} ${f1(c4[1])} ${f1(pT[0])} ${f1(pT[1])} Z`;
}

function heartPts(cx, cy, sx, sy, steps = 32, rot = 0) {
  const pts = [];
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const lx = 16 * Math.pow(Math.sin(t), 3) * sx;
    const ly = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sy;
    pts.push([cx + lx * cosR - ly * sinR, cy + lx * sinR + ly * cosR]);
  }
  return pts;
}

function cumulusCloudPath(xStart, yBase, width, bumps, rng) {
  const segW = width / bumps;
  let d = `M${f1(xStart + 6)} ${f1(yBase)}`;
  d += ` Q${f1(xStart - segW * 0.22)} ${f1(Math.max(12, yBase - segW * 0.56))} ${f1(xStart + segW * 0.18)} ${f1(Math.max(14, yBase - segW * 0.68))}`;
  for (let i = 0; i < bumps; i++) {
    const lx = xStart + i * segW;
    const rx = lx + segW;
    const isCenter = i === Math.floor(bumps / 2);
    const peakH = segW * (0.6 + (isCenter ? 0.45 : 0.08) + rng() * 0.34);
    const peakY = Math.max(10, yBase - peakH - 8);
    const cpX = lx + segW * (0.35 + rng() * 0.3);
    const endX = i === bumps - 1 ? rx - segW * 0.14 : rx;
    const endY = i === bumps - 1
      ? Math.max(16, yBase - segW * 0.6)
      : Math.max(16, yBase - segW * (0.4 + rng() * 0.22));
    d += ` Q${f1(cpX)} ${f1(peakY)} ${f1(endX)} ${f1(endY)}`;
  }
  d += ` Q${f1(xStart + width + segW * 0.22)} ${f1(Math.max(20, yBase - segW * 0.32))} ${f1(xStart + width - 6)} ${f1(yBase)} Z`;
  return d;
}

function buildProceduralElements() {
  const crayonNames = ['橫掃蠟筆', '斜刷粉彩', '亂線塗塊', '手繪蠟圈', '蠟筆彩虹', '交叉排線', '油粉暈斑', '雙層蠟線', '蠟筆捲線', '蠟筆幾框'];
  const starNames = ['銳角星芒', '軟萌圓星', '編輯閃星', '星座連線', '星塵群組', '星環徽章', '劃空流星', '雙層疊星', '放射日星', '蠟筆手星'];
  const heartNames = ['飽滿愛心', '極簡心框', '雙層疊心', '一筆繞心', '蠟筆愛心', '漂浮小心', '圓環心印', '折紙幾心', '條紋斑心', '閃耀脈心'];
  const dotNames = ['彩點散落', '漸層網點', '同心圓點', '波浪點流', '黃金螺旋', '斜角淡點', '蠟質噴點', '幾陣圓點', '彗尾漸點', '點線邊框'];
  const lineNames = ['柔波平行', '手繪塗線', '鋸齒折線', '速度排線', '同心弧線', '摩斯虛線', '雙重底線', '單線渦旋', '等高流線', '裝飾括線'];
  const fogNames = ['柔光暈球', '層疊霧岸', '地平薄霧', '斜角氳氣', '飄散霧帶', '雲霧靈光'];
  const cloudNames = ['蓬鬆積雲', '線繪雲框', '蠟筆軟雲', '視差雙雲', '膠囊幾雲', '卷雲細帶', '點雨雲朵', '漂浮雲群'];

  const crayons = Array.from({ length: 150 }, (_, i) => {
    const mode = i % 10;
    const seed = 10000 + i * 97;
    const vb = (mode === 3 || mode === 5 || mode === 8 || mode === 9) ? '0 0 120 120' : (mode === 4 ? '0 0 180 100' : '0 0 220 70');
    return {
      id: `crayon-${pad3(i + 1)}`,
      name: `${crayonNames[mode]} ${pad3(i + 1)}`,
      cat: '蠟筆',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        if (mode === 0) {
          const yMid = 26 + rng() * 18;
          const amp = (rng() - 0.5) * 14;
          const w = 9 + rng() * 11;
          const pts = [];
          for (let k = 0; k <= 6; k++) pts.push([12 + k * 32, yMid + Math.sin(k * 0.8 + rng()) * amp]);
          return crayonStrokeSvg(pts, c, w, rng, false);
        }
        if (mode === 1) {
          const flip = i % 2 === 0 ? 1 : -1;
          const y1 = flip > 0 ? 52 - rng() * 12 : 18 + rng() * 12;
          const y2 = flip > 0 ? 18 + rng() * 12 : 52 - rng() * 12;
          const w = 10 + rng() * 10;
          return crayonStrokeSvg([[18, y1], [110, (y1 + y2) / 2 + (rng() - 0.5) * 14], [202, y2]], c, w, rng, false);
        }
        if (mode === 2) {
          const cols = 6 + (i % 5);
          const pts = [];
          const x0 = 18 + rng() * 14;
          const span = 184 - rng() * 24;
          for (let k = 0; k < cols; k++) {
            pts.push([x0 + (k / (cols - 1)) * span, k % 2 === 0 ? 14 + rng() * 10 : 54 - rng() * 10]);
          }
          return crayonStrokeSvg(pts, c, 6 + rng() * 5, rng, false);
        }
        if (mode === 3) {
          const r = 34 + rng() * 12;
          const pts = [];
          const steps = 18;
          const rot = rng() * Math.PI * 2;
          for (let k = 0; k <= steps; k++) {
            const a = rot + (k / steps) * Math.PI * 2.08;
            pts.push([60 + Math.cos(a) * (r + (rng() - 0.5) * 5), 60 + Math.sin(a) * (r * (0.85 + rng() * 0.2))]);
          }
          return crayonStrokeSvg(pts, c, 4.5 + rng() * 4.5, rng, false);
        }
        if (mode === 4) {
          const r = 46 + rng() * 22;
          const layers = 1 + (i % 2);
          let out = '';
          for (let l = 0; l < layers; l++) {
            const rr = r - l * 16;
            const pts = [];
            for (let k = 0; k <= 10; k++) {
              const a = Math.PI + (k / 10) * Math.PI;
              pts.push([90 + Math.cos(a) * rr, 84 + Math.sin(a) * rr]);
            }
            out += crayonStrokeSvg(pts, c, 6 + rng() * 5, rng, false);
          }
          return out;
        }
        if (mode === 5) {
          let out = '';
          const n = 3 + (i % 2);
          for (let k = 0; k < n; k++) {
            const off = k * 14 - ((n - 1) * 7);
            out += crayonStrokeSvg([[22 + off, 94], [96 + off * 0.5, 22]], c, 4.5 + rng() * 3, rng, false);
            out += crayonStrokeSvg([[22, 26 + off + 10], [98, 92 + off * 0.4]], c, 4 + rng() * 2.5, rng, false);
          }
          return out;
        }
        if (mode === 6) {
          const cx = 110 + (rng() - 0.5) * 20;
          const cy = 35;
          const rx = 56 + rng() * 36;
          const ry = 14 + rng() * 10;
          const pts = [];
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2;
            pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
          }
          let out = `<path d="${polyPath(jitterPoints(pts, rng, 3.2, 12, true), true)}" fill="${c}" opacity="0.88"/>`;
          out += crayonStrokeSvg(pts, c, 4, rng, true);
          return out;
        }
        if (mode === 7) {
          const y1 = 24 + rng() * 8;
          const y2 = 46 + rng() * 8;
          return crayonStrokeSvg([[14, y1], [110, y1 + (rng() - 0.5) * 8], [206, y1]], c, 5 + rng() * 4, rng, false)
            + crayonStrokeSvg([[28, y2], [110, y2 + (rng() - 0.5) * 7], [192, y2]], c, 3.5 + rng() * 3, rng, false);
        }
        if (mode === 8) {
          const pts = [];
          const turns = 1.8 + rng() * 1.4;
          for (let k = 0; k <= 26; k++) {
            const t = k / 26;
            const a = t * turns * Math.PI * 2;
            const r = 6 + t * 42;
            pts.push([60 + Math.cos(a) * r, 60 + Math.sin(a) * r]);
          }
          return crayonStrokeSvg(pts, c, 3.6 + rng() * 3, rng, false);
        }
        const shapeType = i % 3;
        const pts = shapeType === 0
          ? [[22, 22], [98, 20 + rng() * 6], [96, 98], [20 + rng() * 6, 96]]
          : shapeType === 1
            ? [[60, 16], [102, 96], [18, 96]]
            : [[60, 14], [104, 60], [60, 106], [16, 60]];
        return crayonStrokeSvg(pts, c, 5 + rng() * 3.5, rng, true);
      }
    };
  });

  const stars = Array.from({ length: 150 }, (_, i) => {
    const mode = i % 10;
    const seed = 20000 + i * 101;
    const vb = (mode === 3 || mode === 4 || mode === 6) ? '0 0 180 100' : '0 0 120 120';
    return {
      id: `star-p-${pad3(i + 1)}`,
      name: `${starNames[mode]} ${pad3(i + 1)}`,
      cat: '星星',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        if (mode === 0) {
          const nList = [5, 6, 7, 8, 10, 12];
          const n = nList[Math.floor(rng() * nList.length)];
          const rOut = 42 + rng() * 10;
          const rIn = rOut * (0.28 + rng() * 0.28);
          const d = polyPath(starPts(60, 60, n, rOut, rIn, -Math.PI / 2 + (rng() - 0.5) * 0.6), true);
          const v = i % 4;
          if (v === 0) return `<path d="${d}" fill="${c}"/>`;
          if (v === 1) return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(2.2 + rng() * 2)}" stroke-linejoin="round"/>`;
          if (v === 2) return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>`;
          const inner = polyPath(starPts(60, 60, n, rOut * 0.55, rIn * 0.55, -Math.PI / 2), true);
          return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="${inner}" fill="${c}"/>`;
        }
        if (mode === 1) {
          const n = 5 + (i % 3);
          const d = roundedStarPath(60, 60, n, 44 + rng() * 8, 22 + rng() * 8, (rng() - 0.5) * 0.8);
          return i % 2 === 0
            ? `<path d="${d}" fill="${c}"/>`
            : `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(3 + rng() * 2.5)}" stroke-linejoin="round"/>`;
        }
        if (mode === 2) {
          const rx = 34 + rng() * 18;
          const ry = 42 + rng() * 12;
          const d = fourSparkPath(60, 60, rx, ry, 0.05 + rng() * 0.14, (rng() - 0.5) * 0.5);
          const extra = i % 2 === 0
            ? `<path d="${fourSparkPath(92, 28, 12, 14, 0.1, 0)}" fill="${c}"/>`
            : `<circle cx="28" cy="30" r="3.5" fill="${c}"/><circle cx="94" cy="90" r="2.8" fill="${c}"/>`;
          return (i % 3 === 0 ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.6"/>` : `<path d="${d}" fill="${c}"/>`) + extra;
        }
        if (mode === 3) {
          const count = 4 + (i % 4);
          const pts = [];
          for (let k = 0; k < count; k++) pts.push([20 + (k / (count - 1)) * 140 + (rng() - 0.5) * 18, 22 + rng() * 58]);
          let out = `<path d="${polyPath(pts, false)}" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="${i % 2 === 0 ? '4 4' : 'none'}"/>`;
          pts.forEach((p, idx) => {
            if (idx % 2 === 0) out += `<path d="${fourSparkPath(p[0], p[1], 7 + rng() * 5, 7 + rng() * 5, 0.12, 0)}" fill="${c}"/>`;
            else out += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(3.2 + rng() * 3)}" fill="${c}"/>`;
          });
          return out;
        }
        if (mode === 4) {
          const count = 5 + (i % 5);
          let out = '';
          for (let k = 0; k < count; k++) {
            const x = 18 + rng() * 144;
            const y = 16 + rng() * 68;
            const s = 6 + rng() * 10;
            if (k % 3 === 0) out += `<path d="${polyPath(starPts(x, y, 5, s, s * 0.45, rng()), true)}" fill="${c}"/>`;
            else if (k % 3 === 1) out += `<path d="${fourSparkPath(x, y, s, s * 1.15, 0.1, rng())}" fill="${c}"/>`;
            else out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2 + rng() * 2.5)}" fill="${c}"/>`;
          }
          return out;
        }
        if (mode === 5) {
          const n = 5 + (i % 4);
          const sPath = polyPath(starPts(60, 60, n, 26 + rng() * 6, 12 + rng() * 4, -Math.PI / 2), true);
          const dash = i % 2 === 0 ? '4 4' : 'none';
          return `<circle cx="60" cy="60" r="46" fill="none" stroke="${c}" stroke-width="2.2" stroke-dasharray="${dash}"/><path d="${sPath}" fill="${i % 3 === 0 ? 'none' : c}" stroke="${c}" stroke-width="2"/>`;
        }
        if (mode === 6) {
          const sy = 24 + rng() * 24;
          const tailY = sy + 26 + rng() * 22;
          const headX = 148;
          let out = `<path d="M18 ${f1(tailY)} Q74 ${f1((sy + tailY) / 2 - 12)} ${headX - 8} ${f1(sy)}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;
          out += `<path d="M38 ${f1(tailY + 8)} Q86 ${f1((sy + tailY) / 2 - 2)} ${headX - 14} ${f1(sy + 7)}" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="6 5" stroke-linecap="round"/>`;
          out += `<path d="${polyPath(starPts(headX, sy, 5, 16 + rng() * 4, 7.5, -0.4), true)}" fill="${c}"/>`;
          return out;
        }
        if (mode === 7) {
          const n = 5 + (i % 4);
          const rot = rng() * 0.5;
          const d1 = polyPath(starPts(60, 60, n, 46, 22, -Math.PI / 2 + rot), true);
          const d2 = polyPath(starPts(60, 60, n, 32, 14, -Math.PI / 2 + rot + Math.PI / n), true);
          return `<path d="${d1}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="${d2}" fill="${i % 2 === 0 ? c : 'none'}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
        }
        if (mode === 8) {
          const rays = 8 + (i % 6) * 2;
          let out = `<circle cx="60" cy="60" r="${f1(10 + rng() * 8)}" fill="${i % 2 === 0 ? c : 'none'}" stroke="${c}" stroke-width="2.4"/>`;
          for (let k = 0; k < rays; k++) {
            const a = (k / rays) * Math.PI * 2;
            const r1 = 22 + rng() * 4;
            const r2 = k % 2 === 0 ? 50 : 38;
            out += `<line x1="${f1(60 + Math.cos(a) * r1)}" y1="${f1(60 + Math.sin(a) * r1)}" x2="${f1(60 + Math.cos(a) * r2)}" y2="${f1(60 + Math.sin(a) * r2)}" stroke="${c}" stroke-width="${k % 2 === 0 ? 2.6 : 1.8}" stroke-linecap="round"/>`;
          }
          return out;
        }
        const pts = starPts(60, 60, 5 + (i % 2), 44, 20, -Math.PI / 2 + (rng() - 0.5) * 0.4);
        return crayonStrokeSvg(pts, c, 4.2 + rng() * 2, rng, true);
      }
    };
  });

  const hearts = Array.from({ length: 130 }, (_, i) => {
    const mode = i % 10;
    const seed = 30000 + i * 103;
    const vb = mode === 5 ? '0 0 180 100' : (mode === 9 ? '0 0 160 110' : '0 0 120 110');
    return {
      id: `heart-p-${pad3(i + 1)}`,
      name: `${heartNames[mode]} ${pad3(i + 1)}`,
      cat: '愛心',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        const sx = 2.0 + rng() * 0.75;
        const sy = 2.1 + rng() * 0.65;
        const rot = (rng() - 0.5) * 0.42;
        if (mode === 0) {
          return `<path d="${polyPath(heartPts(60, 50, sx, sy, 32, rot), true)}" fill="${c}"/>`;
        }
        if (mode === 1) {
          const dash = i % 3 === 0 ? '6 4' : (i % 3 === 1 ? '2 5' : 'none');
          return `<path d="${polyPath(heartPts(60, 50, sx, sy, 34, rot), true)}" fill="none" stroke="${c}" stroke-width="${f1(2.4 + rng() * 2.6)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
        }
        if (mode === 2) {
          const h1 = polyPath(heartPts(56, 50, sx, sy, 30, rot), true);
          const h2 = polyPath(heartPts(64, 52, sx * 0.68, sy * 0.68, 28, rot), true);
          return `<path d="${h1}" fill="none" stroke="${c}" stroke-width="2.4"/><path d="${h2}" fill="${i % 2 === 0 ? c : 'none'}" stroke="${c}" stroke-width="2.2"/>`;
        }
        if (mode === 3) {
          const pts = heartPts(60, 48, sx * 0.9, sy * 0.9, 28, rot);
          let out = `<path d="M12 72 Q28 40 42 56 ${polyPath(pts, false).replace('M', 'L')}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
          return out + `<path d="M74 52 Q94 34 108 56" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="0.7"/>`;
        }
        if (mode === 4) {
          const pts = heartPts(60, 50, sx * 0.95, sy * 0.95, 24, rot);
          return crayonStrokeSvg(pts, c, 4.4 + rng() * 2, rng, true);
        }
        if (mode === 5) {
          const count = 2 + (i % 3);
          let out = '';
          for (let k = 0; k < count; k++) {
            const hx = 34 + (k / Math.max(1, count - 1)) * 112 + (rng() - 0.5) * 14;
            const hy = 34 + rng() * 34;
            const sc = 0.8 + rng() * 0.8;
            const d = polyPath(heartPts(hx, hy, sc, sc, 24, (rng() - 0.5) * 0.6), true);
            out += k % 2 === 0 ? `<path d="${d}" fill="${c}"/>` : `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2"/>`;
          }
          return out;
        }
        if (mode === 6) {
          const h = polyPath(heartPts(60, 50, 1.5, 1.55, 28, 0), true);
          return `<circle cx="60" cy="54" r="44" fill="none" stroke="${c}" stroke-width="2.2" stroke-dasharray="${i % 2 === 0 ? '4 4' : 'none'}"/><path d="${h}" fill="${i % 2 === 0 ? c : 'none'}" stroke="${c}" stroke-width="2.2"/>`;
        }
        if (mode === 7) {
          const hGeo = 'M60 92 L18 46 L36 22 L60 36 L84 22 L102 46 Z';
          const inner = '<path d="M60 36 V92 M18 46 H102 M36 22 L60 64 L84 22" fill="none" stroke="' + c + '" stroke-width="1.6"/>';
          return i % 2 === 0
            ? `<path d="${hGeo}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/>${inner}`
            : `<path d="${hGeo}" fill="${c}" opacity="0.9"/>`;
        }
        if (mode === 8) {
          const hPath = polyPath(heartPts(60, 50, 2.35, 2.35, 32, 0), true);
          const cpId = `hcp-${pad3(i + 1)}`;
          let inner = '';
          if (i % 2 === 0) {
            for (let y = 16; y <= 98; y += 9) inner += `<line x1="12" y1="${y}" x2="108" y2="${y - 12}" stroke="${c}" stroke-width="3.2"/>`;
          } else {
            for (let r = 0; r < 6; r++) for (let col = 0; col < 6; col++) inner += `<circle cx="${22 + col * 15}" cy="${22 + r * 14}" r="3.4" fill="${c}"/>`;
          }
          return `<defs><clipPath id="${cpId}"><path d="${hPath}"/></clipPath></defs><g clip-path="url(#${cpId})">${inner}</g><path d="${hPath}" fill="none" stroke="${c}" stroke-width="2.4"/>`;
        }
        const h = polyPath(heartPts(80, 52, 1.9, 1.95, 30, 0), true);
        let out = `<path d="${h}" fill="${i % 2 === 0 ? c : 'none'}" stroke="${c}" stroke-width="2.4"/>`;
        out += `<path d="M12 54 H38 M122 54 H148 M28 24 L42 36 M132 24 L118 36 M28 84 L42 72 M132 84 L118 72" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
        return out;
      }
    };
  });

  const dots = Array.from({ length: 160 }, (_, i) => {
    const mode = i % 10;
    const seed = 40000 + i * 107;
    const vb = (mode === 2 || mode === 4 || mode === 7) ? '0 0 140 140' : '0 0 220 90';
    return {
      id: `dot-p-${pad3(i + 1)}`,
      name: `${dotNames[mode]} ${pad3(i + 1)}`,
      cat: '點陣',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        let out = '';
        if (mode === 0) {
          const n = 10 + (i % 14);
          for (let k = 0; k < n; k++) {
            const x = 14 + rng() * 192;
            const y = 12 + rng() * 66;
            const r = 2.2 + rng() * 5.8;
            out += k % 4 === 0
              ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${c}" stroke-width="1.8"/>`
              : `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}"/>`;
          }
          return out;
        }
        if (mode === 1) {
          const cols = 8 + (i % 5);
          const rows = 4 + (i % 2);
          for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
            const t = i % 2 === 0 ? col / (cols - 1) : 1 - col / (cols - 1);
            const rad = 1.2 + t * 4.8;
            out += `<circle cx="${f1(16 + (col / (cols - 1)) * 188)}" cy="${f1(16 + (r / (rows - 1)) * 58)}" r="${f1(rad)}" fill="${c}"/>`;
          }
          return out;
        }
        if (mode === 2) {
          const rings = 1 + (i % 3);
          for (let rg = 0; rg < rings; rg++) {
            const radRing = 24 + rg * 20;
            const cnt = 8 + rg * 6;
            for (let k = 0; k < cnt; k++) {
              const a = (k / cnt) * Math.PI * 2 + rg * 0.25;
              out += `<circle cx="${f1(70 + Math.cos(a) * radRing)}" cy="${f1(70 + Math.sin(a) * radRing)}" r="${f1(2.2 + (rings - rg) * 0.8)}" fill="${c}"/>`;
            }
          }
          return out;
        }
        if (mode === 3) {
          const streams = 1 + (i % 3);
          const freq = 0.45 + rng() * 0.4;
          for (let s = 0; s < streams; s++) {
            for (let k = 0; k < 15; k++) {
              const x = 14 + k * 13.5;
              const y = 45 + (s - (streams - 1) / 2) * 18 + Math.sin(k * freq + s) * 14;
              out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2.4 + rng() * 2.2)}" fill="${c}"/>`;
            }
          }
          return out;
        }
        if (mode === 4) {
          const cnt = 24 + (i % 16);
          for (let k = 1; k <= cnt; k++) {
            const a = k * 2.39996;
            const r = Math.sqrt(k) * (9 + rng() * 1.4);
            if (r > 58) break;
            out += `<circle cx="${f1(70 + Math.cos(a) * r)}" cy="${f1(70 + Math.sin(a) * r)}" r="${f1(2 + (k / cnt) * 2.8)}" fill="${c}"/>`;
          }
          return out;
        }
        if (mode === 5) {
          for (let r = 0; r < 5; r++) for (let col = 0; col < 10; col++) {
            const diag = (col / 9 + r / 4) / 2;
            if (diag < 0.35 + rng() * 0.25) {
              out += `<circle cx="${f1(18 + col * 20)}" cy="${f1(14 + r * 15)}" r="${f1(1.8 + (1 - diag) * 3.2)}" fill="${c}"/>`;
            }
          }
          return out;
        }
        if (mode === 6) {
          const cnt = 30 + (i % 20);
          for (let k = 0; k < cnt; k++) {
            const angle = rng() * Math.PI * 2;
            const dist = Math.pow(rng(), 0.7);
            const x = 110 + Math.cos(angle) * dist * 95;
            const y = 45 + Math.sin(angle) * dist * 34;
            out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.9 + rng() * 2.8)}" fill="${c}" opacity="${f2(0.45 + rng() * 0.5)}"/>`;
          }
          return out;
        }
        if (mode === 7) {
          const step = 22;
          for (let r = -2; r <= 2; r++) for (let col = -2; col <= 2; col++) {
            if (Math.abs(r) + Math.abs(col) <= 2 + (i % 2)) {
              out += `<circle cx="${f1(70 + col * step)}" cy="${f1(70 + r * step)}" r="${f1(3.2 + (2 - Math.abs(r)) * 0.7)}" fill="${c}"/>`;
            }
          }
          return out;
        }
        if (mode === 8) {
          const cnt = 12 + (i % 6);
          for (let k = 0; k < cnt; k++) {
            const t = k / (cnt - 1);
            out += `<circle cx="${f1(18 + t * 184)}" cy="${f1(45 + Math.sin(t * 4) * 14)}" r="${f1(8 * (1 - t) + 1.2)}" fill="${c}"/>`;
          }
          return out;
        }
        for (let k = 0; k < 10; k++) {
          out += `<circle cx="${f1(16 + k * 21)}" cy="14" r="3" fill="${c}"/><circle cx="${f1(16 + k * 21)}" cy="76" r="3" fill="${c}"/>`;
        }
        return out + `<circle cx="16" cy="45" r="3" fill="${c}"/><circle cx="205" cy="45" r="3" fill="${c}"/>`;
      }
    };
  });

  const lines = Array.from({ length: 160 }, (_, i) => {
    const mode = i % 10;
    const seed = 50000 + i * 109;
    const vb = (mode === 4 || mode === 7) ? '0 0 140 140' : '0 0 220 70';
    return {
      id: `line-p-${pad3(i + 1)}`,
      name: `${lineNames[mode]} ${pad3(i + 1)}`,
      cat: '線條',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        if (mode === 0) {
          const count = 1 + (i % 3);
          const freq = 0.04 + rng() * 0.05;
          const amp = 8 + rng() * 14;
          let out = '';
          for (let l = 0; l < count; l++) {
            const yBase = 35 + (l - (count - 1) / 2) * 12;
            const pts = [];
            for (let x = 10; x <= 210; x += 8) pts.push([x, yBase + Math.sin(x * freq + l * 0.6) * amp]);
            out += `<path d="${polyPath(pts, false)}" fill="none" stroke="${c}" stroke-width="${f1(2 + rng() * 1.6)}" stroke-linecap="round"/>`;
          }
          return out;
        }
        if (mode === 1) {
          const pts = [];
          for (let k = 0; k <= 10; k++) pts.push([12 + k * 19.6, 35 + (rng() - 0.5) * 44]);
          return `<path d="${polyPath(pts, false)}" fill="none" stroke="${c}" stroke-width="${f1(2.2 + rng() * 2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
        }
        if (mode === 2) {
          const segs = 6 + (i % 8);
          const count = 1 + (i % 2);
          let out = '';
          for (let l = 0; l < count; l++) {
            const yOff = l * 14 - (count === 2 ? 7 : 0);
            const pts = [];
            for (let k = 0; k <= segs; k++) pts.push([14 + (k / segs) * 192, (k % 2 === 0 ? 18 : 52) + yOff]);
            out += `<path d="${polyPath(pts, false)}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="miter"/>`;
          }
          return out;
        }
        if (mode === 3) {
          const n = 5 + (i % 7);
          let out = '';
          for (let k = 0; k < n; k++) {
            const x = 14 + (k / (n - 1)) * 168;
            out += `<line x1="${f1(x)}" y1="56" x2="${f1(x + 22)}" y2="14" stroke="${c}" stroke-width="${f1(1.8 + rng() * 2.8)}" stroke-linecap="round"/>`;
          }
          return out;
        }
        if (mode === 4) {
          const rings = 3 + (i % 4);
          let out = '';
          for (let k = 0; k < rings; k++) {
            const r = 20 + k * (96 / rings);
            out += `<path d="M20 ${f1(120 - r)} A${f1(r)} ${f1(r)} 0 0 1 ${f1(20 + r)} 120" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
          }
          return out;
        }
        if (mode === 5) {
          const p1 = 4 + (i % 12);
          const p2 = 6 + (i % 8);
          return `<line x1="12" y1="35" x2="208" y2="35" stroke="${c}" stroke-width="${f1(3 + rng() * 4)}" stroke-linecap="round" stroke-dasharray="${p1} ${p2} ${p1 * 2} ${p2}"/>`;
        }
        if (mode === 6) {
          const bow = (rng() - 0.5) * 18;
          return `<path d="M10 24 Q110 ${f1(24 + bow)} 210 24" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`
            + `<path d="M26 42 Q110 ${f1(42 + bow * 0.7)} 194 42" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
        }
        if (mode === 7) {
          const pts = [];
          const turns = 2 + (i % 3);
          for (let k = 0; k <= 42; k++) {
            const t = k / 42;
            const a = t * turns * Math.PI * 2;
            const r = 6 + t * 50;
            pts.push([70 + Math.cos(a) * r, 70 + Math.sin(a) * r]);
          }
          return `<path d="${polyPath(pts, false)}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;
        }
        if (mode === 8) {
          let out = '';
          const layers = 3 + (i % 3);
          for (let l = 0; l < layers; l++) {
            const yb = 14 + l * (42 / (layers - 1));
            out += `<path d="M8 ${f1(yb)} Q64 ${f1(yb - 10 + rng() * 20)} 110 ${f1(yb)} T212 ${f1(yb)}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`;
          }
          return out;
        }
        return `<path d="M16 54 Q30 16 56 35 T110 35 T164 35 T204 16" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="54" r="3.5" fill="${c}"/><circle cx="204" cy="16" r="3.5" fill="${c}"/>`;
      }
    };
  });

  const fogs = Array.from({ length: 120 }, (_, i) => {
    const mode = i % 6;
    const seed = 60000 + i * 113;
    const vb = (mode === 0 || mode === 3) ? '0 0 160 160' : '0 0 240 120';
    return {
      id: `fog-p-${pad3(i + 1)}`,
      name: `${fogNames[mode]} ${pad3(i + 1)}`,
      cat: '霧氣',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        const safe = safeIdStr(c);
        const gid = `fg-${pad3(i + 1)}-${safe}`;
        if (mode === 0) {
          const cx = 80 + (rng() - 0.5) * 20;
          const cy = 80 + (rng() - 0.5) * 20;
          const r = 56 + rng() * 18;
          return `<defs><radialGradient id="${gid}"><stop offset="0%" stop-color="${c}" stop-opacity="0.82"/><stop offset="48%" stop-color="${c}" stop-opacity="0.38"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="url(#${gid})"/>`;
        }
        if (mode === 1) {
          let defs = `<defs><radialGradient id="${gid}"><stop offset="0%" stop-color="${c}" stop-opacity="0.72"/><stop offset="55%" stop-color="${c}" stop-opacity="0.3"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`;
          let out = '';
          const puffs = 3 + (i % 4);
          for (let k = 0; k < puffs; k++) {
            const px = 48 + (k / Math.max(1, puffs - 1)) * 144 + (rng() - 0.5) * 20;
            const py = 54 + (rng() - 0.5) * 26;
            out += `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(42 + rng() * 26)}" ry="${f1(26 + rng() * 18)}" fill="url(#${gid})"/>`;
          }
          return defs + out;
        }
        if (mode === 2) {
          let defs = `<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="240" y2="0"><stop offset="0%" stop-color="${c}" stop-opacity="0"/><stop offset="30%" stop-color="${c}" stop-opacity="0.74"/><stop offset="70%" stop-color="${c}" stop-opacity="0.7"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>`;
          let out = '';
          const bands = 2 + (i % 3);
          for (let k = 0; k < bands; k++) {
            const y = 26 + k * (68 / Math.max(1, bands - 1));
            out += `<rect x="${f1(rng() * 18)}" y="${f1(y - 14)}" width="${f1(200 + rng() * 34)}" height="${f1(22 + rng() * 18)}" rx="18" fill="url(#${gid})" opacity="${f2(0.5 + rng() * 0.4)}"/>`;
          }
          return defs + out;
        }
        if (mode === 3) {
          const cx = i % 2 === 0 ? 44 : 116;
          const cy = i % 4 < 2 ? 44 : 116;
          return `<defs><radialGradient id="${gid}"><stop offset="0%" stop-color="${c}" stop-opacity="0.85"/><stop offset="50%" stop-color="${c}" stop-opacity="0.35"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${cx}" cy="${cy}" r="96" fill="url(#${gid})"/>`;
        }
        if (mode === 4) {
          const y1 = 36 + (rng() - 0.5) * 18;
          const y2 = 76 + (rng() - 0.5) * 18;
          const defs = `<defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="240" y2="0"><stop offset="0%" stop-color="${c}" stop-opacity="0"/><stop offset="28%" stop-color="${c}" stop-opacity="0.76"/><stop offset="72%" stop-color="${c}" stop-opacity="0.72"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>`;
          return `${defs}<path d="M10 ${f1(y1)} Q78 ${f1(y1 - 24)} 136 ${f1(y1 + 6)} T230 ${f1(y1 - 6)}" fill="none" stroke="url(#${gid})" stroke-width="${f1(22 + rng() * 14)}" stroke-linecap="round"/><path d="M18 ${f1(y2)} Q92 ${f1(y2 + 22)} 150 ${f1(y2 - 8)} T226 ${f1(y2 + 6)}" fill="none" stroke="url(#${gid})" stroke-width="${f1(14 + rng() * 12)}" stroke-linecap="round"/>`;
        }
        const defs = `<defs><radialGradient id="${gid}"><stop offset="0%" stop-color="${c}" stop-opacity="0.8"/><stop offset="52%" stop-color="${c}" stop-opacity="0.32"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`;
        return `${defs}<ellipse cx="120" cy="60" rx="92" ry="44" fill="url(#${gid})"/><circle cx="${f1(66 + rng() * 30)}" cy="${f1(42 + rng() * 16)}" r="38" fill="url(#${gid})"/><circle cx="${f1(144 + rng() * 30)}" cy="${f1(66 + rng() * 16)}" r="36" fill="url(#${gid})"/>`;
      }
    };
  });

  const clouds = Array.from({ length: 130 }, (_, i) => {
    const mode = i % 8;
    const seed = 70000 + i * 127;
    const vb = mode === 5 ? '0 0 220 70' : '0 0 180 108';
    return {
      id: `cloud-p-${pad3(i + 1)}`,
      name: `${cloudNames[mode]} ${pad3(i + 1)}`,
      cat: '雲朵',
      vb,
      isNew: true,
      render: (c) => {
        const rng = createRng(seed);
        if (mode === 0) {
          const w = 96 + rng() * 34;
          const x0 = (180 - w) / 2;
          return `<path d="${cumulusCloudPath(x0, 86, w, 3 + (i % 3), rng)}" fill="${c}"/>`;
        }
        if (mode === 1) {
          const w = 98 + rng() * 32;
          const x0 = (180 - w) / 2;
          const dash = i % 3 === 0 ? '6 4' : 'none';
          return `<path d="${cumulusCloudPath(x0, 86, w, 3 + (i % 3), rng)}" fill="none" stroke="${c}" stroke-width="${f1(2.4 + rng() * 2)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
        }
        if (mode === 2) {
          const bumps = 3 + (i % 2);
          const pts = [];
          const x0 = 32, x1 = 148, yb = 84;
          pts.push([x0, yb]);
          for (let k = 0; k <= bumps * 4; k++) {
            const t = k / (bumps * 4);
            const x = x0 + (x1 - x0) * t;
            const arch = Math.sin(t * Math.PI) * 38;
            const bump = Math.abs(Math.sin(t * Math.PI * bumps)) * 18;
            pts.push([x, yb - 12 - arch - bump]);
          }
          pts.push([x1, yb]);
          return crayonStrokeSvg(pts, c, 4 + rng() * 2, rng, true);
        }
        if (mode === 3) {
          const pBack = cumulusCloudPath(34, 72, 92, 3, rng);
          const pFront = cumulusCloudPath(60, 90, 92, 3, rng);
          return `<path d="${pBack}" fill="${c}" opacity="0.45"/><path d="${pFront}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/>`;
        }
        if (mode === 4) {
          const w1 = 68 + rng() * 44;
          const w2 = 104 + rng() * 42;
          const w3 = 78 + rng() * 42;
          return `<rect x="${f1(90 - w1 / 2)}" y="24" width="${f1(w1)}" height="22" rx="11" fill="${c}"/>`
            + `<rect x="${f1(90 - w2 / 2)}" y="44" width="${f1(w2)}" height="24" rx="12" fill="${c}"/>`
            + `<rect x="${f1(90 - w3 / 2)}" y="66" width="${f1(w3)}" height="18" rx="9" fill="${c}"/>`;
        }
        if (mode === 5) {
          let out = '';
          const n = 2 + (i % 2);
          for (let k = 0; k < n; k++) {
            const y = 20 + k * 24;
            const w = 110 + rng() * 68;
            out += `<rect x="${f1(20 + rng() * (200 - w))}" y="${y}" width="${f1(w)}" height="${f1(9 + rng() * 6)}" rx="8" fill="${c}"/>`;
          }
          return out;
        }
        if (mode === 6) {
          const p = cumulusCloudPath(40, 68, 100, 3 + (i % 2), rng);
          let drops = '';
          for (let k = 0; k < 5; k++) {
            const dx = 54 + k * 18;
            const dy = 78 + (k % 2) * 8;
            drops += i % 2 === 0
              ? `<circle cx="${dx}" cy="${dy}" r="3" fill="${c}"/>`
              : `<line x1="${dx}" y1="${dy - 4}" x2="${dx - 4}" y2="${dy + 6}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
          }
          return `<path d="${p}" fill="${i % 3 === 0 ? c : 'none'}" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>${drops}`;
        }
        const c1 = cumulusCloudPath(18, 62, 62, 3, rng);
        const c2 = cumulusCloudPath(96, 54, 60, 3, rng);
        const c3 = cumulusCloudPath(56, 92, 68, 3, rng);
        return `<path d="${c1}" fill="${c}" opacity="0.65"/><path d="${c2}" fill="none" stroke="${c}" stroke-width="2.2"/><path d="${c3}" fill="${c}"/>`;
      }
    };
  });

  const buckets = [crayons, stars, hearts, dots, lines, fogs, clouds];
  const maxLen = Math.max(...buckets.map((b) => b.length));
  const mixed = [];
  for (let i = 0; i < maxLen; i++) {
    for (const bucket of buckets) {
      if (i < bucket.length) mixed.push(bucket[i]);
    }
  }
  return mixed;
}

const EXTRA_SVGS = buildProceduralElements();
GEOMETRIC_SVGS.push(...EXTRA_SVGS);

const SVG_MAP = new Map(GEOMETRIC_SVGS.map((g) => [g.id, g]));

const SVG_CAT_COUNTS = SVG_CATEGORIES.reduce((acc, cat) => {
  acc[cat] = cat === '全部' ? GEOMETRIC_SVGS.length : GEOMETRIC_SVGS.filter((g) => g.cat === cat).length;
  return acc;
}, {});

function calcDefaultSvgSize(vb) {
  const parts = (vb || '0 0 180 100').split(/\s+/).map(Number);
  const vw = parts[2] > 0 ? parts[2] : 180;
  const vh = parts[3] > 0 ? parts[3] : 100;
  const ratio = Math.min(220 / vw, 160 / vh);
  const w = Math.max(48, Math.round(vw * ratio));
  const h = Math.max(36, Math.round(vh * ratio));
  return { w, h, x: Math.round((CANVAS_W - w) / 2), y: Math.round((CANVAS_H - h) / 2) };
}

const uid = () => Math.random().toString(36).slice(2, 9);

function placeCentered(cx, cy, w, h) {
  return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h };
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function normalizeHex(input) {
  if (!input) return null;
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex.split('').map((ch) => ch + ch).join('');
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `#${hex.toUpperCase()}`;
  }
  return null;
}

function hexToHsv(hex) {
  const norm = normalizeHex(hex) || '#000000';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToHex(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h >= 0 && h < 60) { r = c; g = x; b = 0; }
  else if (h >= 60 && h < 120) { r = x; g = c; b = 0; }
  else if (h >= 120 && h < 180) { r = 0; g = c; b = x; }
  else if (h >= 180 && h < 240) { r = 0; g = x; b = c; }
  else if (h >= 240 && h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function HsvColorPicker({ value, onChange }) {
  const initialHex = normalizeHex(value) || '#1E4D40';
  const [hsv, setHsv] = useState(() => hexToHsv(initialHex));
  const [hexDraft, setHexDraft] = useState(initialHex);
  const lastEmittedRef = useRef(initialHex);
  const svRef = useRef(null);
  const hueRef = useRef(null);
  const nativeColorRef = useRef(null);

  useEffect(() => {
    const norm = normalizeHex(value);
    if (norm && norm !== lastEmittedRef.current) {
      setHsv(hexToHsv(norm));
      setHexDraft(norm);
      lastEmittedRef.current = norm;
    }
  }, [value]);

  const emitColor = (nextHsv) => {
    setHsv(nextHsv);
    const hex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    lastEmittedRef.current = hex;
    setHexDraft(hex);
    onChange(hex);
  };

  const updateSvFromPointer = (clientX, clientY) => {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp((clientX - rect.left) / rect.width, 0, 1);
    const v = clamp(1 - (clientY - rect.top) / rect.height, 0, 1);
    emitColor({ ...hsv, s, v });
  };

  const updateHueFromPointer = (clientX) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    emitColor({ ...hsv, h: ratio * 360 });
  };

  const handleSvPointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    updateSvFromPointer(e.clientX, e.clientY);
    const onMove = (ev) => updateSvFromPointer(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleHuePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    updateHueFromPointer(e.clientX);
    const onMove = (ev) => updateHueFromPointer(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleHexInput = (e) => {
    const raw = e.target.value;
    setHexDraft(raw);
    const norm = normalizeHex(raw);
    if (norm) {
      lastEmittedRef.current = norm;
      setHsv(hexToHsv(norm));
      onChange(norm);
    }
  };

  const handleEyedropper = async () => {
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      try {
        const dropper = new window.EyeDropper();
        const result = await dropper.open();
        const norm = normalizeHex(result.sRGBHex);
        if (norm) {
          lastEmittedRef.current = norm;
          setHsv(hexToHsv(norm));
          setHexDraft(norm);
          onChange(norm);
        }
        return;
      } catch {
        return;
      }
    }
    nativeColorRef.current?.click();
  };

  const pureHueHex = hsvToHex(hsv.h, 1, 1);
  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);

  return (
    <div className="space-y-2.5 p-2.5 rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div
        ref={svRef}
        onPointerDown={handleSvPointerDown}
        style={{
          backgroundColor: pureHueHex,
          backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
          touchAction: 'none'
        }}
        className="relative w-full h-32 rounded-xl cursor-crosshair select-none overflow-hidden"
      >
        <div
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: currentHex
          }}
          className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_5px_rgba(0,0,0,0.45)] pointer-events-none"
        />
      </div>

      <div
        ref={hueRef}
        onPointerDown={handleHuePointerDown}
        style={{
          background: 'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
          touchAction: 'none'
        }}
        className="relative w-full h-3.5 rounded-full cursor-pointer select-none"
      >
        <div
          style={{
            left: `${(hsv.h / 360) * 100}%`,
            backgroundColor: pureHueHex,
            width: 18,
            height: 18
          }}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_5px_rgba(0,0,0,0.4)] pointer-events-none"
        />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white focus-within:border-[#1E4D40]">
          <span
            className="w-5 h-5 rounded-full border border-stone-200 shrink-0"
            style={{ backgroundColor: currentHex }}
          />
          <input
            type="text"
            value={hexDraft}
            onChange={handleHexInput}
            onBlur={() => setHexDraft(currentHex)}
            spellCheck={false}
            className="w-full text-xs font-mono text-stone-800 bg-transparent focus:outline-none uppercase"
          />
        </div>
        <button
          type="button"
          onClick={handleEyedropper}
          title="吸取顏色"
          className="w-9 h-9 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 flex items-center justify-center shrink-0 text-stone-700"
        >
          <Pipette className="w-4 h-4" />
        </button>
        <input
          ref={nativeColorRef}
          type="color"
          value={currentHex}
          onChange={(e) => {
            const norm = normalizeHex(e.target.value);
            if (norm) {
              lastEmittedRef.current = norm;
              setHsv(hexToHsv(norm));
              setHexDraft(norm);
              onChange(norm);
            }
          }}
          className="sr-only"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function createInitialSlides() {
  const s1 = {
    id: uid(),
    label: '01',
    elements: [
      { id: uid(), type: 'svg', svgId: 'blob-arch', x: 590, y: 40, w: 320, h: 460, colorRole: 'primary', opacity: 0.12 },
      { id: uid(), type: 'svg', svgId: 'geo-arch-blueprint', x: 640, y: 100, w: 220, h: 280, colorRole: 'primary', opacity: 0.65 },
      { id: uid(), type: 'svg', svgId: 'star-eight-compass', x: 760, y: 360, w: 96, h: 96, colorRole: 'accent', opacity: 0.9 },
      { id: uid(), type: 'svg', svgId: 'brush-vertical-drip', x: 34, y: 60, w: 40, h: 400, colorRole: 'accent', opacity: 0.45 },
      { id: uid(), type: 'text', role: 'kicker', text: 'DELF B2 · DÉBAT DE SOCIÉTÉ', x: 88, y: 68, w: 420, h: 24, fontSize: 12, font: 'mono', bold: true, align: 'left', colorRole: 'accent', letterSpacing: 2.5, lineHeight: 1.3 },
      { id: uid(), type: 'text', role: 'title', text: 'Les Zones à\nFaibles Émissions\n(ZFE)', x: 88, y: 112, w: 500, h: 210, fontSize: 48, font: 'editorial', bold: true, align: 'left', colorRole: 'text', letterSpacing: 0.2, lineHeight: 1.15 },
      { id: uid(), type: 'svg', svgId: 'brush-marker-tilt', x: 88, y: 326, w: 310, h: 26, colorRole: 'accent', opacity: 0.4 },
      { id: uid(), type: 'text', role: 'body', text: 'Urgence sanitaire ou exclusion sociale ?\n全面推動「低排放區」：公衛迫切需求，還是社會排擠？', x: 88, y: 376, w: 480, h: 68, fontSize: 16, font: 'sans', bold: false, align: 'left', colorRole: 'muted', letterSpacing: 0.2, lineHeight: 1.6 },
      { id: uid(), type: 'svg', svgId: 'badge-vertical-chop', x: 850, y: 40, w: 48, h: 96, colorRole: 'accent', opacity: 0.85 }
    ]
  };

  const s2 = {
    id: uid(),
    label: '02',
    elements: [
      { id: uid(), type: 'svg', svgId: 'grid-polar-net', x: 48, y: 90, w: 360, h: 360, colorRole: 'primary', opacity: 0.14 },
      { id: uid(), type: 'svg', svgId: 'geo-concentric-3', x: 96, y: 138, w: 264, h: 264, colorRole: 'accent', opacity: 0.4 },
      { id: uid(), type: 'text', role: 'title', text: 'Crit’Air', x: 96, y: 218, w: 264, h: 64, fontSize: 52, font: 'editorial', bold: true, align: 'center', colorRole: 'primary', letterSpacing: 1, lineHeight: 1.1 },
      { id: uid(), type: 'text', role: 'body', text: '限制老舊高污染車輛進城\n每年數萬人過早死亡', x: 96, y: 288, w: 264, h: 52, fontSize: 13, font: 'sans', bold: false, align: 'center', colorRole: 'muted', letterSpacing: 0.5, lineHeight: 1.5 },
      { id: uid(), type: 'text', role: 'kicker', text: '02 — CONTEXTE ET PROBLÉMATIQUE', x: 448, y: 60, w: 440, h: 24, fontSize: 12, font: 'mono', bold: true, align: 'left', colorRole: 'accent', letterSpacing: 2, lineHeight: 1.3 },
      { id: uid(), type: 'text', role: 'title', text: 'Un objectif consensuel,\nune application contestée', x: 448, y: 92, w: 448, h: 88, fontSize: 32, font: 'editorial', bold: true, align: 'left', colorRole: 'text', letterSpacing: 0.2, lineHeight: 1.2 },
      { id: uid(), type: 'card', title: '公衛共識（Faire consensus）', body: '• 衛生當局警告空氣品質惡化造成大量 décès prématurés。\n• 守護公共健康成為法國地方政策最敏感的焦點議題。', x: 448, y: 204, w: 448, h: 124, cardStyle: 'left-rule', font: 'sans', fontSize: 14, colorRole: 'primary' },
      { id: uid(), type: 'card', title: '執行爭議（Vive opposition）', body: '• 固然立意良善，但實際管制引發駕駛人與市郊官員強烈反彈。\n• 反對者痛批此舉為有失公平的社會排擠措施。', x: 448, y: 348, w: 448, h: 124, cardStyle: 'hard-shadow', font: 'sans', fontSize: 14, colorRole: 'accent' }
    ]
  };

  const s3 = {
    id: uid(),
    label: '03',
    elements: [
      { id: uid(), type: 'svg', svgId: 'geo-steps', x: 520, y: 310, w: 390, h: 210, colorRole: 'primary', opacity: 0.14 },
      { id: uid(), type: 'svg', svgId: 'brush-dry-slash', x: 48, y: 40, w: 220, h: 90, colorRole: 'accent', opacity: 0.22 },
      { id: uid(), type: 'text', role: 'kicker', text: '03 — ARGUMENTS FAVORABLES', x: 68, y: 54, w: 440, h: 24, fontSize: 12, font: 'mono', bold: true, align: 'left', colorRole: 'accent', letterSpacing: 2, lineHeight: 1.3 },
      { id: uid(), type: 'text', role: 'title', text: 'Un impératif\nsanitaire immédiat', x: 68, y: 84, w: 420, h: 92, fontSize: 38, font: 'editorial', bold: true, align: 'left', colorRole: 'text', letterSpacing: 0.2, lineHeight: 1.15 },
      { id: uid(), type: 'card', title: '01 · 保護最脆弱族群', body: '• 減少細懸浮微粒（PM2.5）與氮氧化物（NOx）。\n• 守護幹道周邊兒童、高齡長者與慢性病患。', x: 68, y: 210, w: 370, h: 148, cardStyle: 'soft-fill', font: 'sans', fontSize: 14, colorRole: 'primary' },
      { id: uid(), type: 'svg', svgId: 'stroke-arrow', x: 448, y: 236, w: 96, h: 48, colorRole: 'accent', opacity: 0.85 },
      { id: uid(), type: 'card', title: '02 · 加速潔淨交通轉型', body: '• 促使物流企業與民眾汰換老舊車隊（flotte）。\n• 轉向自行車、共乘與大眾運輸系統。', x: 520, y: 296, w: 370, h: 148, cardStyle: 'double-line', font: 'sans', fontSize: 14, colorRole: 'accent' },
      { id: uid(), type: 'svg', svgId: 'nat-ginkgo', x: 760, y: 72, w: 120, h: 120, colorRole: 'primary', opacity: 0.45 }
    ]
  };

  const s4 = {
    id: uid(),
    label: '04',
    elements: [
      { id: uid(), type: 'svg', svgId: 'frame-hazard-stripe', x: 0, y: 0, w: 960, h: 28, colorRole: 'accent', opacity: 0.55 },
      { id: uid(), type: 'svg', svgId: 'grid-diag-dots', x: 640, y: 340, w: 280, h: 180, colorRole: 'primary', opacity: 0.16 },
      { id: uid(), type: 'text', role: 'kicker', text: '04 — CONTRE-ARGUMENTS & INQUIÉTUDES', ...placeCentered(480, 68, 420, 24), fontSize: 12, font: 'mono', bold: true, align: 'center', colorRole: 'accent', letterSpacing: 2, lineHeight: 1.3 },
      { id: uid(), type: 'text', role: 'title', text: '« Une écologie punitive ? »', ...placeCentered(480, 120, 760, 64), fontSize: 44, font: 'editorial', bold: true, italic: true, align: 'center', colorRole: 'text', letterSpacing: 0.2, lineHeight: 1.15 },
      { id: uid(), type: 'svg', svgId: 'brush-double-mark', ...placeCentered(480, 168, 320, 32), colorRole: 'accent', opacity: 0.3 },
      { id: uid(), type: 'card', title: 'D’une part · 弱勢家庭的經濟門檻', body: '• 即使有補助，經濟弱勢家庭（ménages modestes）仍無力購置電動車或較新車款。\n• 且他們多居住在大眾運輸覆蓋不足（mal desservies）的偏遠區域。', x: 68, y: 214, w: 824, h: 112, cardStyle: 'dashed', font: 'sans', fontSize: 15, colorRole: 'accent' },
      { id: uid(), type: 'card', title: 'D’autre part · 加劇城鄉地理裂痕', body: '• 將通勤勞工排除於就業與公共服務集中的市中心之外。\n• 恐加深富裕都會核心與被遺忘市郊間的「fracture territoriale」。', x: 68, y: 350, w: 824, h: 112, cardStyle: 'hard-shadow', font: 'sans', fontSize: 15, colorRole: 'primary' }
    ]
  };

  const s5 = {
    id: uid(),
    label: '05',
    elements: [
      { id: uid(), type: 'svg', svgId: 'geo-bauhaus', ...placeCentered(480, 82, 92, 92), colorRole: 'accent', opacity: 0.85 },
      { id: uid(), type: 'text', role: 'kicker', text: '05 — CONCLUSION NUANCÉE', ...placeCentered(480, 144, 340, 22), fontSize: 12, font: 'mono', bold: true, align: 'center', colorRole: 'primary', letterSpacing: 2.5, lineHeight: 1.3 },
      { id: uid(), type: 'text', role: 'title', text: 'Un accompagnement social ambitieux', ...placeCentered(480, 188, 760, 52), fontSize: 36, font: 'editorial', bold: true, align: 'center', colorRole: 'text', letterSpacing: 0, lineHeight: 1.15 },
      { id: uid(), type: 'svg', svgId: 'badge-nodes', ...placeCentered(480, 252, 560, 48), colorRole: 'primary', opacity: 0.8 },
      { id: uid(), type: 'card', title: '01 · 擴建市郊交通', body: '大規模發展市郊大眾運輸路線，\n徹底縮短城鄉移動落差。', x: 68, y: 300, w: 256, h: 152, cardStyle: 'left-rule', font: 'sans', fontSize: 14, colorRole: 'primary' },
      { id: uid(), type: 'card', title: '02 · 加碼汰換補助', body: '強化舊車轉型補助，\n減輕弱勢家庭經濟負擔。', x: 352, y: 300, w: 256, h: 152, cardStyle: 'left-rule', font: 'sans', fontSize: 14, colorRole: 'accent' },
      { id: uid(), type: 'card', title: '03 · 彈性轉乘方案', body: '增設轉乘停車場\n（stationnement relais）。', x: 636, y: 300, w: 256, h: 152, cardStyle: 'left-rule', font: 'sans', fontSize: 14, colorRole: 'primary' }
    ]
  };

  const s6 = {
    id: uid(),
    label: '06',
    elements: [
      { id: uid(), type: 'svg', svgId: 'blob-fan-wedge', x: 0, y: 360, w: 180, h: 180, colorRole: 'primary', opacity: 0.14 },
      { id: uid(), type: 'svg', svgId: 'badge-barcode', x: 68, y: 420, w: 160, h: 48, colorRole: 'primary', opacity: 0.5 },
      { id: uid(), type: 'text', role: 'kicker', text: '06 — INDEX\nDELF B2', x: 68, y: 66, w: 200, h: 52, fontSize: 13, font: 'mono', bold: true, align: 'left', colorRole: 'accent', letterSpacing: 2, lineHeight: 1.4 },
      { id: uid(), type: 'text', role: 'title', text: '高分論證\n詞彙與\n替換技巧', x: 68, y: 140, w: 220, h: 180, fontSize: 38, font: 'serif', bold: true, align: 'left', colorRole: 'text', letterSpacing: 1, lineHeight: 1.25 },
      { id: uid(), type: 'svg', svgId: 'stroke-double', x: 68, y: 344, w: 180, h: 20, colorRole: 'accent', opacity: 0.85 },
      { id: uid(), type: 'card', title: '核心辯論詞彙（Vocabulaire）', body: '• Un décès prématuré（過早死亡）\n• L’écologie punitive（懲罰性環保）\n• La fracture territoriale（城鄉地理裂痕）', x: 320, y: 66, w: 572, h: 132, cardStyle: 'paper-border', font: 'sans', fontSize: 14, colorRole: 'primary' },
      { id: uid(), type: 'card', title: '邏輯轉折結構（Connecteurs）', body: '• Si..., son application suscite...（固然……然而……）\n• D’une part..., d’autre part...（一方面……另一方面……）\n• Repose moins sur... que sur...（與其……不如……）', x: 320, y: 214, w: 572, h: 132, cardStyle: 'soft-fill', font: 'sans', fontSize: 14, colorRole: 'accent' },
      { id: uid(), type: 'card', title: '避免重複替換（Éviter les répétitions）', body: '• 大眾運輸：les transports collectifs ↔ les transports en commun\n• 低排放區：les ZFE ↔ ce dispositif ↔ cette contrainte ↔ une telle réforme', x: 320, y: 362, w: 572, h: 112, cardStyle: 'left-rule', font: 'sans', fontSize: 14, colorRole: 'primary' }
    ]
  };

  return [s1, s2, s3, s4, s5, s6];
}

function loadInitialState() {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed?.slides) &&
        parsed.slides.length > 0 &&
        parsed.slides.every((s) => s && Array.isArray(s.elements))
      ) {
        return {
          slides: parsed.slides,
          themeId: THEMES.some((t) => t.id === parsed.themeId) ? parsed.themeId : 'cobalt',
          currentIdx: clamp(Number(parsed.currentIdx) || 0, 0, parsed.slides.length - 1)
        };
      }
    }
  } catch {
    // 略過儲存讀取異常，退回預設簡報
  }
  return { slides: createInitialSlides(), themeId: 'cobalt', currentIdx: 0 };
}

class SafeErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || String(error) };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-100 p-6">
          <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-red-700 mb-2">畫面暫時遇到問題</h2>
            <p className="text-sm text-stone-600 mb-4 break-words">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-lg bg-stone-900 text-white text-sm"
            >
              重新載入
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function getFontCss(fontId) {
  return FONT_OPTIONS.find((f) => f.id === fontId)?.css || FONT_OPTIONS[1].css;
}

function resolveColor(el, theme) {
  if (el.isColorOverridden && el.customColor) return el.customColor;
  if (el.colorRole === 'accent') return theme.accent;
  if (el.colorRole === 'primary') return theme.primary;
  if (el.colorRole === 'muted') return theme.muted;
  return theme.text;
}

function getElementLabel(el) {
  if (el.type === 'text') return (el.text || '文字').replace(/\s+/g, ' ').slice(0, 8);
  if (el.type === 'card') return (el.title || '卡片').slice(0, 8);
  return (SVG_MAP.get(el.svgId)?.name || '元素').slice(0, 8);
}

function getCardStyle(cardStyle, theme, accentColor) {
  switch (cardStyle) {
    case 'left-rule':
      return { backgroundColor: 'transparent', borderLeft: `3.5px solid ${accentColor}`, paddingLeft: '20px', borderRadius: '0px' };
    case 'soft-fill':
      return { backgroundColor: theme.surface, border: `1px solid ${theme.border}`, borderRadius: '14px', padding: '18px' };
    case 'hard-shadow':
      return { backgroundColor: theme.surface, border: `1.5px solid ${theme.text}`, boxShadow: `6px 6px 0 ${accentColor}`, borderRadius: '6px', padding: '18px' };
    case 'dashed':
      return { backgroundColor: theme.surface, border: `1.8px dashed ${accentColor}`, borderRadius: '12px', padding: '18px' };
    case 'double-line':
      return { backgroundColor: theme.surface, border: `4px double ${accentColor}`, borderRadius: '4px', padding: '18px' };
    case 'paper-border':
    default:
      return { backgroundColor: theme.surface, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '18px' };
  }
}

function MarqueeIcon({ className }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" className={className}>
      <rect x="2" y="2" width="12" height="12" rx="1.5" />
    </svg>
  );
}

function StudioInner() {
  const [initData] = useState(() => loadInitialState());
  const [slides, setSlides] = useState(initData.slides);
  const [currentIdx, setCurrentIdx] = useState(initData.currentIdx);
  const [themeId, setThemeId] = useState(initData.themeId);
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingTextId, setEditingTextId] = useState(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [alignScope, setAlignScope] = useState('selection');
  const [rightTab, setRightTab] = useState('elements');
  const [svgCat, setSvgCat] = useState('全部');
  const [svgQuery, setSvgQuery] = useState('');
  const [svgLimit, setSvgLimit] = useState(60);
  const [canvasScale, setCanvasScale] = useState(0.7);
  const [toolMode, setToolMode] = useState('select');
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [snapGuides, setSnapGuides] = useState({ x: null, y: null });
  const [marqueeBox, setMarqueeBox] = useState(null);
  const [pinchOverlay, setPinchOverlay] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [assetsModalOpen, setAssetsModalOpen] = useState(false);
  const [cloudDocs, setCloudDocs] = useState([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const rightScrollRef = useRef(null);
  const addOffsetRef = useRef(0);
  const [toast, setToast] = useState('');
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const setSelectedId = (id) => {
    const next = id ? [id] : [];
    stateRef.current.selectedIds = next;
    setSelectedIds(next);
  };

  const interactRef = useRef(null);
  const canvasViewportRef = useRef(null);
  const canvasElRef = useRef(null);
  const importInputRef = useRef(null);
  const activePointersRef = useRef(new Map());
  const prevSelectedIdsRef = useRef([]);
  const pinchScaleRef = useRef(1);
  const continuousTimerRef = useRef(null);
  const pendingBaseSlidesRef = useRef(null);
  const toastTimerRef = useRef(null);

  const stateRef = useRef({
    canvasScale: 0.7,
    pan: { x: 0, y: 0 },
    slides: initData.slides,
    currentIdx: initData.currentIdx,
    selectedIds: [],
    toolMode: 'select',
    multiSelectMode: false
  });
  stateRef.current = { canvasScale, pan, slides, currentIdx, selectedIds, toolMode, multiSelectMode };

  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const currentSlide = slides[currentIdx] || slides[0];
  const selectedElements = useMemo(
    () => (currentSlide?.elements || []).filter((el) => selectedIds.includes(el.id)),
    [currentSlide, selectedIds]
  );
  const unlockedSelected = useMemo(() => selectedElements.filter((el) => !el.locked), [selectedElements]);
  const selectedIndex = selectedId ? (currentSlide?.elements.findIndex((el) => el.id === selectedId) ?? -1) : -1;
  const selectedEl = selectedIndex >= 0 ? currentSlide.elements[selectedIndex] : null;
  const totalLayers = currentSlide?.elements.length || 0;
  const sharedGroupId =
    selectedElements.length > 0 &&
    selectedElements[0].groupId &&
    selectedElements.every((el) => el.groupId === selectedElements[0].groupId)
      ? selectedElements[0].groupId
      : null;
  const allLockedSelected = selectedElements.length > 0 && selectedElements.every((el) => el.locked);

  const groupBounds = useMemo(() => {
    if (selectedElements.length < 2) return null;
    const minX = Math.min(...selectedElements.map((e) => e.x));
    const minY = Math.min(...selectedElements.map((e) => e.y));
    const maxX = Math.max(...selectedElements.map((e) => e.x + e.w));
    const maxY = Math.max(...selectedElements.map((e) => e.y + e.h));
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }, [selectedElements]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 1800);
  };

  const toCanvasCoords = (clientX, clientY) => {
    const cEl = canvasElRef.current;
    if (!cEl) return { x: CANVAS_W / 2, y: CANVAS_H / 2 };
    const rect = cEl.getBoundingClientRect();
    const scaleX = rect.width > 0 ? rect.width / CANVAS_W : 1;
    const scaleY = rect.height > 0 ? rect.height / CANVAS_H : 1;
    return {
      x: (clientX - rect.left) / scaleX,
      y: (clientY - rect.top) / scaleY
    };
  };

  const fitCanvasToViewport = () => {
    const el = canvasViewportRef.current;
    if (!el) return;
    const availW = el.clientWidth - 24;
    const availH = el.clientHeight - 24;
    if (availW <= 0 || availH <= 0) return;
    const scale = Math.min(availW / CANVAS_W, availH / CANVAS_H, 1.0);
    setCanvasScale(Math.max(0.28, +scale.toFixed(2)));
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    setSvgLimit(60);
  }, [svgCat, svgQuery]);

  const filteredSvgs = useMemo(() => {
    const q = svgQuery.trim().toLowerCase();
    const list = GEOMETRIC_SVGS.filter((item) => {
      const matchCat = svgCat === '全部' || item.cat === svgCat;
      const matchQ = !q || item.name.toLowerCase().includes(q) || item.cat.includes(q);
      return matchCat && matchQ;
    });
    if (svgCat === '全部' && !q) {
      return [...list.filter((x) => x.isNew), ...list.filter((x) => !x.isNew)];
    }
    return list;
  }, [svgCat, svgQuery]);

  const visibleSvgs = useMemo(() => filteredSvgs.slice(0, svgLimit), [filteredSvgs, svgLimit]);

  // 自動載入 Google Fonts、列印樣式與視窗自動縮放（Auto-Fit）
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const styleId = 'studio-helper-styles';
      if (!document.getElementById(styleId)) {
        const st = document.createElement('style');
        st.id = styleId;
        st.textContent = `
          .no-scrollbar::-webkit-scrollbar { display: none; }
          .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
          @media print {
            @page { size: landscape; margin: 0; }
            body * { visibility: hidden !important; }
            #studio-print-canvas, #studio-print-canvas * { visibility: visible !important; }
            #studio-print-canvas {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              transform: none !important;
              width: 100vw !important;
              height: 56.25vw !important;
              max-height: 100vh !important;
              box-shadow: none !important;
              border-radius: 0 !important;
            }
          }
        `;
        document.head.appendChild(st);
      }
    }
    fitCanvasToViewport();
    window.addEventListener('resize', fitCanvasToViewport);
    return () => {
      window.removeEventListener('resize', fitCanvasToViewport);
      clearTimeout(continuousTimerRef.current);
      clearTimeout(toastTimerRef.current);
    };
  }, []);

  // 自動存檔至瀏覽器 localStorage（防抖 450ms）
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ slides, themeId, currentIdx }));
      } catch {
        // 儲存空間不足或私密瀏覽略過
      }
    }, 450);
    return () => clearTimeout(t);
  }, [slides, themeId, currentIdx]);

  const flushContinuousHistory = () => {
    clearTimeout(continuousTimerRef.current);
    if (pendingBaseSlidesRef.current) {
      const snap = pendingBaseSlidesRef.current;
      pendingBaseSlidesRef.current = null;
      setHistory((h) => [...h.slice(-29), snap]);
      setFuture([]);
    }
  };

  const commit = (nextSlides) => {
    flushContinuousHistory();
    setHistory((h) => [...h.slice(-29), stateRef.current.slides]);
    setFuture([]);
    setSlides(nextSlides);
  };

  const undo = () => {
    flushContinuousHistory();
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [slides, ...f]);
    setSlides(prev);
    showToast('已復原');
  };

  const redo = () => {
    flushContinuousHistory();
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, slides]);
    setSlides(next);
    showToast('已重做');
  };

  const updateSelected = (patch, recordHistory = true) => {
    if (!selectedId) return;
    const nextSlides = stateRef.current.slides.map((sl, i) =>
      i !== stateRef.current.currentIdx
        ? sl
        : { ...sl, elements: sl.elements.map((el) => (el.id === selectedId ? { ...el, ...patch } : el)) }
    );
    if (recordHistory) commit(nextSlides);
    else setSlides(nextSlides);
  };

  const updateSelectedContinuous = (patch) => {
    if (!selectedId) return;
    if (!pendingBaseSlidesRef.current) {
      pendingBaseSlidesRef.current = stateRef.current.slides;
    }
    clearTimeout(continuousTimerRef.current);
    continuousTimerRef.current = setTimeout(() => {
      flushContinuousHistory();
    }, 450);
    updateSelected(patch, false);
  };

  const updateBatch = (patch, recordHistory = true) => {
    const ids = stateRef.current.selectedIds;
    if (!ids.length) return;
    const nextSlides = stateRef.current.slides.map((sl, i) =>
      i !== stateRef.current.currentIdx
        ? sl
        : {
            ...sl,
            elements: sl.elements.map((el) => (ids.includes(el.id) ? { ...el, ...patch } : el))
          }
    );
    if (recordHistory) commit(nextSlides);
    else {
      if (!pendingBaseSlidesRef.current) pendingBaseSlidesRef.current = stateRef.current.slides;
      clearTimeout(continuousTimerRef.current);
      continuousTimerRef.current = setTimeout(() => flushContinuousHistory(), 450);
      setSlides(nextSlides);
    }
  };

  const moveLayer = (action) => {
    if (selectedIndex < 0) return;
    const nextSlides = slides.map((sl, i) => {
      if (i !== currentIdx) return sl;
      const list = [...sl.elements];
      const [item] = list.splice(selectedIndex, 1);
      if (action === 'front') list.push(item);
      else if (action === 'back') list.unshift(item);
      else if (action === 'up') list.splice(Math.min(list.length, selectedIndex + 1), 0, item);
      else if (action === 'down') list.splice(Math.max(0, selectedIndex - 1), 0, item);
      return { ...sl, elements: list };
    });
    commit(nextSlides);
  };

  const alignSelected = (type, scope = 'canvas') => {
    const movable = unlockedSelected;
    if (!movable.length) return;
    const minX = Math.min(...movable.map((e) => e.x));
    const minY = Math.min(...movable.map((e) => e.y));
    const maxX = Math.max(...movable.map((e) => e.x + e.w));
    const maxY = Math.max(...movable.map((e) => e.y + e.h));
    const bw = maxX - minX;
    const bh = maxY - minY;

    if (scope === 'selection' && movable.length >= 2) {
      const targetCenterX = minX + bw / 2;
      const targetCenterY = minY + bh / 2;
      const nextSlides = slides.map((sl, i) =>
        i !== currentIdx
          ? sl
          : {
              ...sl,
              elements: sl.elements.map((el) => {
                if (el.locked || !selectedIds.includes(el.id)) return el;
                if (type === 'left') return { ...el, x: minX };
                if (type === 'center-h') return { ...el, x: Math.round(targetCenterX - el.w / 2) };
                if (type === 'right') return { ...el, x: maxX - el.w };
                if (type === 'top') return { ...el, y: minY };
                if (type === 'center-v') return { ...el, y: Math.round(targetCenterY - el.h / 2) };
                if (type === 'bottom') return { ...el, y: maxY - el.h };
                return el;
              })
            }
      );
      commit(nextSlides);
      return;
    }

    let dx = 0;
    let dy = 0;
    if (type === 'left') dx = -minX;
    else if (type === 'center-h') dx = Math.round((CANVAS_W - bw) / 2) - minX;
    else if (type === 'right') dx = CANVAS_W - maxX;
    else if (type === 'top') dy = -minY;
    else if (type === 'center-v') dy = Math.round((CANVAS_H - bh) / 2) - minY;
    else if (type === 'bottom') dy = CANVAS_H - maxY;

    const nextSlides = slides.map((sl, i) =>
      i !== currentIdx
        ? sl
        : {
            ...sl,
            elements: sl.elements.map((el) =>
              !el.locked && selectedIds.includes(el.id) ? { ...el, x: el.x + dx, y: el.y + dy } : el
            )
          }
    );
    commit(nextSlides);
  };

  const distributeSelected = (axis) => {
    const movable = [...unlockedSelected];
    if (movable.length < 3) return;
    if (axis === 'h') {
      movable.sort((a, b) => (a.x + a.w / 2) - (b.x + b.w / 2));
      const first = movable[0].x + movable[0].w / 2;
      const last = movable[movable.length - 1].x + movable[movable.length - 1].w / 2;
      const step = (last - first) / (movable.length - 1);
      const posMap = {};
      movable.forEach((el, idx) => {
        posMap[el.id] = Math.round(first + step * idx - el.w / 2);
      });
      commit(slides.map((sl, i) => i !== currentIdx ? sl : {
        ...sl,
        elements: sl.elements.map((el) => (posMap[el.id] !== undefined ? { ...el, x: posMap[el.id] } : el))
      }));
    } else {
      movable.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
      const first = movable[0].y + movable[0].h / 2;
      const last = movable[movable.length - 1].y + movable[movable.length - 1].h / 2;
      const step = (last - first) / (movable.length - 1);
      const posMap = {};
      movable.forEach((el, idx) => {
        posMap[el.id] = Math.round(first + step * idx - el.h / 2);
      });
      commit(slides.map((sl, i) => i !== currentIdx ? sl : {
        ...sl,
        elements: sl.elements.map((el) => (posMap[el.id] !== undefined ? { ...el, y: posMap[el.id] } : el))
      }));
    }
    showToast(axis === 'h' ? '已水平等距分佈' : '已垂直等距分佈');
  };

  const selectAllUnlocked = () => {
    const ids = (currentSlide?.elements || []).filter((el) => !el.locked).map((el) => el.id);
    stateRef.current.selectedIds = ids;
    setSelectedIds(ids);
    if (ids.length) {
      setToolMode('select');
      setRightTab('style');
      showToast(`已選取 ${ids.length} 個元素`);
    }
  };

  const groupSelected = () => {
    const ids = unlockedSelected.map((e) => e.id);
    if (ids.length < 2) return;
    const gid = uid();
    const nextSlides = slides.map((sl, i) =>
      i !== currentIdx
        ? sl
        : {
            ...sl,
            elements: sl.elements.map((el) => (ids.includes(el.id) ? { ...el, groupId: gid } : el))
          }
    );
    commit(nextSlides);
    stateRef.current.selectedIds = ids;
    setSelectedIds(ids);
    setMultiSelectMode(false);
    showToast(`已建立群組（${ids.length} 個）`);
  };

  const ungroupSelected = () => {
    if (!sharedGroupId) return;
    const nextSlides = slides.map((sl, i) =>
      i !== currentIdx
        ? sl
        : {
            ...sl,
            elements: sl.elements.map((el) =>
              el.groupId === sharedGroupId ? { ...el, groupId: undefined } : el
            )
          }
    );
    commit(nextSlides);
    showToast('已解除群組');
  };

  const addElement = (el) => {
    const step = addOffsetRef.current % 5;
    addOffsetRef.current += 1;
    const offset = step * 24;
    const x = Math.min(CANVAS_W - (el.w || 120) - 24, Math.max(24, (el.x ?? 120) + offset));
    const y = Math.min(CANVAS_H - (el.h || 60) - 24, Math.max(24, (el.y ?? 120) + offset));
    const newEl = { id: uid(), ...el, x, y };
    const nextSlides = slides.map((sl, i) =>
      i !== currentIdx ? sl : { ...sl, elements: [...sl.elements, newEl] }
    );
    commit(nextSlides);
    setSelectedId(newEl.id);
    setToolMode('select');
    setMultiSelectMode(false);
    if (newEl.type !== 'svg') {
      setRightTab('style');
      requestAnimationFrame(() => {
        if (rightScrollRef.current) rightScrollRef.current.scrollTop = 0;
      });
    }
  };

  const deleteSelected = () => {
    const deletableIds = unlockedSelected.map((e) => e.id);
    if (!deletableIds.length) {
      if (selectedElements.length) showToast('鎖定元素無法刪除，請先解鎖');
      return;
    }
    const nextSlides = slides.map((sl, i) =>
      i !== currentIdx ? sl : { ...sl, elements: sl.elements.filter((el) => !deletableIds.includes(el.id)) }
    );
    commit(nextSlides);
    stateRef.current.selectedIds = [];
    setSelectedIds([]);
  };

  const duplicateSelected = () => {
    if (!selectedElements.length) return;
    const groupMap = {};
    const copies = selectedElements.map((el) => {
      let nextGroupId;
      if (el.groupId) {
        if (!groupMap[el.groupId]) groupMap[el.groupId] = uid();
        nextGroupId = groupMap[el.groupId];
      }
      return { ...el, id: uid(), locked: false, groupId: nextGroupId, x: el.x + 24, y: el.y + 24 };
    });
    const nextSlides = slides.map((sl, i) =>
      i !== currentIdx ? sl : { ...sl, elements: [...sl.elements, ...copies] }
    );
    commit(nextSlides);
    const copyIds = copies.map((c) => c.id);
    stateRef.current.selectedIds = copyIds;
    setSelectedIds(copyIds);
  };

  const addSlide = () => {
    const num = String(slides.length + 1).padStart(2, '0');
    const newSlide = {
      id: uid(),
      label: num,
      elements: [
        { id: uid(), type: 'text', role: 'kicker', text: `${num} — NEW SLIDE`, x: 72, y: 62, w: 320, h: 26, fontSize: 13, font: 'mono', bold: true, align: 'left', colorRole: 'muted', letterSpacing: 2, lineHeight: 1.3 },
        { id: uid(), type: 'text', role: 'title', text: '點選右側編輯標題', x: 72, y: 112, w: 600, h: 72, fontSize: 40, font: 'serif', bold: true, align: 'left', colorRole: 'text', letterSpacing: 0.5, lineHeight: 1.25 },
        { id: uid(), type: 'svg', svgId: 'loop-wave', x: 72, y: 196, w: 220, h: 64, colorRole: 'accent', opacity: 0.85 },
        { id: uid(), type: 'card', title: '核心觀點', body: '• 在這裡填入你的重點內容\n• 支援拖曳、8 向縮放與自由調色', x: 72, y: 280, w: 460, h: 170, cardStyle: 'left-rule', font: 'sans', fontSize: 16, colorRole: 'primary' }
      ]
    };
    commit([...slides, newSlide]);
    setCurrentIdx(slides.length);
    setSelectedId(null);
  };

  const duplicateSlide = (idx) => {
    const src = slides[idx];
    if (!src) return;
    const groupMap = {};
    const copy = {
      ...src,
      id: uid(),
      elements: src.elements.map((el) => {
        let nextGroupId;
        if (el.groupId) {
          if (!groupMap[el.groupId]) groupMap[el.groupId] = uid();
          nextGroupId = groupMap[el.groupId];
        }
        return { ...el, id: uid(), groupId: nextGroupId };
      })
    };
    const next = [...slides];
    next.splice(idx + 1, 0, copy);
    commit(next);
    setCurrentIdx(idx + 1);
    setSelectedId(null);
    showToast('已複製投影片');
  };

  const deleteSlide = (idx) => {
    if (slides.length <= 1) {
      showToast('至少需保留 1 頁');
      return;
    }
    if (typeof window !== 'undefined' && !window.confirm(`確定要刪除第 ${String(idx + 1).padStart(2, '0')} 頁嗎？`)) return;
    const next = slides.filter((_, i) => i !== idx);
    commit(next);
    setCurrentIdx(Math.min(idx, next.length - 1));
    setSelectedId(null);
    showToast('已刪除投影片');
  };

  const moveSlide = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    commit(next);
    setCurrentIdx(target);
  };

  const exportJson = () => {
    const payload = JSON.stringify({ version: 1, themeId, slides }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `presentation-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
    showToast('已匯出 JSON 備份');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed?.slides) || !parsed.slides.length) {
          showToast('檔案格式不符');
          return;
        }
        commit(parsed.slides);
        if (THEMES.some((t) => t.id === parsed.themeId)) setThemeId(parsed.themeId);
        setCurrentIdx(0);
        setSelectedId(null);
        showToast('已匯入簡報備份');
      } catch {
        showToast('讀取 JSON 失敗');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setMenuOpen(false);
  };

  const saveToCloud = async () => {
    setMenuOpen(false);
    try {
      const savedId = (typeof localStorage !== 'undefined' && localStorage.getItem('cloud-backup-id')) || `deck-${uid()}`;
      await setDoc(doc(db, 'presentations', savedId), {
        version: 1,
        themeId,
        currentIdx,
        slides,
        updatedAt: new Date().toISOString()
      });
      if (typeof localStorage !== 'undefined') localStorage.setItem('cloud-backup-id', savedId);
      showToast(`已備份到雲端（代碼：${savedId}）`);
    } catch (err) {
      showToast(`雲端備份失敗：${err.message || err}`);
    }
  };

  const loadCloudDocById = async (backupId) => {
    if (!backupId || !backupId.trim()) return;
    const cleanId = backupId.trim();
    try {
      const snap = await getDoc(doc(db, 'presentations', cleanId));
      if (!snap.exists()) {
        showToast(`找不到雲端簡報：${cleanId}`);
        return;
      }
      const data = snap.data();
      if (!Array.isArray(data.slides) || !data.slides.length) {
        showToast('雲端資料格式無效');
        return;
      }
      commit(data.slides);
      if (data.themeId) setThemeId(data.themeId);
      setCurrentIdx(Math.min(data.currentIdx || 0, data.slides.length - 1));
      setSelectedId(null);
      if (typeof localStorage !== 'undefined') localStorage.setItem('cloud-backup-id', cleanId);
      setCloudModalOpen(false);
      showToast(`已從雲端載入（${cleanId}）`);
    } catch (err) {
      showToast(`雲端載入失敗：${err.message || err}`);
    }
  };

  const loadFromCloud = async () => {
    setMenuOpen(false);
    setCloudModalOpen(true);
    setCloudLoading(true);
    try {
      const qs = await getDocs(collection(db, 'presentations'));
      const list = [];
      qs.forEach((d) => {
        const data = d.data() || {};
        list.push({
          id: d.id,
          slideCount: Array.isArray(data.slides) ? data.slides.length : 0,
          themeId: data.themeId || 'cobalt',
          updatedAt: data.updatedAt || ''
        });
      });
      list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      setCloudDocs(list);
    } catch (err) {
      showToast(`無法讀取雲端清單：${err.message || err}`);
    } finally {
      setCloudLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const docParam = params.get('doc');
    if (docParam) {
      loadCloudDocById(docParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetToDefault = () => {
    setMenuOpen(false);
    if (typeof window !== 'undefined' && !window.confirm('確定要重設為預設簡報嗎？目前未匯出的內容將會被取代（可用 Ctrl+Z 復原）。')) return;
    const fresh = createInitialSlides();
    commit(fresh);
    setThemeId('cobalt');
    setCurrentIdx(0);
    setSelectedId(null);
    setPan({ x: 0, y: 0 });
    showToast('已重設為預設簡報');
  };

  // 鍵盤快捷鍵（桌機版）
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        selectAllUnlocked();
        return;
      }
      if (mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) ungroupSelected();
        else groupSelected();
        return;
      }
      if (e.key === 'Escape') {
        setSelectedIds([]);
        setMultiSelectMode(false);
        setToolMode('select');
        setMenuOpen(false);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && stateRef.current.selectedIds.length) {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && stateRef.current.selectedIds.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const nextSlides = stateRef.current.slides.map((sl, i) =>
          i !== stateRef.current.currentIdx
            ? sl
            : {
                ...sl,
                elements: sl.elements.map((el) =>
                  !el.locked && stateRef.current.selectedIds.includes(el.id)
                    ? { ...el, x: el.x + dx, y: el.y + dy }
                    : el
                )
              }
        );
        commit(nextSlides);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const startDrag = (e, el) => {
    if (toolMode === 'pan' || toolMode === 'marquee' || activePointersRef.current.size >= 2) return;
    e.stopPropagation();
    flushContinuousHistory();

    const isToggle = e.shiftKey || multiSelectMode;
    const targetIds = el.groupId
      ? currentSlide.elements.filter((item) => item.groupId === el.groupId).map((item) => item.id)
      : [el.id];

    const curIds = stateRef.current.selectedIds;
    let nextSelectedIds = curIds;
    let deferDeselectIds = null;
    let switchToIdsOnClick = null;

    if (isToggle) {
      const allIncluded = targetIds.every((id) => curIds.includes(id));
      if (allIncluded) {
        // 延後至 pointerup 且未拖曳時才移除，避免誤刪選取又觸發拖曳
        deferDeselectIds = targetIds;
      } else {
        nextSelectedIds = Array.from(new Set([...curIds, ...targetIds]));
      }
    } else if (!curIds.includes(el.id)) {
      const curUnlockedIds = currentSlide.elements
        .filter((item) => curIds.includes(item.id) && !item.locked)
        .map((item) => item.id);
      if (curIds.length > 0 && curUnlockedIds.length > 0) {
        // 維持目前選取的 A：拖曳仍移動 A；僅在未拖曳的單點時才切換選取到 B
        nextSelectedIds = curIds;
        switchToIdsOnClick = targetIds;
      } else {
        nextSelectedIds = targetIds;
      }
    }

    stateRef.current.selectedIds = nextSelectedIds;
    setSelectedIds(nextSelectedIds);
    setRightTab('style');

    if (el.locked && !switchToIdsOnClick) {
      // 鎖定元素可選取以解鎖，但不允許拖曳
      interactRef.current = null;
      return;
    }

    const movableIds = currentSlide.elements
      .filter((item) => nextSelectedIds.includes(item.id) && !item.locked)
      .map((item) => item.id);

    const origins = {};
    currentSlide.elements.forEach((item) => {
      if (movableIds.includes(item.id)) {
        origins[item.id] = { x: item.x, y: item.y };
      }
    });

    interactRef.current = {
      mode: 'drag',
      id: switchToIdsOnClick ? movableIds[0] : el.id,
      ids: movableIds,
      deferDeselectIds,
      switchToIdsOnClick,
      origins,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      moved: false,
      snapshot: stateRef.current.slides
    };
  };

  const handleViewportPointerDownCapture = (e) => {
    // 清理可能殘留的幽靈指標（例如 iframe 外放開或手勢中斷）
    if (e.pointerType === 'mouse') {
      for (const [id, ptr] of activePointersRef.current.entries()) {
        if (ptr.pointerType === 'mouse') activePointersRef.current.delete(id);
      }
    } else if (e.pointerType === 'touch' && e.isPrimary) {
      for (const [id, ptr] of activePointersRef.current.entries()) {
        if (ptr.pointerType === 'touch') activePointersRef.current.delete(id);
      }
    }

    // 記錄第一根手指觸碰前的選取狀態，精準區分「錨點縮放元素」vs「雙指縮放畫布」
    if (activePointersRef.current.size === 0) {
      prevSelectedIdsRef.current = [...stateRef.current.selectedIds];
    }

    if (e.target && e.target.closest && e.target.closest('[data-resize-handle]')) {
      return;
    }

    const hitEl = e.target && e.target.closest ? e.target.closest('[data-el-id]') : null;
    const hitId = hitEl ? hitEl.getAttribute('data-el-id') : null;
    activePointersRef.current.set(e.pointerId, {
      id: e.pointerId,
      pointerType: e.pointerType,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      hitId
    });

    if (activePointersRef.current.size === 2) {
      const it = interactRef.current;
      const baseSlides = it && (it.mode === 'drag' || it.mode === 'resize') && it.snapshot
        ? it.snapshot
        : stateRef.current.slides;
      if (it && (it.mode === 'drag' || it.mode === 'resize') && it.snapshot) {
        setSlides(it.snapshot);
      }
      setMarqueeBox(null);
      setSnapGuides({ x: null, y: null });

      const pts = Array.from(activePointersRef.current.values()).sort((a, b) => a.startTime - b.startTime);
      const anchorPtr = pts[0];
      const sliderPtr = pts[1];

      const curSlide = baseSlides[stateRef.current.currentIdx];
      const anchorTarget = anchorPtr.hitId ? curSlide?.elements.find((el) => el.id === anchorPtr.hitId) : null;
      const wasAlreadySelected = anchorPtr.hitId ? prevSelectedIdsRef.current.includes(anchorPtr.hitId) : false;
      const heldLongEnough = (Date.now() - anchorPtr.startTime) >= 160;
      const curToolMode = stateRef.current.toolMode;

      // 只要右手按住的元素「原本已選取」或「按住超過 160ms」，就鎖定右手位置作為固定縮放錨點
      if (curToolMode === 'select' && anchorTarget && !anchorTarget.locked && (wasAlreadySelected || heldLongEnough)) {
        let targetIds;
        if (prevSelectedIdsRef.current.length > 1 && prevSelectedIdsRef.current.includes(anchorTarget.id)) {
          targetIds = curSlide.elements
            .filter((el) => prevSelectedIdsRef.current.includes(el.id) && !el.locked)
            .map((el) => el.id);
        } else if (anchorTarget.groupId) {
          targetIds = curSlide.elements
            .filter((el) => el.groupId === anchorTarget.groupId && !el.locked)
            .map((el) => el.id);
        } else {
          targetIds = [anchorTarget.id];
        }

        const targets = curSlide.elements
          .filter((el) => targetIds.includes(el.id))
          .map((el) => ({
            id: el.id,
            x: el.x,
            y: el.y,
            w: el.w,
            h: el.h,
            fontSize: el.fontSize,
            type: el.type
          }));

        if (targets.length > 0) {
          const anchorCanvas = toCanvasCoords(anchorPtr.startX, anchorPtr.startY);
          const startDist = Math.max(20, Math.hypot(sliderPtr.startX - anchorPtr.startX, sliderPtr.startY - anchorPtr.startY));
          const minK = Math.min(1, Math.max(0.2, ...targets.map((t) => Math.max(28 / t.w, 18 / t.h))));
          stateRef.current.selectedIds = targetIds;
          setSelectedIds(targetIds);
          pinchScaleRef.current = 1;
          setPinchOverlay({ x: anchorCanvas.x, y: anchorCanvas.y, scale: 1 });
          interactRef.current = {
            mode: 'pinch-el',
            anchorPointerId: anchorPtr.id,
            sliderPointerId: sliderPtr.id,
            anchorStartX: anchorPtr.startX,
            anchorStartY: anchorPtr.startY,
            anchorCanvasX: anchorCanvas.x,
            anchorCanvasY: anchorCanvas.y,
            startDist,
            targets,
            minK,
            maxK: 4,
            snapshot: baseSlides
          };
          return;
        }
      }

      // 否則切換為雙指縮放整個簡報畫布，並還原第一指造成的臨時選取
      if (!wasAlreadySelected && !heldLongEnough) {
        stateRef.current.selectedIds = [...prevSelectedIdsRef.current];
        setSelectedIds([...prevSelectedIdsRef.current]);
      }
      const dx = sliderPtr.x - anchorPtr.x;
      const dy = sliderPtr.y - anchorPtr.y;
      const startDist = Math.max(20, Math.hypot(dx, dy));
      const startMid = { x: (anchorPtr.x + sliderPtr.x) / 2, y: (anchorPtr.y + sliderPtr.y) / 2 };
      const vpRect = canvasViewportRef.current?.getBoundingClientRect();
      const vpCenter = vpRect
        ? { x: vpRect.left + vpRect.width / 2, y: vpRect.top + vpRect.height / 2 }
        : { x: startMid.x, y: startMid.y };

      interactRef.current = {
        mode: 'pinch',
        anchorPointerId: anchorPtr.id,
        sliderPointerId: sliderPtr.id,
        startDist,
        startScale: stateRef.current.canvasScale,
        startMid,
        vpCenter,
        startPan: { ...stateRef.current.pan }
      };
    }
  };

  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const curScale = stateRef.current.canvasScale;
      const curPan = stateRef.current.pan;
      const delta = -e.deltaY * 0.0025;
      const nextScale = Math.max(0.25, Math.min(2.5, +(curScale + delta).toFixed(2)));
      const ratio = nextScale / curScale;
      const vpRect = canvasViewportRef.current?.getBoundingClientRect();
      if (vpRect) {
        const vpCenterX = vpRect.left + vpRect.width / 2;
        const vpCenterY = vpRect.top + vpRect.height / 2;
        const ox = e.clientX - vpCenterX;
        const oy = e.clientY - vpCenterY;
        setPan({
          x: Math.round(curPan.x * ratio + ox * (1 - ratio)),
          y: Math.round(curPan.y * ratio + oy * (1 - ratio))
        });
      }
      setCanvasScale(nextScale);
    }
  };

  const startPan = (e) => {
    if (activePointersRef.current.size >= 2) return;
    if (toolMode === 'marquee') {
      e.stopPropagation();
      const p = toCanvasCoords(e.clientX, e.clientY);
      setMarqueeBox({ x: p.x, y: p.y, w: 0, h: 0 });
      interactRef.current = {
        mode: 'marquee',
        startCanvasX: p.x,
        startCanvasY: p.y,
        curCanvasX: p.x,
        curCanvasY: p.y
      };
      return;
    }

    const hitEl = e.target && e.target.closest ? e.target.closest('[data-el-id]') : null;
    if (toolMode !== 'pan' && hitEl) {
      return;
    }
    e.stopPropagation();
    interactRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: stateRef.current.pan.x,
      origPanY: stateRef.current.pan.y,
      moved: false
    };
  };

  const startResize = (e, el, dir) => {
    if (toolMode === 'pan' || toolMode === 'marquee' || el.locked) return;
    if (e.pointerType !== 'mouse' && activePointersRef.current.size >= 2) return;
    e.preventDefault();
    e.stopPropagation();
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    flushContinuousHistory();
    setSelectedId(el.id);
    interactRef.current = {
      mode: 'resize',
      dir,
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.w,
      origH: el.h,
      moved: false,
      snapshot: stateRef.current.slides
    };
  };

  // 全域手勢監聽（依賴為 []，改讀 stateRef，避免雙指縮放中途反覆拆裝監聽器造成卡頓與掉事件）
  useEffect(() => {
    const clearAllPointers = () => {
      activePointersRef.current.clear();
      setPinchOverlay(null);
      setMarqueeBox(null);
      setSnapGuides({ x: null, y: null });
      interactRef.current = null;
    };

    const onMove = (e) => {
      if (e.pointerType === 'mouse' && e.buttons === 0 && interactRef.current) {
        onUp(e);
        return;
      }
      const existing = activePointersRef.current.get(e.pointerId);
      if (existing) {
        activePointersRef.current.set(e.pointerId, { ...existing, x: e.clientX, y: e.clientY });
      }
      const it = interactRef.current;
      if (!it) return;

      const curScale = stateRef.current.canvasScale;
      const slideIdx = stateRef.current.currentIdx;

      if (it.mode === 'pinch') {
        const p1 = activePointersRef.current.get(it.anchorPointerId);
        const p2 = activePointersRef.current.get(it.sliderPointerId);
        if (!p1 || !p2) return;
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
        const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const nextScale = Math.max(0.25, Math.min(2.5, +(it.startScale * (dist / it.startDist)).toFixed(2)));
        const ratio = nextScale / it.startScale;
        const ox = it.startMid.x - it.vpCenter.x;
        const oy = it.startMid.y - it.vpCenter.y;
        setCanvasScale(nextScale);
        setPan({
          x: Math.round((mid.x - it.startMid.x) + it.startPan.x * ratio + ox * (1 - ratio)),
          y: Math.round((mid.y - it.startMid.y) + it.startPan.y * ratio + oy * (1 - ratio))
        });
        return;
      }

      if (it.mode === 'pinch-el') {
        const sliderPtr = activePointersRef.current.get(it.sliderPointerId);
        if (!sliderPtr) return;
        // 距離基準固定為「右手初次按下的錨點位置」，元素中心依 C1 = A + k * (C0 - A) 原地縮放
        const curDist = Math.hypot(sliderPtr.x - it.anchorStartX, sliderPtr.y - it.anchorStartY);
        const k = clamp(curDist / it.startDist, it.minK, it.maxK);
        pinchScaleRef.current = k;
        setPinchOverlay({ x: it.anchorCanvasX, y: it.anchorCanvasY, scale: k });

        const targetMap = new Map(it.targets.map((t) => [t.id, t]));
        setSlides((prev) =>
          prev.map((sl, i) => {
            if (i !== slideIdx) return sl;
            return {
              ...sl,
              elements: sl.elements.map((el) => {
                const t = targetMap.get(el.id);
                if (!t) return el;
                const cx0 = t.x + t.w / 2;
                const cy0 = t.y + t.h / 2;
                const cx1 = it.anchorCanvasX + (cx0 - it.anchorCanvasX) * k;
                const cy1 = it.anchorCanvasY + (cy0 - it.anchorCanvasY) * k;
                const nw = Math.max(20, Math.round(t.w * k));
                const nh = Math.max(14, Math.round(t.h * k));
                const patch = {
                  x: Math.round(cx1 - nw / 2),
                  y: Math.round(cy1 - nh / 2),
                  w: nw,
                  h: nh
                };
                if (t.fontSize && (t.type === 'text' || t.type === 'card')) {
                  patch.fontSize = clamp(Math.round(t.fontSize * k), 10, 140);
                }
                return { ...el, ...patch };
              })
            };
          })
        );
        return;
      }

      if (it.mode === 'marquee') {
        const p = toCanvasCoords(e.clientX, e.clientY);
        it.curCanvasX = p.x;
        it.curCanvasY = p.y;
        setMarqueeBox({
          x: Math.min(it.startCanvasX, p.x),
          y: Math.min(it.startCanvasY, p.y),
          w: Math.abs(p.x - it.startCanvasX),
          h: Math.abs(p.y - it.startCanvasY)
        });
        return;
      }

      if (it.mode === 'pan') {
        const screenDist = Math.hypot(e.clientX - it.startX, e.clientY - it.startY);
        if (screenDist >= 4) it.moved = true;
        if (!it.moved) return;
        setPan({
          x: Math.round(it.origPanX + (e.clientX - it.startX)),
          y: Math.round(it.origPanY + (e.clientY - it.startY))
        });
        return;
      }

      const screenDist = Math.hypot(e.clientX - it.startX, e.clientY - it.startY);
      if (it.mode === 'drag' && !it.moved && screenDist < 4) return;
      it.moved = true;

      const dx = (e.clientX - it.startX) / curScale;
      const dy = (e.clientY - it.startY) / curScale;

      if (it.mode === 'drag') {
        const curSlide = stateRef.current.slides[slideIdx];
        const draggedIds = it.ids || [it.id];
        if (!draggedIds.length || !curSlide) return;

        // 計算單一或群組外框進行智慧吸附對齊
        const draggedEls = curSlide.elements.filter((el) => draggedIds.includes(el.id));
        const origMinX = Math.min(...draggedEls.map((el) => it.origins?.[el.id]?.x ?? el.x));
        const origMinY = Math.min(...draggedEls.map((el) => it.origins?.[el.id]?.y ?? el.y));
        const origMaxX = Math.max(...draggedEls.map((el) => (it.origins?.[el.id]?.x ?? el.x) + el.w));
        const origMaxY = Math.max(...draggedEls.map((el) => (it.origins?.[el.id]?.y ?? el.y) + el.h));
        const bw = origMaxX - origMinX;
        const bh = origMaxY - origMinY;

        let rawDx = Math.round(dx);
        let rawDy = Math.round(dy);
        let guideX = null;
        let guideY = null;

        const nx = origMinX + rawDx;
        const ny = origMinY + rawDy;
        const threshold = 6;
        const xTargets = [0, CANVAS_W / 2, CANVAS_W];
        const yTargets = [0, CANVAS_H / 2, CANVAS_H];
        curSlide.elements.forEach((other) => {
          if (draggedIds.includes(other.id)) return;
          xTargets.push(other.x, other.x + other.w / 2, other.x + other.w);
          yTargets.push(other.y, other.y + other.h / 2, other.y + other.h);
        });

        const xAnchors = [
          { offset: 0, val: nx },
          { offset: bw / 2, val: nx + bw / 2 },
          { offset: bw, val: nx + bw }
        ];
        const yAnchors = [
          { offset: 0, val: ny },
          { offset: bh / 2, val: ny + bh / 2 },
          { offset: bh, val: ny + bh }
        ];

        let bestX = threshold + 1;
        for (const a of xAnchors) {
          for (const t of xTargets) {
            const d = Math.abs(a.val - t);
            if (d < bestX) {
              bestX = d;
              rawDx = Math.round(t - a.offset) - origMinX;
              guideX = t;
            }
          }
        }

        let bestY = threshold + 1;
        for (const a of yAnchors) {
          for (const t of yTargets) {
            const d = Math.abs(a.val - t);
            if (d < bestY) {
              bestY = d;
              rawDy = Math.round(t - a.offset) - origMinY;
              guideY = t;
            }
          }
        }

        setSnapGuides({ x: guideX, y: guideY });
        setSlides((prev) =>
          prev.map((sl, i) => {
            if (i !== slideIdx) return sl;
            return {
              ...sl,
              elements: sl.elements.map((el) => {
                if (!draggedIds.includes(el.id)) return el;
                const orig = it.origins?.[el.id] || { x: it.origX, y: it.origY };
                return { ...el, x: orig.x + rawDx, y: orig.y + rawDy };
              })
            };
          })
        );
        return;
      }

      setSlides((prev) =>
        prev.map((sl, i) => {
          if (i !== slideIdx) return sl;
          return {
            ...sl,
            elements: sl.elements.map((el) => {
              if (el.id !== it.id) return el;
              let { origX: x, origY: y, origW: w, origH: h } = it;
              if (it.dir.includes('e')) w = Math.max(36, Math.round(w + dx));
              if (it.dir.includes('s')) h = Math.max(24, Math.round(h + dy));
              if (it.dir.includes('w')) {
                const nw = Math.max(36, Math.round(w - dx));
                x = Math.round(x + (w - nw));
                w = nw;
              }
              if (it.dir.includes('n')) {
                const nh = Math.max(24, Math.round(h - dy));
                y = Math.round(y + (h - nh));
                h = nh;
              }
              return { ...el, x, y, w, h };
            })
          };
        })
      );
    };

    const onUp = (e) => {
      activePointersRef.current.delete(e.pointerId);
      const it = interactRef.current;
      if (!it) return;

      if (it.mode === 'pinch') {
        if (!activePointersRef.current.has(it.anchorPointerId) || !activePointersRef.current.has(it.sliderPointerId)) {
          interactRef.current = null;
        }
        return;
      }

      if (it.mode === 'pinch-el') {
        if (!activePointersRef.current.has(it.anchorPointerId) || !activePointersRef.current.has(it.sliderPointerId)) {
          if (it.snapshot && Math.abs((pinchScaleRef.current || 1) - 1) > 0.01) {
            setHistory((h) => [...h.slice(-29), it.snapshot]);
            setFuture([]);
          }
          pinchScaleRef.current = 1;
          setPinchOverlay(null);
          interactRef.current = null;
        }
        return;
      }

      if (it.mode === 'marquee') {
        const minX = Math.min(it.startCanvasX, it.curCanvasX);
        const maxX = Math.max(it.startCanvasX, it.curCanvasX);
        const minY = Math.min(it.startCanvasY, it.curCanvasY);
        const maxY = Math.max(it.startCanvasY, it.curCanvasY);
        setMarqueeBox(null);
        interactRef.current = null;

        if (maxX - minX >= 6 || maxY - minY >= 6) {
          const curSlide = stateRef.current.slides[stateRef.current.currentIdx];
          if (curSlide) {
            const hitIds = new Set();
            curSlide.elements.forEach((el) => {
              if (el.locked) return;
              const intersects = el.x <= maxX && el.x + el.w >= minX && el.y <= maxY && el.y + el.h >= minY;
              if (intersects) {
                hitIds.add(el.id);
                if (el.groupId) {
                  curSlide.elements.forEach((m) => {
                    if (m.groupId === el.groupId && !m.locked) hitIds.add(m.id);
                  });
                }
              }
            });
            const merged = stateRef.current.multiSelectMode
              ? Array.from(new Set([...stateRef.current.selectedIds, ...hitIds]))
              : Array.from(hitIds);
            stateRef.current.selectedIds = merged;
            setSelectedIds(merged);
            if (merged.length > 0) {
              setRightTab('style');
              setToolMode('select');
              showToast(`框選了 ${merged.length} 個元素`);
            }
          }
        } else if (!stateRef.current.multiSelectMode) {
          stateRef.current.selectedIds = [];
          setSelectedIds([]);
        }
        return;
      }

      if (it.mode === 'pan') {
        // 僅在「非多選模式的空白處輕點」時取消選取；拖曳平移或正在多選時都保留目前選取
        if (!it.moved && !stateRef.current.multiSelectMode && stateRef.current.toolMode === 'select') {
          stateRef.current.selectedIds = [];
          setSelectedIds([]);
        }
        interactRef.current = null;
        return;
      }

      if (it.mode === 'drag' && !it.moved && it.switchToIdsOnClick?.length) {
        stateRef.current.selectedIds = it.switchToIdsOnClick;
        setSelectedIds(it.switchToIdsOnClick);
      } else if (it.mode === 'drag' && !it.moved && it.deferDeselectIds?.length) {
        const nextIds = stateRef.current.selectedIds.filter((id) => !it.deferDeselectIds.includes(id));
        stateRef.current.selectedIds = nextIds;
        setSelectedIds(nextIds);
      } else if (it.moved && it.snapshot) {
        setHistory((h) => [...h.slice(-29), it.snapshot]);
        setFuture([]);
      }

      setSnapGuides({ x: null, y: null });
      interactRef.current = null;
    };

    const onVisibility = () => {
      if (document.hidden) clearAllPointers();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', clearAllPointers);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', clearAllPointers);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handles = [
    { dir: 'nw', cls: '-top-2 -left-2 cursor-nwse-resize' },
    { dir: 'n', cls: '-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize' },
    { dir: 'ne', cls: '-top-2 -right-2 cursor-nesw-resize' },
    { dir: 'e', cls: 'top-1/2 -right-2 -translate-y-1/2 cursor-ew-resize' },
    { dir: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
    { dir: 's', cls: '-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize' },
    { dir: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
    { dir: 'w', cls: 'top-1/2 -left-2 -translate-y-1/2 cursor-ew-resize' }
  ];

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-stone-100 text-stone-800 overflow-hidden select-none">
      {/* Top Bar */}
      <header className="shrink-0 h-12 px-3 bg-white border-b border-stone-200 flex items-center justify-between gap-2 relative z-30">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#1E4D40] text-white flex items-center justify-center font-serif text-sm font-bold shrink-0">
            誌
          </div>
          <span className="hidden sm:inline text-sm font-semibold truncate">個人出版簡報誌</span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar ml-1">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => setThemeId(t.id)}
                title={t.name}
                style={{ backgroundColor: t.bg }}
                className={`shrink-0 flex items-center gap-0.5 px-1.5 py-1 rounded-full border transition ${themeId === t.id ? 'border-[#1E4D40] ring-2 ring-[#1E4D40]/40 scale-105' : 'border-stone-300/80 opacity-85 hover:opacity-100'}`}
              >
                <span className="w-3 h-3 rounded-full ring-1 ring-black/15" style={{ backgroundColor: t.primary }} />
                <span className="w-3 h-3 rounded-full ring-1 ring-black/15" style={{ backgroundColor: t.accent }} />
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setPresenting(true)}
            className="px-2 py-1.5 rounded-lg border border-[#1E4D40] bg-[#1E4D40] text-white hover:bg-[#163A30] text-[11px] font-medium flex items-center gap-1 mr-1"
            title="全螢幕簡報播放"
          >
            <Play className="w-3 h-3 fill-current" />
            <span className="hidden sm:inline">播放</span>
          </button>
          <button onClick={undo} disabled={!history.length} className="p-1.5 rounded-lg border border-stone-200 bg-white disabled:opacity-35" title="復原 (Ctrl+Z)">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={redo} disabled={!future.length} className="p-1.5 rounded-lg border border-stone-200 bg-white disabled:opacity-35" title="重做 (Ctrl+Shift+Z)">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50"
              title="檔案與匯出"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-44 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-50 text-xs">
                  <button onClick={saveToCloud} className="w-full px-3 py-2 text-left hover:bg-emerald-50 text-[#1E4D40] flex items-center gap-2 font-medium">
                    <Cloud className="w-3.5 h-3.5" /> 雲端備份（Firebase）
                  </button>
                  <button onClick={loadFromCloud} className="w-full px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2">
                    <Cloud className="w-3.5 h-3.5 text-stone-500" /> 從雲端載入
                  </button>
                  <div className="my-1 border-t border-stone-100" />
                  <button onClick={exportJson} className="w-full px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2">
                    <Download className="w-3.5 h-3.5 text-stone-500" /> 匯出 JSON 備份
                  </button>
                  <button onClick={() => importInputRef.current?.click()} className="w-full px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5 text-stone-500" /> 匯入 JSON 備份
                  </button>
                  <button onClick={() => { setMenuOpen(false); window.print(); }} className="w-full px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2">
                    <Printer className="w-3.5 h-3.5 text-stone-500" /> 列印 / 另存 PDF
                  </button>
                  <div className="my-1 border-t border-stone-100" />
                  <button onClick={resetToDefault} className="w-full px-3 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5" /> 重設預設簡報
                  </button>
                </div>
              </>
            )}
          </div>
          <input ref={importInputRef} type="file" accept=".json,application/json" onChange={handleImportJson} className="sr-only" />
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Desktop Slide Sidebar */}
        <aside className="hidden lg:flex w-44 shrink-0 flex-col bg-white border-r border-stone-200 p-2.5 gap-2 overflow-y-auto">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-stone-500">頁次 ({slides.length})</span>
            <button onClick={addSlide} className="p-1 rounded hover:bg-stone-100 text-stone-700" title="新增頁面">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {slides.map((sl, i) => (
            <div
              key={sl.id}
              onClick={() => { setCurrentIdx(i); setSelectedId(null); setEditingTextId(null); }}
              onPointerUp={(e) => {
                if (e.target.closest('button')) return;
                setCurrentIdx(i);
                setSelectedId(null);
                setEditingTextId(null);
              }}
              className={`cursor-pointer text-left p-2 rounded-xl border transition ${i === currentIdx ? 'border-[#1E4D40] bg-emerald-50/40' : 'border-stone-200 bg-stone-50 hover:bg-white'}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono text-stone-400">{String(i + 1).padStart(2, '0')}</span>
                <div className={`${i === currentIdx ? 'flex' : 'hidden'} items-center gap-0.5`} onClick={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
                  <button onClick={() => moveSlide(i, -1)} disabled={i === 0} className="p-0.5 rounded hover:bg-stone-200 disabled:opacity-30" title="上移頁面">
                    <ArrowUp className="w-2.5 h-2.5" />
                  </button>
                  <button onClick={() => moveSlide(i, 1)} disabled={i === slides.length - 1} className="p-0.5 rounded hover:bg-stone-200 disabled:opacity-30" title="下移頁面">
                    <ArrowDown className="w-2.5 h-2.5" />
                  </button>
                  <button onClick={() => duplicateSlide(i)} className="p-0.5 rounded hover:bg-stone-200" title="複製頁面">
                    <Copy className="w-2.5 h-2.5" />
                  </button>
                  <button onClick={() => deleteSlide(i)} className="p-0.5 rounded hover:bg-red-100 text-red-500" title="刪除頁面">
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
              <div
                className="relative aspect-video w-full rounded border border-stone-200/80 overflow-hidden"
                style={{ backgroundColor: theme.bg }}
              >
                <div
                  className="pointer-events-none select-none absolute top-0 left-0 origin-top-left"
                  style={{ width: CANVAS_W, height: CANVAS_H, transform: 'scale(0.1458)' }}
                >
                  {sl.elements.map((el) => {
                    const col = resolveColor(el, theme);
                    const baseStyle = {
                      position: 'absolute',
                      left: el.x,
                      top: el.y,
                      width: el.w,
                      height: el.h,
                      opacity: el.opacity ?? 1,
                      transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined,
                      transformOrigin: 'center center'
                    };
                    if (el.type === 'text') {
                      return (
                        <div
                          key={el.id}
                          style={{
                            ...baseStyle,
                            fontFamily: getFontCss(el.font),
                            fontSize: el.fontSize || 20,
                            fontWeight: el.bold ? 700 : 400,
                            fontStyle: el.italic ? 'italic' : 'normal',
                            textAlign: el.align || 'left',
                            color: col,
                            lineHeight: el.lineHeight ?? 1.35,
                            whiteSpace: 'pre-wrap',
                            overflow: 'hidden'
                          }}
                        >
                          {el.text}
                        </div>
                      );
                    }
                    if (el.type === 'card') {
                      const cardCss = getCardStyle(el.cardStyle, theme, col);
                      return (
                        <div
                          key={el.id}
                          style={{ ...baseStyle, ...cardCss, fontFamily: getFontCss(el.font), overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
                        >
                          <div style={{ color: col, fontWeight: 700, fontSize: (el.fontSize || 15) + 2, marginBottom: 6 }}>
                            {el.title}
                          </div>
                          <div style={{ color: theme.text, fontSize: el.fontSize || 15, whiteSpace: 'pre-wrap' }}>
                            {el.body}
                          </div>
                        </div>
                      );
                    }
                    if (el.type === 'svg') {
                      const item = SVG_MAP.get(el.svgId);
                      if (!item) return null;
                      return (
                        <div
                          key={el.id}
                          style={baseStyle}
                          dangerouslySetInnerHTML={{
                            __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${item.vb}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${item.render(col)}</svg>`
                          }}
                        />
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            </div>
          ))}
        </aside>

        {/* Center Canvas Area */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-stone-200/60">
          {/* Canvas Toolbar */}
          <div className="shrink-0 px-3 py-1.5 bg-stone-100/90 border-b border-stone-200 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center rounded-lg border border-stone-200 bg-white overflow-hidden shrink-0">
                <button
                  onClick={() => { setToolMode('select'); setMultiSelectMode(false); }}
                  className={`flex items-center gap-1 px-2 py-1 text-xs font-medium whitespace-nowrap ${toolMode === 'select' && !multiSelectMode ? 'bg-[#1E4D40] text-white' : 'text-stone-600 hover:bg-stone-50'}`}
                  title="選取與拖動元素（空白處滑動可平移畫布）"
                >
                  <MousePointer2 className="w-3.5 h-3.5 shrink-0" /> 選取
                </button>
                <button
                  onClick={() => {
                    const next = !multiSelectMode;
                    setMultiSelectMode(next);
                    setToolMode('select');
                  }}
                  className={`flex items-center gap-1 px-2 py-1 text-xs font-medium whitespace-nowrap border-l border-stone-200 ${multiSelectMode ? 'bg-amber-500 text-white' : 'text-stone-600 hover:bg-stone-50'}`}
                  title="點擊多個元素逐一加入選取（空白處滑動保留選取）"
                >
                  多選{multiSelectMode ? '中' : ''}
                </button>
                <button
                  onClick={() => { setToolMode('marquee'); }}
                  className={`flex items-center gap-1 px-2 py-1 text-xs font-medium whitespace-nowrap border-l border-stone-200 ${toolMode === 'marquee' ? 'bg-[#1E4D40] text-white' : 'text-stone-600 hover:bg-stone-50'}`}
                  title="在畫布拖曳拉出矩形框一次選取多個元素"
                >
                  <MarqueeIcon className="w-3.5 h-3.5 shrink-0" /> 框選
                </button>
                <button
                  onClick={() => { setToolMode('pan'); setMultiSelectMode(false); }}
                  className={`flex items-center gap-1 px-2 py-1 text-xs font-medium whitespace-nowrap border-l border-stone-200 ${toolMode === 'pan' ? 'bg-[#1E4D40] text-white' : 'text-stone-600 hover:bg-stone-50'}`}
                  title="鎖定所有元素，只拖動畫布"
                >
                  <Hand className="w-3.5 h-3.5 shrink-0" /> 抓手
                </button>
              </div>
              <button
                onClick={() => addElement({ type: 'text', role: 'title', text: '新標題文字', x: 120, y: 180, w: 360, h: 68, fontSize: 36, font: 'serif', bold: true, align: 'left', colorRole: 'text', letterSpacing: 1, lineHeight: 1.25 })}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-medium hover:bg-stone-50 whitespace-nowrap shrink-0"
              >
                <Type className="w-3.5 h-3.5 shrink-0" /> 加標題
              </button>
              <button
                onClick={() => addElement({ type: 'card', title: '新卡片', body: '• 點選右側「字體調色」可編輯內容', x: 140, y: 210, w: 340, h: 150, cardStyle: 'paper-border', font: 'sans', fontSize: 15, colorRole: 'primary' })}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-medium hover:bg-stone-50 whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 shrink-0" /> 加內文
              </button>
              {selectedIds.length >= 2 && !sharedGroupId && (
                <button
                  onClick={groupSelected}
                  className="px-2.5 py-1 rounded-lg bg-[#1E4D40] text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  建立群組 ({selectedIds.length})
                </button>
              )}
              {sharedGroupId && (
                <button
                  onClick={ungroupSelected}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#1E4D40] text-[#1E4D40] text-xs font-medium whitespace-nowrap shrink-0"
                >
                  解除群組
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] shrink-0">
              <button onClick={() => setCanvasScale((s) => Math.max(0.25, +(s - 0.1).toFixed(2)))} className="px-2 py-0.5 rounded bg-white border border-stone-200">−</button>
              <span className="w-9 text-center font-mono">{Math.round(canvasScale * 100)}%</span>
              <button onClick={() => setCanvasScale((s) => Math.min(2.5, +(s + 0.1).toFixed(2)))} className="px-2 py-0.5 rounded bg-white border border-stone-200">＋</button>
              <button onClick={fitCanvasToViewport} className="px-2 py-0.5 rounded bg-white border border-stone-200 text-stone-600 whitespace-nowrap">適應</button>
            </div>
          </div>

          {/* Viewport */}
          <div
            ref={canvasViewportRef}
            onPointerDownCapture={handleViewportPointerDownCapture}
            onPointerDown={startPan}
            onWheel={handleWheel}
            style={{ touchAction: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
            className={`flex-1 min-h-0 overflow-hidden relative ${toolMode === 'pan' ? 'cursor-grab active:cursor-grabbing' : toolMode === 'marquee' ? 'cursor-crosshair' : ''}`}
          >
            {/* 狀態提示膠囊 */}
            {(multiSelectMode || toolMode === 'marquee' || pinchOverlay || toast) && (
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none flex items-center gap-1.5">
                {pinchOverlay ? (
                  <div className="px-3 py-1 rounded-full bg-[#1E4D40] text-white text-[11px] font-medium shadow-md font-mono">
                    錨點縮放 {Math.round(pinchOverlay.scale * 100)}%
                  </div>
                ) : toast ? (
                  <div className="px-3 py-1 rounded-full bg-stone-900/90 text-white text-[11px] font-medium shadow-md">
                    {toast}
                  </div>
                ) : toolMode === 'marquee' ? (
                  <div className="px-3 py-1 rounded-full bg-[#1E4D40]/95 text-white text-[11px] font-medium shadow-md">
                    拖曳拉框以多選元素
                  </div>
                ) : (
                  <div className="pointer-events-auto flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500 text-white text-[11px] font-medium shadow-md">
                    <span>多選中 · 已選 {selectedIds.length} 個</span>
                    <button onClick={() => { setMultiSelectMode(false); }} className="px-1.5 py-0.5 rounded-full bg-white/25 hover:bg-white/35 text-[10px]">
                      完成
                    </button>
                  </div>
                )}
              </div>
            )}

            <div
              id="studio-print-canvas"
              ref={canvasElRef}
              className={`absolute left-1/2 top-1/2 shadow-xl rounded-lg overflow-hidden origin-center ${toolMode === 'pan' || toolMode === 'marquee' ? 'pointer-events-none' : ''}`}
              style={{
                width: CANVAS_W,
                height: CANVAS_H,
                transform: `translate(-50%, -50%) translate3d(${pan.x}px, ${pan.y}px, 0) scale(${canvasScale})`,
                backgroundColor: theme.bg,
                color: theme.text
              }}
            >
              {currentSlide.elements.map((el, layerIdx) => {
                const isSel = selectedIds.includes(el.id);
                const col = resolveColor(el, theme);
                const blendMode = el.blendMode || (el.multiply ? 'multiply' : 'normal');
                const blurPx = el.blur ?? 0;
                const rotateDeg = el.rotate ?? 0;

                const effectStyle = {
                  opacity: el.opacity ?? 1,
                  mixBlendMode: blendMode,
                  filter: [
                    blurPx > 0 ? `blur(${blurPx}px)` : '',
                    el.shadow ? (el.type === 'svg' ? 'drop-shadow(0 6px 10px rgba(0,0,0,0.2))' : 'drop-shadow(0 4px 10px rgba(0,0,0,0.18))') : ''
                  ].filter(Boolean).join(' ') || 'none'
                };

                let content = null;
                if (el.type === 'text') {
                  const textStyle = {
                    fontFamily: getFontCss(el.font),
                    fontSize: el.fontSize || 20,
                    fontWeight: el.bold ? 700 : 400,
                    fontStyle: el.italic ? 'italic' : 'normal',
                    textAlign: el.align || 'left',
                    color: col,
                    letterSpacing: `${el.letterSpacing ?? 0}px`,
                    lineHeight: el.lineHeight ?? 1.35,
                    backgroundColor: el.highlight ? `${theme.accent}33` : 'transparent',
                    ...effectStyle
                  };
                  content = editingTextId === el.id ? (
                    <textarea
                      autoFocus
                      value={el.text || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSlides((prev) =>
                          prev.map((sl, si) =>
                            si !== currentIdx
                              ? sl
                              : { ...sl, elements: sl.elements.map((item) => (item.id === el.id ? { ...item, text: val } : item)) }
                          )
                        );
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Escape') {
                          setEditingTextId(null);
                        }
                      }}
                      onBlur={() => setEditingTextId(null)}
                      className="w-full h-full resize-none bg-transparent outline-none ring-2 ring-[#1E4D40]/60 rounded select-text whitespace-pre-wrap break-words"
                      style={textStyle}
                    />
                  ) : (
                    <div
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (!el.locked) {
                          setSelectedId(el.id);
                          setEditingTextId(el.id);
                        }
                      }}
                      className="w-full h-full whitespace-pre-wrap break-words"
                      style={textStyle}
                      title={el.locked ? undefined : '雙擊可直接編輯文字'}
                    >
                      {el.text}
                    </div>
                  );
                } else if (el.type === 'card') {
                  const cardCss = getCardStyle(el.cardStyle, theme, col);
                  content = (
                    <div
                      className="w-full h-full overflow-hidden flex flex-col justify-center"
                      style={{ ...cardCss, fontFamily: getFontCss(el.font), ...effectStyle }}
                    >
                      <div className="font-bold mb-2" style={{ color: col, fontSize: (el.fontSize || 15) + 2 }}>
                        {el.title}
                      </div>
                      <div className="whitespace-pre-wrap leading-relaxed" style={{ color: el.textColor || theme.text, fontSize: el.fontSize || 15 }}>
                        {el.body}
                      </div>
                    </div>
                  );
                } else if (el.type === 'svg') {
                  const def = SVG_MAP.get(el.svgId) || GEOMETRIC_SVGS[0];
                  content = (
                    <div
                      className="w-full h-full pointer-events-none"
                      style={effectStyle}
                      dangerouslySetInnerHTML={{
                        __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.vb}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${def.render(col)}</svg>`
                      }}
                    />
                  );
                }

                return (
                  <div
                    key={el.id}
                    data-el-id={el.id}
                    onPointerDown={(e) => startDrag(e, el)}
                    style={{
                      position: 'absolute',
                      left: el.x,
                      top: el.y,
                      width: el.w,
                      height: el.h,
                      zIndex: layerIdx + 1,
                      transform: rotateDeg ? `rotate(${rotateDeg}deg)` : undefined,
                      touchAction: 'none'
                    }}
                    className={`group ${el.locked ? 'cursor-default' : 'cursor-move'} ${
                      isSel
                        ? el.locked
                          ? 'ring-2 ring-amber-500 ring-offset-1'
                          : 'ring-2 ring-[#1E4D40] ring-offset-1'
                        : el.locked
                          ? ''
                          : 'hover:ring-1 hover:ring-stone-400/60'
                    }`}
                  >
                    {content}
                    {isSel && el.locked && (
                      <div className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow z-20 pointer-events-none">
                        <Lock className="w-3 h-3" />
                      </div>
                    )}
                    {isSel && !el.locked && selectedIds.length === 1 && handles.map((h) => (
                      <div
                        key={h.dir}
                        data-resize-handle={h.dir}
                        onPointerDown={(e) => startResize(e, el, h.dir)}
                        style={{ touchAction: 'none' }}
                        className={`absolute w-4 h-4 rounded-full bg-white border-2 border-[#1E4D40] shadow z-20 before:content-[''] before:absolute before:-inset-3 ${h.cls}`}
                      />
                    ))}
                  </div>
                );
              })}

              {groupBounds && (
                <div
                  className="absolute pointer-events-none z-[998] border-2 border-dashed border-[#1E4D40] rounded-md"
                  style={{
                    left: groupBounds.x - 4,
                    top: groupBounds.y - 4,
                    width: groupBounds.w + 8,
                    height: groupBounds.h + 8
                  }}
                />
              )}

              {/* Marquee Box */}
              {marqueeBox && (
                <div
                  className="absolute pointer-events-none z-[1000] border-2 border-[#1E4D40] bg-[#1E4D40]/10 rounded-sm"
                  style={{
                    left: marqueeBox.x,
                    top: marqueeBox.y,
                    width: marqueeBox.w,
                    height: marqueeBox.h
                  }}
                />
              )}

              {/* Anchor Pin Visual Indicator during right-thumb anchor pinch */}
              {pinchOverlay && (
                <div
                  className="absolute pointer-events-none z-[1001] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: pinchOverlay.x, top: pinchOverlay.y }}
                >
                  <div className="w-8 h-8 rounded-full border-2 border-[#1E4D40] bg-[#1E4D40]/15 flex items-center justify-center shadow">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#1E4D40] border border-white" />
                  </div>
                </div>
              )}

              <div className="absolute bottom-4 right-6 text-[11px] font-mono opacity-45 pointer-events-none z-50" style={{ color: theme.text }}>
                {String(currentIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </div>

              {/* Smart Alignment Guides */}
              {snapGuides.x !== null && (
                <div
                  className="absolute top-0 bottom-0 pointer-events-none z-[999]"
                  style={{ left: snapGuides.x, borderLeft: `1.5px dashed ${theme.accent}` }}
                />
              )}
              {snapGuides.y !== null && (
                <div
                  className="absolute left-0 right-0 pointer-events-none z-[999]"
                  style={{ top: snapGuides.y, borderTop: `1.5px dashed ${theme.accent}` }}
                />
              )}
            </div>
          </div>

          {/* Mobile Slide Pills + Quick Slide Actions */}
          <div className="lg:hidden shrink-0 px-2.5 py-1.5 bg-white border-t border-stone-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                {slides.map((sl, i) => (
                  <button
                    key={sl.id}
                    onClick={() => { setCurrentIdx(i); setSelectedId(null); }}
                    className={`shrink-0 px-3 py-1 rounded-lg text-xs font-mono border ${i === currentIdx ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'bg-stone-50 text-stone-600 border-stone-200'}`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </button>
                ))}
              </div>
              <button onClick={addSlide} className="shrink-0 px-2.5 py-1 rounded-lg text-xs border border-stone-200 bg-white" title="新增頁面">
                ＋
              </button>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => moveSlide(currentIdx, -1)} disabled={currentIdx === 0} className="p-1 rounded border border-stone-200 disabled:opacity-30" title="左移本頁">
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => moveSlide(currentIdx, 1)} disabled={currentIdx === slides.length - 1} className="p-1 rounded border border-stone-200 disabled:opacity-30" title="右移本頁">
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => duplicateSlide(currentIdx)} className="p-1 rounded border border-stone-200" title="複製本頁">
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => deleteSlide(currentIdx)} className="p-1 rounded border border-red-200 text-red-600" title="刪除本頁">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </main>

        {/* Right / Bottom Inspector Panel */}
        <aside className="shrink-0 lg:w-72 h-[40vh] lg:h-auto bg-white border-t lg:border-t-0 lg:border-l border-stone-200 flex flex-col">
          <div className="shrink-0 flex border-b border-stone-200 text-xs font-medium">
            <button
              onClick={() => setRightTab('elements')}
              className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 ${rightTab === 'elements' ? 'border-[#1E4D40] text-[#1E4D40]' : 'border-transparent text-stone-500'}`}
            >
              <Sparkles className="w-3.5 h-3.5" /> 元素庫
            </button>
            <button
              onClick={() => setRightTab('style')}
              className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 border-b-2 ${rightTab === 'style' ? 'border-[#1E4D40] text-[#1E4D40]' : 'border-transparent text-stone-500'}`}
            >
              <Palette className="w-3.5 h-3.5" /> 字體調色
            </button>
          </div>

          <div ref={rightScrollRef} className="flex-1 min-h-0 overflow-y-auto p-3">
            {rightTab === 'elements' ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setAssetsModalOpen(true)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg border border-[#1E4D40]/30 bg-emerald-50/70 hover:bg-emerald-50 text-[#1E4D40] text-[11px] font-medium transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> 開啟整合 SVG 素材庫（15,000 款）
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                </button>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={svgQuery}
                    onChange={(e) => setSvgQuery(e.target.value)}
                    placeholder={`搜尋 ${GEOMETRIC_SVGS.length.toLocaleString()} 款內建素材...`}
                    className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:outline-none focus:border-[#1E4D40]"
                  />
                  {svgQuery && (
                    <button
                      onClick={() => setSvgQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-stone-200 text-stone-500 hover:text-stone-800"
                      title="清除搜尋"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex gap-1 overflow-x-auto pb-1">
                  {SVG_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSvgCat(cat)}
                      className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] border ${svgCat === cat ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'}`}
                    >
                      {cat} <span className="opacity-70 font-mono text-[10px]">{SVG_CAT_COUNTS[cat]}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] text-stone-500 px-0.5">
                  <span>內建 · {svgCat} · 共 {filteredSvgs.length.toLocaleString()} 款</span>
                  <span>顯示 {visibleSvgs.length} / {filteredSvgs.length}</span>
                </div>
                {visibleSvgs.length === 0 ? (
                  <div className="py-8 px-3 rounded-xl border border-dashed border-stone-200 bg-stone-50/70 text-center space-y-2">
                    <p className="text-xs text-stone-600">找不到相符的元素</p>
                    <button
                      onClick={() => { setSvgQuery(''); setSvgCat('全部'); }}
                      className="px-3 py-1 rounded-lg border border-stone-200 bg-white hover:border-[#1E4D40] text-xs text-stone-700"
                    >
                      清除篩選
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {visibleSvgs.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          const rect = calcDefaultSvgSize(item.vb);
                          addElement({ type: 'svg', svgId: item.id, ...rect, colorRole: 'accent', opacity: item.cat === '霧氣' ? 0.75 : 0.95 });
                        }}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1 ${theme.id === 'vinyl' ? 'border-stone-700 bg-stone-900 hover:border-stone-500 hover:bg-stone-800' : 'border-stone-200 bg-stone-50/70 hover:border-[#1E4D40] hover:bg-white'}`}
                      >
                        <div
                          className="w-full h-11 flex items-center justify-center"
                          dangerouslySetInnerHTML={{
                            __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${item.vb}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${item.render(theme.accent)}</svg>`
                          }}
                        />
                        <span className={`text-[10px] leading-tight line-clamp-2 w-full text-center ${theme.id === 'vinyl' ? 'text-stone-200' : 'text-stone-600'}`}>{item.name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {filteredSvgs.length > visibleSvgs.length && (
                  <div className="pt-1 flex gap-1.5">
                    <button
                      onClick={() => setSvgLimit((n) => n + 60)}
                      className="flex-1 py-2 rounded-xl border border-stone-200 bg-white hover:border-[#1E4D40] text-xs font-medium text-stone-700"
                    >
                      載入更多（+{Math.min(60, filteredSvgs.length - visibleSvgs.length)}，剩餘 {filteredSvgs.length - visibleSvgs.length} 款）
                    </button>
                  </div>
                )}
              </div>
            ) : selectedElements.length > 1 ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-700">
                    {sharedGroupId ? `已群組（${selectedElements.length} 個）` : `已多選 ${selectedElements.length} 個`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateBatch({ locked: !allLockedSelected })}
                      className={`p-1.5 rounded border ${allLockedSelected ? 'bg-amber-100 border-amber-400 text-amber-700' : 'border-stone-200 hover:bg-stone-50'}`}
                      title={allLockedSelected ? '解鎖全部' : '鎖定全部位置'}
                    >
                      {allLockedSelected ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={duplicateSelected} className="p-1.5 rounded border border-stone-200 hover:bg-stone-50" title="複製整組">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={deleteSelected} className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50" title="刪除整組">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Selected Chips */}
                <div className="flex flex-wrap gap-1">
                  {selectedElements.map((el) => (
                    <span
                      key={el.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-[10px] text-stone-700"
                    >
                      {el.locked && <Lock className="w-2.5 h-2.5 text-amber-600" />}
                      {getElementLabel(el)}
                      <button
                        onClick={() => {
                          const next = selectedIds.filter((id) => id !== el.id);
                          stateRef.current.selectedIds = next;
                          setSelectedIds(next);
                        }}
                        className="text-stone-400 hover:text-stone-800"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                  <button
                    onClick={() => { stateRef.current.selectedIds = []; setSelectedIds([]); }}
                    className="px-2 py-0.5 rounded-full border border-stone-200 text-[10px] text-stone-500 hover:text-stone-800"
                  >
                    清除
                  </button>
                </div>

                <div className="flex gap-1.5">
                  {!sharedGroupId ? (
                    <button onClick={groupSelected} className="flex-1 py-2 rounded-xl bg-[#1E4D40] text-white font-medium">
                      建立群組 (Group)
                    </button>
                  ) : (
                    <button onClick={ungroupSelected} className="flex-1 py-2 rounded-xl border border-[#1E4D40] text-[#1E4D40] font-medium bg-emerald-50/40">
                      解除群組 (Ungroup)
                    </button>
                  )}
                </div>

                {/* Align to Selection vs Canvas */}
                <div className="p-2 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-stone-500">對齊方式</span>
                    <div className="flex rounded-md border border-stone-200 bg-white overflow-hidden text-[10px]">
                      <button
                        onClick={() => setAlignScope('selection')}
                        className={`px-2 py-0.5 ${alignScope === 'selection' ? 'bg-[#1E4D40] text-white' : 'text-stone-500'}`}
                      >
                        彼此對齊
                      </button>
                      <button
                        onClick={() => setAlignScope('canvas')}
                        className={`px-2 py-0.5 ${alignScope === 'canvas' ? 'bg-[#1E4D40] text-white' : 'text-stone-500'}`}
                      >
                        對齊畫布
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button onClick={() => alignSelected('left', alignScope)} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">靠左</button>
                    <button onClick={() => alignSelected('center-h', alignScope)} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">水平置中</button>
                    <button onClick={() => alignSelected('right', alignScope)} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">靠右</button>
                    <button onClick={() => alignSelected('top', alignScope)} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">靠上</button>
                    <button onClick={() => alignSelected('center-v', alignScope)} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">垂直置中</button>
                    <button onClick={() => alignSelected('bottom', alignScope)} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">靠下</button>
                  </div>
                  {unlockedSelected.length >= 3 && (
                    <div className="grid grid-cols-2 gap-1 pt-1 border-t border-stone-200/70">
                      <button onClick={() => distributeSelected('h')} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">
                        水平等距分佈
                      </button>
                      <button onClick={() => distributeSelected('v')} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] text-[10px]">
                        垂直等距分佈
                      </button>
                    </div>
                  )}
                </div>

                {/* Batch Opacity */}
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] text-stone-500 w-10">透明度</span>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={selectedElements[0]?.opacity ?? 1}
                    onChange={(e) => updateBatch({ opacity: Number(e.target.value) }, false)}
                    className="flex-1 accent-[#1E4D40]"
                  />
                  <span className="font-mono w-9 text-right text-[11px]">{Math.round((selectedElements[0]?.opacity ?? 1) * 100)}%</span>
                </div>
                <p className="text-[10px] text-stone-400 leading-relaxed">
                  提示：已多選／群組時，右手按住其中任一元素，左手滑動可整組原地等比例縮放。
                </p>
              </div>
            ) : !selectedEl ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-stone-400 gap-2.5 py-6">
                <Layers className="w-7 h-7 opacity-40" />
                <p>先點選畫布上的文字、卡片或元素，<br />就能調整圖層、透明度、效果與顏色</p>
                <button
                  onClick={selectAllUnlocked}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-white text-[11px] text-stone-600"
                >
                  全選本頁未鎖定元素
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-700">
                    {selectedEl.type === 'text' ? '文字元素' : selectedEl.type === 'card' ? '內文卡片' : '幾何元素'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateSelected({ locked: !selectedEl.locked })}
                      className={`p-1.5 rounded border ${selectedEl.locked ? 'bg-amber-100 border-amber-400 text-amber-700' : 'border-stone-200 hover:bg-stone-50'}`}
                      title={selectedEl.locked ? '解鎖位置' : '鎖定位置避免誤拖'}
                    >
                      {selectedEl.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={duplicateSelected} className="p-1.5 rounded border border-stone-200 hover:bg-stone-50" title="複製">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={deleteSelected} className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50" title="刪除">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {!selectedEl.locked && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-[10px] text-emerald-900">
                    縮放提示：桌機可拖曳四周 8 個控點；觸控裝置可一手按住元素、另一手滑動縮放。
                  </div>
                )}

                {/* Layer Order Controls */}
                <div className="p-2 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span className="flex items-center gap-1 font-medium"><Layers className="w-3 h-3" /> 圖層順序</span>
                    <span className="font-mono text-stone-600">{selectedIndex + 1} / {totalLayers}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <button onClick={() => moveLayer('back')} disabled={selectedIndex <= 0} className="py-1 rounded border border-stone-200 bg-white disabled:opacity-35 flex items-center justify-center gap-0.5 text-[10px]" title="移至最底層">
                      <ChevronsDown className="w-3 h-3" /> 置底
                    </button>
                    <button onClick={() => moveLayer('down')} disabled={selectedIndex <= 0} className="py-1 rounded border border-stone-200 bg-white disabled:opacity-35 flex items-center justify-center gap-0.5 text-[10px]" title="下移一層">
                      <ArrowDown className="w-3 h-3" /> 下移
                    </button>
                    <button onClick={() => moveLayer('up')} disabled={selectedIndex >= totalLayers - 1} className="py-1 rounded border border-stone-200 bg-white disabled:opacity-35 flex items-center justify-center gap-0.5 text-[10px]" title="上移一層">
                      <ArrowUp className="w-3 h-3" /> 上移
                    </button>
                    <button onClick={() => moveLayer('front')} disabled={selectedIndex >= totalLayers - 1} className="py-1 rounded border border-stone-200 bg-white disabled:opacity-35 flex items-center justify-center gap-0.5 text-[10px]" title="移至最頂層">
                      <ChevronsUp className="w-3 h-3" /> 置頂
                    </button>
                  </div>
                </div>

                {/* Canvas Alignment Controls */}
                <div className="p-2 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                  <div className="text-[11px] font-medium text-stone-500">對齊畫布</div>
                  <div className="grid grid-cols-3 gap-1">
                    <button onClick={() => alignSelected('left', 'canvas')} disabled={selectedEl.locked} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] disabled:opacity-40 text-[10px]">靠左</button>
                    <button onClick={() => alignSelected('center-h', 'canvas')} disabled={selectedEl.locked} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] disabled:opacity-40 text-[10px]">水平置中</button>
                    <button onClick={() => alignSelected('right', 'canvas')} disabled={selectedEl.locked} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] disabled:opacity-40 text-[10px]">靠右</button>
                    <button onClick={() => alignSelected('top', 'canvas')} disabled={selectedEl.locked} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] disabled:opacity-40 text-[10px]">靠上</button>
                    <button onClick={() => alignSelected('center-v', 'canvas')} disabled={selectedEl.locked} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] disabled:opacity-40 text-[10px]">垂直置中</button>
                    <button onClick={() => alignSelected('bottom', 'canvas')} disabled={selectedEl.locked} className="py-1 rounded border border-stone-200 bg-white hover:border-[#1E4D40] disabled:opacity-40 text-[10px]">靠下</button>
                  </div>
                </div>

                {selectedEl.type === 'text' && (
                  <textarea
                    rows={3}
                    value={selectedEl.text}
                    onChange={(e) => updateSelectedContinuous({ text: e.target.value })}
                    className="w-full p-2 rounded-lg border border-stone-200 bg-stone-50 text-xs focus:outline-none focus:border-[#1E4D40]"
                  />
                )}

                {selectedEl.type === 'card' && (
                  <div className="space-y-2">
                    <input
                      value={selectedEl.title}
                      onChange={(e) => updateSelectedContinuous({ title: e.target.value })}
                      className="w-full px-2 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-medium"
                    />
                    <textarea
                      rows={4}
                      value={selectedEl.body}
                      onChange={(e) => updateSelectedContinuous({ body: e.target.value })}
                      className="w-full p-2 rounded-lg border border-stone-200 bg-stone-50 text-xs"
                    />
                    <div>
                      <div className="text-[11px] text-stone-500 mb-1">卡片樣式</div>
                      <div className="grid grid-cols-3 gap-1">
                        {CARD_STYLES.map((cs) => (
                          <button
                            key={cs.id}
                            onClick={() => updateSelected({ cardStyle: cs.id })}
                            className={`py-1 rounded border text-[11px] ${selectedEl.cardStyle === cs.id ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'border-stone-200 text-stone-600'}`}
                          >
                            {cs.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {(selectedEl.type === 'text' || selectedEl.type === 'card') && (
                  <div className="space-y-2.5 pt-2 border-t border-stone-100">
                    <div>
                      <div className="text-[11px] text-stone-500 mb-1">字體</div>
                      <div className="grid grid-cols-2 gap-1">
                        {FONT_OPTIONS.map((f) => (
                          <button
                            key={f.id}
                            onClick={() => updateSelected({ font: f.id })}
                            style={{ fontFamily: f.css }}
                            className={`py-1.5 rounded border text-xs ${selectedEl.font === f.id ? 'border-[#1E4D40] bg-emerald-50 text-[#1E4D40]' : 'border-stone-200'}`}
                          >
                            {f.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-stone-500 w-8">大小</span>
                      <input
                        type="range"
                        min={12}
                        max={96}
                        value={selectedEl.fontSize || 16}
                        onChange={(e) => updateSelectedContinuous({ fontSize: Number(e.target.value) })}
                        className="flex-1 accent-[#1E4D40]"
                      />
                      <span className="font-mono w-7 text-right">{selectedEl.fontSize || 16}</span>
                    </div>

                    {selectedEl.type === 'text' && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateSelected({ bold: !selectedEl.bold })} className={`p-1.5 rounded border ${selectedEl.bold ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'border-stone-200'}`}>
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateSelected({ italic: !selectedEl.italic })} className={`p-1.5 rounded border ${selectedEl.italic ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'border-stone-200'}`}>
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateSelected({ align: 'left' })} className={`p-1.5 rounded border ${selectedEl.align === 'left' ? 'bg-stone-800 text-white border-stone-800' : 'border-stone-200'}`}>
                          <AlignLeft className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateSelected({ align: 'center' })} className={`p-1.5 rounded border ${selectedEl.align === 'center' ? 'bg-stone-800 text-white border-stone-800' : 'border-stone-200'}`}>
                          <AlignCenter className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateSelected({ align: 'right' })} className={`p-1.5 rounded border ${selectedEl.align === 'right' ? 'bg-stone-800 text-white border-stone-800' : 'border-stone-200'}`}>
                          <AlignRight className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => updateSelected({ highlight: !selectedEl.highlight })} className={`ml-auto px-2 py-1 rounded border text-[11px] ${selectedEl.highlight ? 'bg-amber-100 border-amber-400' : 'border-stone-200'}`}>
                          底標
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Universal Opacity & Effects */}
                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <div className="text-[11px] font-medium text-stone-500">透明度與效果 (Effect)</div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-stone-500 w-10">透明度</span>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={selectedEl.opacity ?? 1}
                      onChange={(e) => updateSelectedContinuous({ opacity: Number(e.target.value) })}
                      className="flex-1 accent-[#1E4D40]"
                    />
                    <span className="font-mono w-9 text-right text-[11px]">{Math.round((selectedEl.opacity ?? 1) * 100)}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-stone-500 w-10">旋轉</span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={selectedEl.rotate ?? 0}
                      onChange={(e) => updateSelectedContinuous({ rotate: Number(e.target.value) })}
                      className="flex-1 accent-[#1E4D40]"
                    />
                    <button onClick={() => updateSelected({ rotate: 0 })} className="font-mono w-9 text-right text-[11px] hover:text-[#1E4D40]">
                      {selectedEl.rotate ?? 0}°
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-stone-500 w-10">模糊</span>
                    <input
                      type="range"
                      min={0}
                      max={12}
                      step={0.5}
                      value={selectedEl.blur ?? 0}
                      onChange={(e) => updateSelectedContinuous({ blur: Number(e.target.value) })}
                      className="flex-1 accent-[#1E4D40]"
                    />
                    <span className="font-mono w-9 text-right text-[11px]">{selectedEl.blur ?? 0}px</span>
                  </div>
                  <div>
                    <div className="text-[11px] text-stone-500 mb-1">混合模式</div>
                    <div className="grid grid-cols-4 gap-1">
                      {BLEND_MODES.map((bm) => {
                        const active = (selectedEl.blendMode || (selectedEl.multiply ? 'multiply' : 'normal')) === bm.id;
                        return (
                          <button
                            key={bm.id}
                            onClick={() => updateSelected({ blendMode: bm.id, multiply: bm.id === 'multiply' })}
                            className={`py-1 rounded border text-[10px] ${active ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'border-stone-200 text-stone-600'}`}
                          >
                            {bm.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => updateSelected({ shadow: !selectedEl.shadow })} className={`flex-1 py-1 rounded border text-[11px] ${selectedEl.shadow ? 'bg-[#1E4D40] text-white border-[#1E4D40]' : 'border-stone-200'}`}>
                      柔和投影
                    </button>
                    <button onClick={() => updateSelected({ opacity: 1, rotate: 0, blur: 0, blendMode: 'normal', multiply: false, shadow: false })} className="px-2.5 py-1 rounded border border-stone-200 text-[11px] text-stone-500 hover:bg-stone-50">
                      重設效果
                    </button>
                  </div>
                </div>

                {/* Theme Sync Role + Custom HSV Color Picker + Quick Swatches */}
                <div className="pt-2 border-t border-stone-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-stone-500 flex items-center gap-1">
                      {selectedEl.isColorOverridden ? <Lock className="w-3 h-3 text-amber-600" /> : <Unlock className="w-3 h-3" />}
                      {selectedEl.isColorOverridden ? '已鎖定自訂色' : '同步主題色'}
                    </span>
                    {selectedEl.isColorOverridden && (
                      <button
                        onClick={() => updateSelected({ isColorOverridden: false, customColor: undefined })}
                        className="text-[11px] text-stone-500 flex items-center gap-0.5 hover:text-stone-800"
                      >
                        <RotateCcw className="w-3 h-3" /> 重置
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {COLOR_ROLES.map((cr) => {
                      const active = !selectedEl.isColorOverridden && (selectedEl.colorRole || 'text') === cr.id;
                      const previewColor = cr.id === 'primary' ? theme.primary : cr.id === 'accent' ? theme.accent : cr.id === 'muted' ? theme.muted : theme.text;
                      return (
                        <button
                          key={cr.id}
                          onClick={() => updateSelected({ colorRole: cr.id, isColorOverridden: false, customColor: undefined })}
                          className={`py-1 rounded border text-[10px] flex items-center justify-center gap-1 ${active ? 'border-[#1E4D40] bg-emerald-50 text-[#1E4D40] font-medium' : 'border-stone-200 text-stone-600'}`}
                        >
                          <span className="w-2.5 h-2.5 rounded-full ring-1 ring-black/25 shrink-0" style={{ backgroundColor: previewColor }} />
                          {cr.name}
                        </button>
                      );
                    })}
                  </div>
                  <HsvColorPicker
                    value={resolveColor(selectedEl, theme)}
                    onChange={(hex) => updateSelectedContinuous({ isColorOverridden: true, customColor: hex, ...(selectedEl.type === 'svg' && SVG_MAP.get(selectedEl.svgId)?.cat !== '霧氣' && (selectedEl.opacity ?? 1) < 0.5 ? { opacity: 1 } : {}) })}
                  />
                  <div className="grid grid-cols-8 gap-1">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        onClick={() => updateSelected({ isColorOverridden: true, customColor: hex, ...(selectedEl.type === 'svg' && SVG_MAP.get(selectedEl.svgId)?.cat !== '霧氣' && (selectedEl.opacity ?? 1) < 0.5 ? { opacity: 1 } : {}) })}
                        style={{ backgroundColor: hex }}
                        className={`aspect-square rounded-md border ${selectedEl.customColor === hex && selectedEl.isColorOverridden ? 'ring-2 ring-stone-900 border-white' : 'border-stone-200'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
      {presenting && currentSlide && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4"
          onClick={() => setPresenting(false)}
        >
          <div
            className="relative shadow-2xl overflow-hidden rounded-lg"
            style={{
              width: 'min(94vw, calc(86vh * 16 / 9))',
              aspectRatio: '16 / 9',
              backgroundColor: theme.bg
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="absolute inset-0 origin-top-left pointer-events-none"
              style={{
                width: CANVAS_W,
                height: CANVAS_H,
                transform: 'scale(var(--present-scale, 1))'
              }}
              ref={(node) => {
                if (!node || !node.parentElement) return;
                const s = node.parentElement.clientWidth / CANVAS_W;
                node.style.setProperty('--present-scale', String(s));
              }}
            >
              {currentSlide.elements.map((el) => {
                const col = resolveColor(el, theme);
                const baseStyle = {
                  position: 'absolute',
                  left: el.x,
                  top: el.y,
                  width: el.w,
                  height: el.h,
                  opacity: el.opacity ?? 1,
                  transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined,
                  transformOrigin: 'center center'
                };
                if (el.type === 'text') {
                  return (
                    <div
                      key={el.id}
                      style={{
                        ...baseStyle,
                        fontFamily: getFontCss(el.font),
                        fontSize: el.fontSize || 20,
                        fontWeight: el.bold ? 700 : 400,
                        fontStyle: el.italic ? 'italic' : 'normal',
                        textAlign: el.align || 'left',
                        color: col,
                        letterSpacing: `${el.letterSpacing ?? 0}px`,
                        lineHeight: el.lineHeight ?? 1.35,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        backgroundColor: el.highlight ? `${theme.accent}33` : 'transparent'
                      }}
                    >
                      {el.text}
                    </div>
                  );
                }
                if (el.type === 'card') {
                  const cardCss = getCardStyle(el.cardStyle, theme, col);
                  return (
                    <div
                      key={el.id}
                      style={{ ...baseStyle, ...cardCss, fontFamily: getFontCss(el.font), overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
                    >
                      <div style={{ color: col, fontWeight: 700, fontSize: (el.fontSize || 15) + 2, marginBottom: 8 }}>
                        {el.title}
                      </div>
                      <div style={{ color: theme.text, fontSize: el.fontSize || 15, whiteSpace: 'pre-wrap' }}>
                        {el.body}
                      </div>
                    </div>
                  );
                }
                if (el.type === 'svg') {
                  const item = SVG_MAP.get(el.svgId);
                  if (!item) return null;
                  return (
                    <div
                      key={el.id}
                      style={baseStyle}
                      dangerouslySetInnerHTML={{
                        __html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${item.vb}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${item.render(col)}</svg>`
                      }}
                    />
                  );
                }
                return null;
              })}
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3 bg-white/10 backdrop-blur px-4 py-1.5 rounded-full text-white text-xs" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              className="p-1 rounded-full hover:bg-white/20 disabled:opacity-35"
              title="上一頁"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono">{String(currentIdx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
            <button
              onClick={() => setCurrentIdx((i) => Math.min(slides.length - 1, i + 1))}
              disabled={currentIdx === slides.length - 1}
              className="p-1 rounded-full hover:bg-white/20 disabled:opacity-35"
              title="下一頁"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-white/25 mx-1" />
            <button onClick={() => setPresenting(false)} className="px-2 py-0.5 rounded hover:bg-white/20">
              關閉
            </button>
          </div>
        </div>
      )}
      {cloudModalOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setCloudModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                <Cloud className="w-4 h-4 text-[#1E4D40]" /> 雲端簡報清單
              </div>
              <button onClick={() => setCloudModalOpen(false)} className="p-1 rounded-lg hover:bg-stone-100 text-stone-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 max-h-[60vh] overflow-y-auto space-y-2">
              {cloudLoading ? (
                <div className="py-8 text-center text-xs text-stone-500">讀取雲端簡報中...</div>
              ) : cloudDocs.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-500">目前雲端還沒有儲存任何簡報</div>
              ) : (
                cloudDocs.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => loadCloudDocById(item.id)}
                    className="w-full text-left px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-emerald-50/60 hover:border-[#1E4D40] transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-stone-800 truncate">{item.id}</div>
                      <div className="text-[11px] text-stone-500">
                        {item.slideCount} 頁 · 主題 {item.themeId}
                        {item.updatedAt ? ` · ${new Date(item.updatedAt).toLocaleString('zh-TW', { hour12: false })}` : ''}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {assetsModalOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4"
          onClick={() => setAssetsModalOpen(false)}
        >
          <div
            className="w-full h-full max-w-6xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 h-10 px-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                <Sparkles className="w-3.5 h-3.5 text-[#1E4D40]" /> 整合 SVG 素材庫（15,000 款）
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href="/assets.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-1 rounded-md border border-stone-200 bg-white hover:bg-stone-100 text-[11px] text-stone-600"
                >
                  新分頁開啟
                </a>
                <button
                  type="button"
                  onClick={() => setAssetsModalOpen(false)}
                  className="p-1 rounded-md hover:bg-stone-200 text-stone-600"
                  title="關閉素材庫"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src="/assets.html"
              title="整合 SVG 素材庫"
              className="flex-1 w-full border-0 bg-[#F6F3EC]"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <SafeErrorBoundary>
      <StudioInner />
    </SafeErrorBoundary>
  );
}