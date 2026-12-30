// Очередь перемен на сервер. Уходят по одной и по порядку, свежее значение вытесняет старое с тем же ключом.
import { api, on } from './api.js';

const RETRY = 15000;
const queue = new Map();
let timer = null,
  running = null,
  failing = false;
export let changes = 0; // сколько перемен было всего: по нему видно, менялось ли что-то за время запроса

// wait: сколько можно подождать. Плеер сообщает о себе каждые две секунды, столько запросов не нужно
export function save(key, path, body, wait = 0) {
  changes++;
  queue.delete(key); // новое значение встаёт в конец
  queue.set(key, { path, body });
  if (!wait) flush();
  else timer ??= setTimeout(flush, wait);
}
export const idle = () => !queue.size && !running;
export const flush = () => (running ??= drain().finally(() => (running = null)));
async function drain() {
  clearTimeout(timer);
  timer = null;
  while (queue.size) {
    const [key, change] = queue.entries().next().value;
    try {
      await api('PUT', change.path, change.body);
      failing = false;
    } catch (e) {
      if (e.temporary) {
        if (!failing) on.notSaved();
        failing = true;
        timer = setTimeout(flush, RETRY);
        return;
      }
      // Остальное повторять бесполезно: сервер ответил и отказал
    }
    if (queue.get(key) === change) queue.delete(key); // за время запроса значение могло смениться
  }
}
// Страницу закрывают: ждать очереди некогда, отправляем всё сразу. keepalive не даёт браузеру оборвать запрос
export function flushNow() {
  for (const { path, body } of queue.values()) api('PUT', path, body, { keepalive: true }).catch(() => {});
}
export function forget() {
  queue.clear();
  clearTimeout(timer);
  timer = null;
  failing = false;
}
addEventListener('online', () => queue.size && flush());
