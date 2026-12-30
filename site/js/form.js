// Поля форм: подпись, подсказка под полем и ошибка на её месте
import { t } from './i18n.js';
import { $, esc } from './ui.js';

export const field = (k, type, autocomplete, { label = t(k), value = '', hint = '' } = {}) =>
  `<label for="f-${k}">${label}</label><input id="f-${k}" name="${k}" type="${type}" autocomplete="${autocomplete}" value="${esc(value || '')}" aria-describedby="e-${k}"><p class="err" id="e-${k}" data-hint="${esc(hint)}">${esc(hint)}</p>`;

// Почему сервер не ответил как надо, словами
export const failure = (e) => t(e.status === 429 ? 'errMany' : e.temporary ? 'errNet' : 'errOther');

// Пишет причины под полями: [[поле, текст]]. Первое поле с ошибкой получает фокус
export function complain(errors) {
  for (const [k, text] of errors) {
    const p = $('e-' + k);
    p.textContent = text;
    p.classList.add('bad');
    $('f-' + k).setAttribute('aria-invalid', 'true');
  }
  $('f-' + errors[0][0]).focus();
}
// Поле правят: ошибка больше не нужна, возвращается подсказка
export function calm(input) {
  const p = $('e-' + input.name);
  if (!p) return;
  p.textContent = p.dataset.hint;
  p.classList.remove('bad');
  input.removeAttribute('aria-invalid');
}

// Отправляет форму. Пока сервер думает, вторая отправка невозможна.
// explain(ошибка) отвечает списком [[поле, текст]] или ничем, тогда причина пишется над кнопкой
export async function submit(form, send, explain) {
  const button = form.querySelector('.btn'),
    whole = form.querySelector('.whole');
  if (button.disabled) return;
  button.disabled = true;
  whole.textContent = '';
  try {
    await send();
  } catch (e) {
    const errors = explain(e);
    if (errors?.length) complain(errors);
    else whole.textContent = failure(e);
  }
  button.disabled = false;
}
