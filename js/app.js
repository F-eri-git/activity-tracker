// Activity tracker — app logic. Vanilla JS, no build step, no framework.
(function () {
  'use strict';

  const WEEKDAY_JA = ['日', '月', '火', '水', '木', '金', '土'];

  // ---- date helpers (local time, not UTC — matters for correct "today") ----
  function isoDate(d) {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function dateFromToday(offsetDays) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offsetDays);
    return d;
  }
  function todayISO() { return isoDate(dateFromToday(0)); }
  function fmtDuration(min) {
    if (min <= 0) return '0分';
    const h = Math.floor(min / 60), m = min % 60;
    if (h && m) return `${h}時間${m}分`;
    if (h) return `${h}時間`;
    return `${m}分`;
  }
  function labelForDate(iso) {
    const d = new Date(iso + 'T12:00:00');
    const m = d.getMonth() + 1, day = d.getDate(), w = WEEKDAY_JA[d.getDay()];
    if (iso === todayISO()) return `${m}月${day}日(${w})・今日`;
    if (iso === isoDate(dateFromToday(1))) return `${m}月${day}日(${w})・昨日`;
    return `${m}月${day}日(${w})`;
  }
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---- state ----
  const state = {
    records: [],
    goals: {},
    ui: {
      tab: 'home',
      addOpen: false,
      addMode: 'manual',
      formCategory: 'study',
      formTitle: '',
      formNote: '',
      formHours: 0,
      formMinutes: 30,
      timerRunning: false,
      timerSeconds: 0,
      historyFilter: 'all',
      statsPeriod: 'week',
      notifOn: true,
    },
  };
  let timerInterval = null;

  function persist() { saveState(state.records, state.goals); }

  // ---- derived values (computed fresh every render, never stored) ----
  function computeView() {
    const s = state;
    const records = s.records.map(r => ({
      ...r,
      badgeBg: CATS_BY_ID[r.category].fill,
      badgeFg: CATS_BY_ID[r.category].onFill,
      categoryLabel: CATS_BY_ID[r.category].label,
      durationLabel: fmtDuration(r.duration),
      dateLabel: labelForDate(r.date),
    }));

    const today = todayISO();
    const todayRecords = records.filter(r => r.date === today);
    const todayTotalMin = todayRecords.reduce((a, r) => a + r.duration, 0);

    const weekDates = new Set(Array.from({ length: 7 }, (_, i) => isoDate(dateFromToday(i))));
    const weekRecords = records.filter(r => weekDates.has(r.date));
    const weekTotalMin = weekRecords.reduce((a, r) => a + r.duration, 0);
    const weekCategoryCount = new Set(weekRecords.map(r => r.category)).size;

    const monthDates = new Set(Array.from({ length: 30 }, (_, i) => isoDate(dateFromToday(i))));
    const monthRecords = records.filter(r => monthDates.has(r.date));
    const monthTotalMin = monthRecords.reduce((a, r) => a + r.duration, 0);

    let streakDays = 0;
    const recordDateSet = new Set(records.map(r => r.date));
    for (let i = 0; i < 60; i++) {
      if (recordDateSet.has(isoDate(dateFromToday(i)))) streakDays++;
      else break;
    }

    const periodRecords = s.ui.statsPeriod === 'week' ? weekRecords : monthRecords;
    const periodTotalMin = periodRecords.reduce((a, r) => a + r.duration, 0);
    const byCat = {};
    periodRecords.forEach(r => { byCat[r.category] = (byCat[r.category] || 0) + r.duration; });
    const breakdownRaw = CATS.map(c => ({ ...c, total: byCat[c.id] || 0 })).filter(c => c.total > 0)
      .sort((a, b) => b.total - a.total);
    const maxTotal = Math.max(1, ...breakdownRaw.map(c => c.total));
    const statsBreakdown = breakdownRaw.map(c => ({
      ...c, durationLabel: fmtDuration(c.total), percent: Math.round((c.total / maxTotal) * 100),
    }));

    const heatmapDays = Array.from({ length: 35 }, (_, i) => {
      const offset = 34 - i;
      const iso = isoDate(dateFromToday(offset));
      const dayTotal = records.filter(r => r.date === iso).reduce((a, r) => a + r.duration, 0);
      let color = 'var(--color-neutral-800)';
      if (dayTotal >= 120) color = 'var(--color-accent-300)';
      else if (dayTotal >= 60) color = 'var(--color-accent-500)';
      else if (dayTotal >= 30) color = 'var(--color-accent-700)';
      else if (dayTotal > 0) color = 'var(--color-accent-800)';
      return { key: iso, color };
    });

    const recentRecords = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 4);

    const filteredRecords = s.ui.historyFilter === 'all' ? records : records.filter(r => r.category === s.ui.historyFilter);
    const groupMap = {};
    filteredRecords.forEach(r => { (groupMap[r.date] = groupMap[r.date] || []).push(r); });
    const historyGroups = Object.keys(groupMap).sort((a, b) => b.localeCompare(a))
      .map(date => ({ date, dateLabel: labelForDate(date), items: groupMap[date] }));

    const goalsWithProgress = CATS.filter(c => s.goals[c.id] != null).map(c => {
      const target = s.goals[c.id];
      const currentMin = weekRecords.filter(r => r.category === c.id).reduce((a, r) => a + r.duration, 0);
      const currentHours = Math.round((currentMin / 60) * 10) / 10;
      return { ...c, target, currentLabel: `${currentHours}h`, percent: Math.min(100, Math.round((currentHours / target) * 100)) };
    });

    const timerMin = Math.floor(s.ui.timerSeconds / 60), timerSec = s.ui.timerSeconds % 60;

    return {
      tab: s.ui.tab,
      showFab: s.ui.tab === 'home' || s.ui.tab === 'history',
      todayLabel: labelForDate(today).replace('・今日', ''),
      streakDays,
      todayTotalLabel: fmtDuration(todayTotalMin),
      todayBadges: todayRecords.map(r => ({ badgeBg: r.badgeBg, badgeFg: r.badgeFg, icon: CATS_BY_ID[r.category].icon, durationLabel: r.durationLabel })),
      weekTotalLabel: fmtDuration(weekTotalMin),
      weekCategoryCount,
      recentRecords,

      historyFilter: s.ui.historyFilter,
      historyGroups,

      statsPeriod: s.ui.statsPeriod,
      statsPeriodLabel: s.ui.statsPeriod === 'week' ? '今週' : '今月',
      statsTotalLabel: fmtDuration(periodTotalMin),
      statsBreakdown,
      heatmapDays,

      goalsWithProgress,

      lifetimeTotalLabel: fmtDuration(records.reduce((a, r) => a + r.duration, 0)),
      lifetimeCount: records.length,
      notifOn: s.ui.notifOn,

      addOpen: s.ui.addOpen,
      addMode: s.ui.addMode,
      formCategory: s.ui.formCategory,
      formTitle: s.ui.formTitle,
      formNote: s.ui.formNote,
      formHours: s.ui.formHours,
      formMinutes: s.ui.formMinutes,
      timerRunning: s.ui.timerRunning,
      timerLabel: `${String(timerMin).padStart(2, '0')}:${String(timerSec).padStart(2, '0')}`,
      canSaveTimer: s.ui.timerSeconds > 0 && !s.ui.timerRunning,
      timerMinutesLabel: fmtDuration(Math.round(s.ui.timerSeconds / 60)),
    };
  }

  // ---- render ----
  function badgeIcon(bg, fg, icon, cls) {
    return `<span class="badge-icon ${cls || ''}" style="background:${bg};color:${fg};">${icon}</span>`;
  }

  function renderTabBar(view) {
    const tabs = [
      { id: 'home', label: 'ホーム', icon: ICONS.home },
      { id: 'history', label: '記録', icon: ICONS.history },
      { id: 'stats', label: '統計', icon: ICONS.stats },
      { id: 'goals', label: '目標', icon: ICONS.goals },
      { id: 'profile', label: '設定', icon: ICONS.profile },
    ];
    return tabs.map(t => `
      <button class="tab-btn ${t.id === view.tab ? 'is-active' : ''}" data-action="tab" data-tab="${t.id}">
        <span class="tab-icon">${t.icon}</span>
        <span class="tab-label">${t.label}</span>
      </button>
    `).join('');
  }

  function renderHome(view) {
    const badges = view.todayBadges.length
      ? `<div class="today-badges">${view.todayBadges.map(b => `
          <div class="today-badge">
            ${badgeIcon(b.badgeBg, b.badgeFg, b.icon)}
            <span class="duration">${b.durationLabel}</span>
          </div>`).join('')}</div>`
      : `<div class="empty-note">まだ記録がありません</div>`;

    const recent = view.recentRecords.length
      ? view.recentRecords.map(r => `
        <div class="record-row">
          ${badgeIcon(r.badgeBg, r.badgeFg, CATS_BY_ID[r.category].icon)}
          <div class="record-info">
            <div class="record-title">${escapeHtml(r.title)}</div>
            <div class="record-meta">${r.categoryLabel} ・ ${r.dateLabel}${r.note ? ' ・ ' + escapeHtml(r.note) : ''}</div>
          </div>
          <div class="record-duration">${r.durationLabel}</div>
        </div>`).join('')
      : `<div class="empty-note">まだ記録がありません</div>`;

    return `
      <div class="home-header">
        <div>
          <div class="date-label">${view.todayLabel}</div>
          <h1>おかえりなさい</h1>
        </div>
        <div class="streak-pill">${ICON_FLAME}<span>${view.streakDays}日連続</span></div>
      </div>

      <div class="today-card">
        <div class="today-kicker">今日の記録</div>
        <div class="today-total">${view.todayTotalLabel}</div>
        ${badges}
      </div>

      <div class="stat-row">
        <div class="stat-card"><div class="stat-label">週合計</div><div class="stat-value">${view.weekTotalLabel}</div></div>
        <div class="stat-card"><div class="stat-label">継続日数</div><div class="stat-value">${view.streakDays}日</div></div>
        <div class="stat-card"><div class="stat-label">カテゴリ数</div><div class="stat-value">${view.weekCategoryCount}</div></div>
      </div>

      <div class="section-header">
        <h2>最近の記録</h2>
        <button class="ghost-link" data-action="go-history">すべて見る</button>
      </div>
      <div class="record-list">${recent}</div>
    `;
  }

  function renderHistory(view) {
    const filters = [{ id: 'all', label: 'すべて' }, ...CATS];
    const chips = filters.map(f => {
      const active = f.id === view.historyFilter;
      const own = f.id !== 'all';
      const bg = active ? (own ? f.fill : 'var(--color-accent-800)') : 'transparent';
      const color = active ? (own ? f.onFill : 'var(--color-accent-100)') : 'var(--color-neutral-400)';
      const border = active ? (own ? f.bar : 'var(--color-accent)') : 'var(--color-divider)';
      return `<button class="filter-chip ${active ? 'is-active' : ''}" data-action="set-history-filter" data-filter="${f.id}"
        style="background:${bg};color:${color};border-color:${border};">${f.label}</button>`;
    }).join('');

    const groups = view.historyGroups.length
      ? view.historyGroups.map(g => `
        <div class="date-group-label">${g.dateLabel}</div>
        <div class="record-list">
          ${g.items.map(r => `
            <div class="record-row record-row--history">
              ${badgeIcon(r.badgeBg, r.badgeFg, CATS_BY_ID[r.category].icon)}
              <div class="record-info">
                <div class="record-title">${escapeHtml(r.title)}</div>
                <div class="record-meta">${r.categoryLabel}${r.note ? ' ・ ' + escapeHtml(r.note) : ''}</div>
              </div>
              <div class="record-duration">${r.durationLabel}</div>
              <button class="record-delete" data-action="delete-record" data-id="${r.id}" aria-label="削除">${ICON_CLOSE_SM}</button>
            </div>`).join('')}
        </div>`).join('')
      : `<div class="empty-note" style="padding:20px 0;">該当する記録がありません</div>`;

    return `
      <h1 style="margin-bottom:16px;">記録一覧</h1>
      <div class="filter-row">${chips}</div>
      ${groups}
    `;
  }

  function renderStats(view) {
    const periods = [{ id: 'week', label: '週間' }, { id: 'month', label: '月間' }];
    const segButtons = periods.map(p => `
      <button class="segmented-btn ${p.id === view.statsPeriod ? 'is-active' : ''}" data-action="set-stats-period" data-period="${p.id}">${p.label}</button>
    `).join('');

    const breakdown = view.statsBreakdown.length
      ? view.statsBreakdown.map(c => `
        <div>
          <div class="breakdown-head">
            <span class="breakdown-cat">${badgeIcon(c.fill, c.onFill, c.icon)}${c.label}</span>
            <span class="breakdown-duration">${c.durationLabel}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="background:${c.bar};width:${c.percent}%;"></div></div>
        </div>`).join('')
      : `<div class="empty-note">まだ記録がありません</div>`;

    const heatCells = view.heatmapDays.map(d => `<div class="heatmap-cell" style="background:${d.color};"></div>`).join('');
    const weekdayCells = WEEKDAY_JA.map(w => `<div>${w}</div>`).join('');

    return `
      <h1 style="margin-bottom:16px;">統計</h1>
      <div class="segmented">${segButtons}</div>

      <div class="total-card">
        <div class="total-kicker">${view.statsPeriodLabel}の合計</div>
        <div class="total-value">${view.statsTotalLabel}</div>
      </div>

      <h2 class="subhead">カテゴリ別の内訳</h2>
      <div class="breakdown-list">${breakdown}</div>

      <div class="streak-card">
        ${ICON_FLAME_LG}
        <div>
          <div class="streak-card-value">${view.streakDays}日連続</div>
          <div class="streak-card-caption">毎日記録を続けています</div>
        </div>
      </div>

      <h2 class="subhead">継続カレンダー</h2>
      <div class="heatmap-weekdays">${weekdayCells}</div>
      <div class="heatmap-grid">${heatCells}</div>
    `;
  }

  function renderGoals(view) {
    const cards = view.goalsWithProgress.map(g => `
      <div class="goal-card">
        <div class="goal-head">
          <span class="goal-label">${badgeIcon(g.fill, g.onFill, g.icon)}${g.label}</span>
          <span class="goal-progress-text">${g.currentLabel} / 週 ${g.target}時間</span>
        </div>
        <div class="bar-track goal-track"><div class="bar-fill" style="background:${g.bar};width:${g.percent}%;"></div></div>
        <div class="goal-edit-row">
          <label>週の目標（時間）</label>
          <input class="input goal-input" type="number" min="1" max="40" value="${g.target}" data-action="set-goal-target" data-cat="${g.id}">
        </div>
      </div>`).join('');

    return `
      <h1 style="margin-bottom:6px;">目標設定</h1>
      <p class="goals-desc">週ごとの目標時間を設定して、進み具合を確認できます。</p>
      <div class="goals-list">${cards}</div>
    `;
  }

  function renderProfile(view) {
    return `
      <h1 style="margin-bottom:18px;">プロフィール</h1>
      <div class="profile-header">
        <div class="profile-avatar">${ICON_PROFILE_AVATAR}</div>
        <div>
          <div class="profile-name">ユーザー</div>
          <div class="profile-meta">個人利用</div>
        </div>
      </div>

      <div class="stat-row">
        <div class="stat-card"><div class="stat-label">総記録時間</div><div class="stat-value stat-value--sm">${view.lifetimeTotalLabel}</div></div>
        <div class="stat-card"><div class="stat-label">総記録数</div><div class="stat-value stat-value--sm">${view.lifetimeCount}件</div></div>
      </div>

      <div class="settings-list">
        <div class="settings-row">
          <span>通知</span>
          <button class="toggle ${view.notifOn ? 'is-on' : ''}" data-action="toggle-notif"><span class="knob"></span></button>
        </div>
        <div class="settings-row">
          <span>週の開始曜日</span>
          <span class="settings-value">月曜日</span>
        </div>
        <button class="settings-row is-actionable" data-action="export-data">
          <span>データをエクスポート</span>
          <span class="chevron">${ICON_CHEVRON}</span>
        </button>
      </div>
    `;
  }

  function renderSheet(view) {
    if (!view.addOpen) return '';
    const modes = [{ id: 'manual', label: '手動入力' }, { id: 'timer', label: 'タイマー' }];
    const modeButtons = modes.map(m => `
      <button class="segmented-btn ${m.id === view.addMode ? 'is-active' : ''}" data-action="set-add-mode" data-mode="${m.id}">${m.label}</button>
    `).join('');

    const catPills = CATS.map(c => {
      const active = c.id === view.formCategory;
      const bg = active ? c.fill : 'transparent';
      const color = active ? c.onFill : 'var(--color-neutral-400)';
      const border = active ? c.bar : 'var(--color-divider)';
      return `<button class="category-pill ${active ? 'is-active' : ''}" data-action="set-category" data-cat="${c.id}"
        style="background:${bg};color:${color};border-color:${border};">${badgeIcon(c.fill, c.onFill, c.icon)}${c.label}</button>`;
    }).join('');

    const body = view.addMode === 'manual' ? `
      <div class="manual-fields">
        <div class="field"><label>時間</label><input class="input" type="number" inputmode="numeric" min="0" max="12" value="${view.formHours}" data-action="update-hours"></div>
        <div class="field"><label>分</label><input class="input" type="number" inputmode="numeric" min="0" max="55" step="5" value="${view.formMinutes}" data-action="update-minutes"></div>
      </div>
      <button class="btn btn-primary btn-block" data-action="save-manual">保存する</button>
    ` : `
      <div class="timer-wrap">
        <div class="timer-display" id="timer-display">${view.timerLabel}</div>
        <button class="timer-toggle" data-action="toggle-timer">${view.timerRunning ? ICON_PAUSE : ICON_PLAY}</button>
      </div>
      ${view.canSaveTimer ? `<button class="btn btn-primary btn-block" data-action="save-timer">保存する（${view.timerMinutesLabel}）</button>` : ''}
    `;

    return `
      <div class="sheet-backdrop" data-action="close-add-backdrop">
        <div class="sheet" data-stop-close>
          <div class="sheet-header">
            <h2>記録を追加</h2>
            <button class="sheet-close" data-action="close-add">${ICON_CLOSE}</button>
          </div>
          <div class="segmented" style="display:flex;width:100%;">${modeButtons}</div>
          <div class="field-label-row">カテゴリ</div>
          <div class="category-picker">${catPills}</div>
          <div class="field" style="margin-bottom:12px;">
            <label>タイトル</label>
            <input class="input" type="text" placeholder="例：数学の問題集" value="${escapeHtml(view.formTitle)}" data-action="update-title">
          </div>
          <div class="field" style="margin-bottom:14px;">
            <label>メモ（任意）</label>
            <textarea class="input" placeholder="気づいたことなど" data-action="update-note">${escapeHtml(view.formNote)}</textarea>
          </div>
          ${body}
        </div>
      </div>
    `;
  }

  function render() {
    const view = computeView();
    const root = document.getElementById('app');
    const screenHtml = {
      home: renderHome, history: renderHistory, stats: renderStats, goals: renderGoals, profile: renderProfile,
    }[view.tab](view);

    const fabHtml = view.showFab ? `<button class="fab" data-action="open-add" aria-label="記録を追加">${ICON_PLUS}</button>` : '';

    root.innerHTML = `
      <div class="screen" id="screen">${screenHtml}</div>
      ${fabHtml}
      <div class="tab-bar">${renderTabBar(view)}</div>
      ${renderSheet(view)}
    `;
  }

  // ---- actions ----
  function resetForm() {
    state.ui.formTitle = '';
    state.ui.formNote = '';
    state.ui.formHours = 0;
    state.ui.formMinutes = 30;
    state.ui.timerRunning = false;
    state.ui.timerSeconds = 0;
  }

  function stopTimerInterval() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function startTimerInterval() {
    stopTimerInterval();
    timerInterval = setInterval(() => {
      state.ui.timerSeconds += 1;
      const el = document.getElementById('timer-display');
      if (el) {
        const m = Math.floor(state.ui.timerSeconds / 60), sec = state.ui.timerSeconds % 60;
        el.textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
      }
    }, 1000);
  }

  function addRecord(duration) {
    const cat = state.ui.formCategory;
    const title = state.ui.formTitle.trim() || CATS_BY_ID[cat].label + 'の記録';
    const rec = { id: Date.now(), category: cat, title, note: state.ui.formNote.trim(), duration: Math.max(1, duration), date: todayISO() };
    state.records = [rec, ...state.records];
    resetForm();
    state.ui.addOpen = false;
    stopTimerInterval();
    persist();
    render();
  }

  function exportData() {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), records: state.records, goals: state.goals }, null, 2);
    const filename = `activity-tracker-export-${todayISO()}.json`;
    try {
      const file = new File([payload], filename, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: '活動記録データ' }).catch(() => {});
        return;
      }
    } catch (e) { /* fall through to download */ }
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function handleAction(action, target) {
    switch (action) {
      case 'tab':
        state.ui.tab = target.dataset.tab;
        render();
        break;
      case 'go-history':
        state.ui.tab = 'history';
        render();
        break;
      case 'open-add':
        state.ui.addOpen = true;
        render();
        break;
      case 'close-add':
        state.ui.addOpen = false;
        state.ui.timerRunning = false;
        state.ui.timerSeconds = 0;
        stopTimerInterval();
        render();
        break;
      case 'set-add-mode':
        state.ui.addMode = target.dataset.mode;
        render();
        break;
      case 'set-category':
        state.ui.formCategory = target.dataset.cat;
        render();
        break;
      case 'set-history-filter':
        state.ui.historyFilter = target.dataset.filter;
        render();
        break;
      case 'set-stats-period':
        state.ui.statsPeriod = target.dataset.period;
        render();
        break;
      case 'toggle-notif':
        state.ui.notifOn = !state.ui.notifOn;
        render();
        break;
      case 'delete-record': {
        const id = Number(target.dataset.id);
        if (window.confirm('この記録を削除しますか？')) {
          state.records = state.records.filter(r => r.id !== id);
          persist();
          render();
        }
        break;
      }
      case 'toggle-timer':
        state.ui.timerRunning = !state.ui.timerRunning;
        if (state.ui.timerRunning) startTimerInterval(); else stopTimerInterval();
        render();
        break;
      case 'save-manual':
        addRecord(state.ui.formHours * 60 + state.ui.formMinutes);
        break;
      case 'save-timer':
        addRecord(Math.round(state.ui.timerSeconds / 60));
        break;
      case 'export-data':
        exportData();
        break;
      case 'set-goal-target': {
        const cat = target.dataset.cat;
        const v = Math.max(1, parseInt(target.value, 10) || 1);
        state.goals[cat] = v;
        persist();
        render();
        break;
      }
    }
  }

  function bindEvents() {
    const root = document.getElementById('app');

    root.addEventListener('click', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; // form fields only respond to input/change below

      // backdrop click-to-close: only when the click target IS the backdrop
      const backdrop = e.target.closest('[data-action="close-add-backdrop"]');
      if (backdrop && e.target === backdrop) {
        handleAction('close-add', backdrop);
        return;
      }
      const el = e.target.closest('[data-action]');
      if (!el || el.dataset.action === 'close-add-backdrop') return; // handled above, only on direct backdrop hits
      handleAction(el.dataset.action, el);
    });

    // quiet updates: keep state in sync without re-rendering (preserves focus/cursor)
    root.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.action === 'update-title') state.ui.formTitle = el.value;
      else if (el.dataset.action === 'update-note') state.ui.formNote = el.value;
      else if (el.dataset.action === 'update-hours') state.ui.formHours = Math.max(0, parseInt(el.value, 10) || 0);
      else if (el.dataset.action === 'update-minutes') state.ui.formMinutes = Math.max(0, parseInt(el.value, 10) || 0);
    });

    // goal target commits on change (blur/enter), not every keystroke
    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.dataset.action === 'set-goal-target') handleAction('set-goal-target', el);
    });
  }

  function init() {
    const loaded = loadState();
    state.records = loaded.records;
    state.goals = loaded.goals;
    bindEvents();
    render();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(err => console.error('SW registration failed', err));
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
