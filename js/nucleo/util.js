/* TCRUN — utilidades gerais: datas, números, texto e atalhos do DOM. */
'use strict';

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

const U = {
  /* identificador curto e único */
  id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },

  /* escapa texto para entrar em HTML sem risco */
  esc(s) {
    return s == null ? '' : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  /* número no formato brasileiro */
  nf(n, casas = 0) {
    if (n == null || n === '' || !isFinite(n)) return '–';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  },

  /* lê número digitado (aceita vírgula) */
  num(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    let s = String(v).trim();
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = Number(s);
    return isFinite(n) ? n : null;
  },

  /* "mm:ss" ou "hh:mm:ss" -> segundos */
  seg(t) {
    if (t == null || t === '') return null;
    if (typeof t === 'number') return t;
    const p = String(t).trim().replace(',', '.').split(':').map(Number);
    if (p.some(isNaN)) return null;
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    if (p.length === 2) return p[0] * 60 + p[1];
    return p[0] * 60; /* só um número = minutos */
  },

  /* segundos -> "h:mm:ss" ou "mm:ss" */
  tempo(s) {
    if (!s || !isFinite(s)) return '–';
    s = Math.round(s);
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return h ? h + 'h' + String(m).padStart(2, '0') : m + ':' + String(ss).padStart(2, '0');
  },

  /* segundos -> "mm:ss" (ritmo) */
  mmss(s) {
    if (!s || !isFinite(s)) return '–';
    s = Math.round(s);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  },

  hoje() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },

  idade(nasc) {
    if (!nasc) return null;
    const h = new Date(), n = new Date(nasc + 'T12:00');
    let a = h.getFullYear() - n.getFullYear();
    if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--;
    return a;
  },

  /* texto sem acento e minúsculo, para busca */
  norm(s) { return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); },

  soma(lista, f) { let t = 0; for (const x of lista) t += +(f ? f(x) : x) || 0; return t; },

  iniciais(nome) {
    const p = String(nome || '?').replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(w => /^\p{L}/u.test(w));
    if (!p.length) p.push('?');
    return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  },

  copia(o) { return JSON.parse(JSON.stringify(o)); },

  limita(v, a, b) { return Math.max(a, Math.min(b, v)); }
};
