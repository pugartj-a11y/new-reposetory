const KEY = 'studyflow.v1';

const initial = {
  preferences: {
    language: 'en',
    theme: 'dark',
    adaptability: {
      enabled: false,
      colors: { background: '#0b0d16', surface: '#111522', accent: '#8067f6', text: '#eef0f7' }
    },
    profile: { name: 'Alex Morgan', email: 'alex@example.com' }
  },
  streak: 4,
  tasks: [
    { id: 'a', title: 'Finish algebra exercises 4–8', subject: 'Mathematics', due: 'Today · 16:00', done: false },
    { id: 'b', title: 'Read chapter 3 and make notes', subject: 'History', due: 'Today · 18:30', done: false },
    { id: 'c', title: 'Review biology flashcards', subject: 'Biology', due: 'Tomorrow', done: true }
  ],
  subjects: [
    { id: '1', name: 'Mathematics', description: 'Algebra · Geometry', progress: 72, color: '#8a72ff' },
    { id: '2', name: 'Physics', description: 'Mechanics · Energy', progress: 48, color: '#55d6c7' },
    { id: '3', name: 'History', description: 'Modern Europe', progress: 86, color: '#f0a85d' },
    { id: '4', name: 'English', description: 'Writing · Grammar', progress: 64, color: '#5ac99b' }
  ],
  cards: [
    { id: '1', question: 'What is the powerhouse of the cell?', answer: 'The mitochondrion.', flipped: false },
    { id: '2', question: 'What is Newton’s second law?', answer: 'Force equals mass times acceleration (F = ma).', flipped: false }
  ],
  notes: [
    { id: '1', title: 'Study strategy', body: 'Use active recall and short focused sessions. Review difficult topics after one day, then one week.' }
  ]
};

function cloneInitial() {
  return structuredClone(initial);
}

function mergeState(value) {
  const base = cloneInitial();
  const saved = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  Object.assign(state, base, saved);
  state.preferences = {
    ...base.preferences,
    ...(saved.preferences || {}),
    profile: { ...base.preferences.profile, ...(saved.preferences?.profile || {}) },
    adaptability: {
      ...base.preferences.adaptability,
      ...(saved.preferences?.adaptability || {}),
      colors: {
        ...base.preferences.adaptability.colors,
        ...(saved.preferences?.adaptability?.colors || {})
      }
    }
  };
  for (const key of ['tasks', 'subjects', 'cards', 'notes']) {
    if (!Array.isArray(state[key])) state[key] = base[key];
  }
}

function readCache(userId) {
  try {
    const value = JSON.parse(localStorage.getItem(`${KEY}.${userId}`) || 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function writeCache() {
  if (!userId) return;
  try {
    localStorage.setItem(`${KEY}.${userId}`, JSON.stringify(state));
  } catch (error) {
    console.warn('StudyFlow local cache could not be updated:', error);
  }
}

export const state = cloneInitial();
let cloudClient = null;
let userId = null;
let cloudReady = false;
let saveTimer = null;

async function persistCloud() {
  if (!cloudReady || !cloudClient || !userId) return;
  const { error } = await cloudClient
    .from('studyflow_data')
    .upsert({ user_id: userId, data: state }, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function connectStore(client) {
  const { data: userResult, error: userError } = await client.auth.getUser();
  if (userError) throw userError;
  const user = userResult?.user;
  if (!user) throw new Error('Для загрузки учебных данных необходимо войти в аккаунт.');

  cloudClient = client;
  userId = user.id;
  cloudReady = false;

  const { data, error } = await client
    .from('studyflow_data')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;

  const saved = data?.data || readCache(userId) || cloneInitial();
  mergeState(saved);

  const displayName = user.user_metadata?.display_name;
  if (displayName && (!state.preferences.profile.name || state.preferences.profile.name === 'Alex Morgan')) {
    state.preferences.profile.name = displayName;
  }
  if (user.email) state.preferences.profile.email = user.email;

  cloudReady = true;
  writeCache();
  if (!data) await persistCloud();
}

export function save() {
  writeCache();
  if (!cloudReady) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistCloud().catch(error => {
      console.error('StudyFlow cloud save failed:', error);
    });
  }, 350);
}
