import { getSupabase } from './core/supabase.js';

const $ = selector => document.querySelector(selector);
const form = $('#auth-form');
const message = $('#auth-message');
const submit = $('#auth-submit');
const modeToggle = $('#auth-mode-toggle');
const title = $('#auth-title');
const subtitle = $('#auth-subtitle');
const legal = $('#auth-legal');
let mode = 'login';

function setMode(nextMode) {
  mode = nextMode;
  const registering = mode === 'signup';
  title.textContent = registering ? 'Создать аккаунт' : 'С возвращением!';
  subtitle.textContent = registering
    ? 'Создай аккаунт и сразу начни пользоваться StudyFlow.'
    : 'Войди, чтобы продолжить обучение.';
  submit.textContent = registering ? 'Создать аккаунт' : 'Войти в StudyFlow';
  modeToggle.textContent = registering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Создать';
  legal.textContent = registering
    ? 'Для входа без письма подтверждения владелец проекта должен отключить Confirm email в Supabase Auth.'
    : 'Доступ к учебным данным защищён твоим аккаунтом.';
  $('#auth-password').autocomplete = registering ? 'new-password' : 'current-password';
  message.textContent = '';
  message.className = 'auth-message';
}

modeToggle.addEventListener('click', () => setMode(mode === 'login' ? 'signup' : 'login'));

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
      throw new Error('Supabase ещё не настроен. Проверь URL и publishable key в assets/js/supabase-config.js.');
    }

    if (mode === 'signup') {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: new URL('./index.html', location.href).href }
      });
      if (error) throw error;

      if (data.session) {
        localStorage.setItem('studyflow.first-login-pending', 'true');
        location.href = './index.html';
        return;
      }

      message.textContent = 'Аккаунт создан, но Supabase ожидает подтверждение email. Чтобы входить сразу по паролю, отключи Confirm email в настройках Supabase Auth.';
      return;
    }

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    localStorage.setItem('studyflow.first-login-pending', 'true');
    location.href = './index.html';
  } catch (error) {
    message.textContent = error.message || 'Не удалось выполнить операцию. Проверь данные и настройки Supabase.';
  } finally {
    submit.disabled = false;
    submit.textContent = mode === 'signup' ? 'Создать аккаунт' : 'Войти в StudyFlow';
  }
});

(async () => {
  try {
    const client = await getSupabase();
    if (!client) return;
    const { data } = await client.auth.getSession();
    if (data.session) location.replace('./index.html');
  } catch {
    // Connection errors are shown after form submission.
  }
})();
