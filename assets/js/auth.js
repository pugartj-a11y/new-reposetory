import { getSupabase } from './core/supabase.js';

let mode = 'login';
const $ = selector => document.querySelector(selector);
const form = $('#auth-form');
const message = $('#auth-message');
const nameWrap = $('#name-wrap');
const submit = $('#auth-submit');

function setMode(next) {
  mode = next;
  document.querySelectorAll('[data-tab]').forEach(button => {
    button.classList.toggle('active', button.dataset.tab === mode);
  });
  $('#auth-title').textContent = mode === 'login' ? 'С возвращением!' : 'Создай аккаунт';
  $('#auth-subtitle').textContent = mode === 'login'
    ? 'Войди, чтобы продолжить обучение.'
    : 'Зарегистрируйся, чтобы сохранять свой прогресс.';
  nameWrap.hidden = mode === 'login';
  $('#auth-password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  submit.textContent = mode === 'login' ? 'Войти в StudyFlow' : 'Создать аккаунт';
  message.textContent = '';
  message.className = 'auth-message';
}

document.querySelectorAll('[data-tab]').forEach(button => {
  button.addEventListener('click', () => setMode(button.dataset.tab));
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  message.className = 'auth-message';
  message.textContent = '';

  const email = $('#auth-email').value.trim();
  const password = $('#auth-password').value;
  const name = $('#auth-name').value.trim();

  if (mode === 'register' && !name) {
    message.textContent = 'Укажи имя.';
    return;
  }

  submit.disabled = true;
  submit.textContent = 'Подключение…';

  try {
    const client = await getSupabase();
    if (!client) {
      throw new Error('Supabase ещё не настроен. Сначала добавь Project URL и publishable key в assets/js/supabase-config.js.');
    }

    const result = mode === 'register'
      ? await client.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: new URL('./index.html', window.location.href).href } })
      : await client.auth.signInWithPassword({ email, password });

    if (result.error) throw result.error;

    if (mode === 'register' && !result.data.session) {
      message.className = 'auth-message success';
      message.textContent = 'Аккаунт создан. Проверь почту и подтверди адрес, затем войди.';
      return;
    }

    localStorage.setItem('studyflow.first-login-pending', 'true');
    location.href = './index.html';
  } catch (error) {
    message.textContent = error.message || 'Не удалось выполнить вход. Проверь данные и настройки Supabase.';
  } finally {
    submit.disabled = false;
    submit.textContent = mode === 'login' ? 'Войти в StudyFlow' : 'Создать аккаунт';
  }
});

(async () => {
  try {
    const client = await getSupabase();
    if (!client) return;
    const { data } = await client.auth.getSession();
    if (data.session) location.replace('./index.html');
  } catch {
    // The form will display connection errors when the user submits it.
  }
})();

setMode('login');
