// SVG icon strings, ported from the design reference's inline definitions.

const CATS = [
  { id: 'study', label: '勉強', hue: 289, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><rect x="5" y="3" width="14" height="18" rx="1.5"></rect><path d="M9 8h6M9 12h6M9 16h4"></path></svg>' },
  { id: 'exercise', label: '運動', hue: 18, icon: '<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%"><rect x="1.5" y="10" width="3" height="4" rx="1"></rect><rect x="19.5" y="10" width="3" height="4" rx="1"></rect><rect x="5" y="8" width="2.6" height="8" rx="1"></rect><rect x="16.4" y="8" width="2.6" height="8" rx="1"></rect><rect x="8" y="11" width="8" height="2" rx="1"></rect></svg>' },
  { id: 'reading', label: '読書', hue: 148, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M12 6.5c-1.8-1.3-4.4-1.8-7-1.3v12c2.6-.5 5.2 0 7 1.3c1.8-1.3 4.4-1.8 7-1.3v-12c-2.6-.5-5.2 0-7 1.3z"></path><path d="M12 6.5v12"></path></svg>' },
  { id: 'work', label: '仕事', hue: 232, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><rect x="3" y="8" width="18" height="11" rx="1.6"></rect><path d="M8 8V6.5A1.5 1.5 0 0 1 9.5 5h5A1.5 1.5 0 0 1 16 6.5V8"></path><path d="M3 13h18"></path></svg>' },
  { id: 'other', label: 'その他', hue: 84, icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" width="100%" height="100%"><path d="M12 4v5M12 15v5M5 7.5l4.3 2.5M14.7 14l4.3 2.5M5 16.5l4.3-2.5M14.7 10l4.3-2.5"></path></svg>' },
];
CATS.forEach(c => {
  c.fill = `oklch(0.32 0.09 ${c.hue})`;
  c.onFill = `oklch(0.9 0.045 ${c.hue})`;
  c.bar = `oklch(0.66 0.125 ${c.hue})`;
});
const CATS_BY_ID = Object.fromEntries(CATS.map(c => [c.id, c]));

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="100%" height="100%"><path d="M4 11.5 12 4l8 7.5"></path><path d="M6 10v9a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1v-9"></path></svg>',
  history: '<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%"><rect x="3" y="5" width="18" height="2.4" rx="1.2"></rect><rect x="3" y="10.8" width="18" height="2.4" rx="1.2"></rect><rect x="3" y="16.6" width="18" height="2.4" rx="1.2"></rect></svg>',
  stats: '<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%"><rect x="4" y="12" width="4" height="8" rx="1"></rect><rect x="10" y="7" width="4" height="13" rx="1"></rect><rect x="16" y="3" width="4" height="17" rx="1"></rect></svg>',
  goals: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="100%" height="100%"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="5.2"></circle><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"></circle></svg>',
  profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" width="100%" height="100%"><circle cx="12" cy="8" r="4"></circle><path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7"></path></svg>',
};

const ICON_FLAME = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c-.6 4.4-4.2 5.6-4.2 9.6a4.2 4.2 0 108.4 0c0-1.3-.5-2.2-1.1-3 .9.4 2.4 1.6 2.4 4.4a5.5 5.5 0 11-11 0C6.5 8.2 9.4 6 12 2z"/></svg>';
const ICON_FLAME_LG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="var(--color-accent)"><path d="M12 2c-.6 4.4-4.2 5.6-4.2 9.6a4.2 4.2 0 108.4 0c0-1.3-.5-2.2-1.1-3 .9.4 2.4 1.6 2.4 4.4a5.5 5.5 0 11-11 0C6.5 8.2 9.4 6 12 2z"/></svg>';
const ICON_PLUS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"></path></svg>';
const ICON_CLOSE_SM = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
const ICON_CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg>';
const ICON_CHEVRON = '<svg width="7" height="12" viewBox="0 0 8 14"><path d="M1 1l6 6-6 6" stroke="var(--color-neutral-500)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
const ICON_PROFILE_AVATAR = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"></circle><path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7"></path></svg>';
const ICON_PLAY = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l12 7-12 7z"></path></svg>';
const ICON_PAUSE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';
