import { getSupabase } from './core/supabase.js';

const $ = selector => document.querySelector(selector);
const form = $('#auth-form');
const message = $('#auth-message');
const submit = $('#auth-submit');

form.addEventListener('submit', async event => {
  event.preventDefault();
  message.className = 'auth-message';
  message.textContent = '';

  const email = $('#auth-email').value.trim();
  const password = $('#auth-password').value;

  submit.disabled = true;
  submit.textContent = 'Подключение…';

  try {
    const client = await getSupabase();
    if (!client) {
      throw new Error('Supabase ещё не настроен. Сначала добавь Project URL и publishable key в assets/js/supabase-config.js.');
    }

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;

    localStorage.setItem('studyflow.first-login-pending', 'true');
    location.href = './index.html';
  } catch (error) {
    message.textContent = error.message || 'Не удалось выполнить вход. Проверь данные и настройки Supabase.';
  } finally {
    submit.disabled = false;
    submit.textContent = 'Войти в StudyFlow';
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
