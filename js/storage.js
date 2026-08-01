// localStorage persistence for records and goals.

const STORAGE_KEY = 'activity-tracker:v1';

const DEFAULT_GOALS = { study: 10, exercise: 5, reading: 4 };

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { records: [], goals: { ...DEFAULT_GOALS } };
    const parsed = JSON.parse(raw);
    return {
      records: Array.isArray(parsed.records) ? parsed.records : [],
      goals: parsed.goals && typeof parsed.goals === 'object' ? parsed.goals : { ...DEFAULT_GOALS },
    };
  } catch (e) {
    console.error('Failed to load saved data, starting fresh.', e);
    return { records: [], goals: { ...DEFAULT_GOALS } };
  }
}

function saveState(records, goals) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ records, goals }));
  } catch (e) {
    console.error('Failed to save data.', e);
  }
}
