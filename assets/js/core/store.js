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
  // Validate persisted preferences before they reach DOM styles or locale lookups.
  if (!['en', 'ru', 'de'].includes(state.preferences.language)) state.preferences.language = base.preferences.language;
  if (!['dark', 'light'].includes(state.preferences.theme)) state.preferences.theme = base.preferences.theme;
  state.preferences.adaptability.enabled = state.preferences.adaptability.enabled === true;
  for (const key of ['background', 'surface', 'accent', 'text']) {
    const color = state.preferences.adaptability.colors[key];
    if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) {
      state.preferences.adaptability.colors[key] = base.preferences.adaptability.colors[key];
    }
  }
  state.preferences.profile.name = String(state.preferences.profile.name ?? base.preferences.profile.name).slice(0, 48);
  state.preferences.profile.email = String(state.preferences.profile.email ?? base.preferences.profile.email).slice(0, 120);
  for (const key of ['tasks', 'subjects', 'cards', 'notes']) {
    if (!Array.isArray(state[key])) state[key] = base[key];
    else state[key] = state[key].filter(item => item && typeof item === 'object' && !Array.isArray(item));
  }
}

function readCache(id) {
  try {
    const value = JSON.parse(localStorage.getItem(`${KEY}.${id}`) || 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    // Accept the original cache format as well as the timestamped format.
    if (value.state && typeof value.state === 'object' && !Array.isArray(value.state)) {
      return { data: value.state, updatedAt: Number(value.updatedAt) || 0, dirty: value.dirty === true };
    }
    return { data: value, updatedAt: 0, dirty: false };
  } catch {
    return null;
  }
}

function writeCache(dirty = true) {
  if (!userId) return;
  try {
    localStorage.setItem(`${KEY}.${userId}`, JSON.stringify({
      state,
      updatedAt: Date.now(),
      dirty
    }));
  } catch (error) {
    console.warn('StudyFlow local cache could not be updated:', error);
  }
}

export const state = cloneInitial();
let cloudClient = null;
let userId = null;
let cloudReady = false;
let saveTimer = null;
let saveQueue = Promise.resolve();
let saveVersion = 0;

async function persistCloud(snapshot, version) {
  if (!cloudReady || !cloudClient || !userId) return;
  const payload = structuredClone(snapshot);
  const client = cloudClient;
  const ownerId = userId;

  // Serialize writes so a slower, older request cannot overwrite a newer state.
  const operation = saveQueue.catch(() => {}).then(async () => {
    if (!cloudReady || cloudClient !== client || userId !== ownerId) return;
    const { error } = await client
      .from('studyflow_data')
      .upsert({ user_id: ownerId, data: payload }, { onConflict: 'user_id' });
    if (error) throw error;
  });
  saveQueue = operation;
  await operation;
  if (version === saveVersion && cloudClient === client && userId === ownerId) {
    writeCache(false);
  }
  return version;
}

export async function connectStore(client) {
  clearTimeout(saveTimer);
  cloudReady = false;
  saveQueue = Promise.resolve();

  // getSession reads the locally persisted session and keeps the app usable
  // when the browser is temporarily offline. RLS still enforces access on the server.
  const { data: sessionResult, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionResult?.session?.user;
  if (!user) throw new Error('Для загрузки учебных данных необходимо войти в аккаунт.');

  cloudClient = client;
  userId = user.id;
  const cached = readCache(userId);

  let data = null;
  try {
    const result = await client.from('studyflow_data')
      .select('data, updated_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (result.error) throw result.error;
    data = result.data;
  } catch (error) {
    // Keep the app usable from its per-user cache when the network is unavailable.
    console.warn('StudyFlow cloud data could not be loaded; using the local cache:', error);
    mergeState(cached?.data || cloneInitial());
    if (user.email) state.preferences.profile.email = user.email;
    cloudReady = false;
    return;
  }

  // Compare local cache time with the server's updated_at timestamp.
  // A dirty flag alone is insufficient: an old offline cache must not replace
  // a newer cloud snapshot after reconnecting.
  const cacheUpdatedAt = Number(cached?.updatedAt) || 0;
  const cloudUpdatedAt = data?.updated_at ? (Date.parse(data.updated_at) || 0) : 0;
  const cacheIsNewer = cached?.dirty === true && (!data || cacheUpdatedAt > cloudUpdatedAt);
  const selected = cacheIsNewer ? cached.data : (data?.data || cached?.data || cloneInitial());
  mergeState(selected);

  const displayName = user.user_metadata?.display_name;
  if (displayName && (!state.preferences.profile.name || state.preferences.profile.name === 'Alex Morgan')) {
    state.preferences.profile.name = displayName;
  }
  if (user.email) state.preferences.profile.email = user.email;

  cloudReady = true;
  saveVersion = 0;
  writeCache(cacheIsNewer);
  if (!data || cacheIsNewer) {
    try {
      await persistCloud(state, ++saveVersion);
    } catch (error) {
      // Keep local data and let the next online reconnect retry the cloud write.
      console.warn('StudyFlow initial cloud save failed; changes remain cached:', error);
      writeCache(true);
    }
  }
}

export function save() {
  writeCache();
  if (!cloudReady) return;
  clearTimeout(saveTimer);
  const version = ++saveVersion;
  const snapshot = structuredClone(state);
  saveTimer = setTimeout(() => {
    persistCloud(snapshot, version).catch(error => {
      console.error('StudyFlow cloud save failed:', error);
    });
  }, 350);
}
