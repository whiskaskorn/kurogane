// Вход, выход и всё, что касается профиля целиком. Без сервера вход ненастоящий: запоминается только имя.
import { server } from './server.js';
import { api } from './api.js';
import { flush, forget, idle, changes } from './sync.js';
import { enter, leave, snapshot, guest, local, settings, voice } from './store.js';

// Открывает профиль. Если на устройстве остались записи гостя, переносит их туда и отвечает true
async function open(me) {
  enter(me);
  const library = guest.library();
  if (!library.length) return false;
  try {
    enter({ ...me, library: await api('POST', 'library/import', library) });
    guest.clear();
    return true;
  } catch {
    return false; // записи пока остаются в браузере, перенесём при следующем открытии
  }
}

// Спрашивает сервер, кто пришёл
export async function start() {
  const me = server && (await api('GET', 'me'));
  if (me) await open(me);
}
export async function signUp(name, email, password) {
  if (!server) return local.set('user', { name, turn: 0 });
  const me = await api('POST', 'auth/register', { name, email, password });
  const moved = await open(me);
  // Озвучка и настройки, выбранные до регистрации, остаются
  if (local.get('voice')) voice.set(local.get('voice'));
  for (const [k, v] of Object.entries(local.get('settings', {}))) settings.set(k, v);
  return moved;
}
export async function signIn(email, password) {
  if (!server) return local.set('user', { name: email.split('@')[0], turn: 0 });
  return open(await api('POST', 'auth/login', { email, password }));
}
export async function signOut() {
  if (!server) return local.set('user', null);
  await flush();
  await api('POST', 'auth/logout');
  close();
}
export const changePassword = (current, next) => api('PUT', 'me/password', { current, next });
export async function remove(password) {
  await api('POST', 'me/delete', { password });
  close();
}
export function close() {
  forget();
  leave();
}

// Пока вкладка спала, зритель мог смотреть с другого устройства. Отвечает true, если что-то поменялось
export async function refresh() {
  if (!server || !idle()) return false;
  const n = changes,
    was = snapshot(),
    me = await api('GET', 'me');
  if (n !== changes) return false; // пока шёл ответ, зритель что-то сменил: его слово свежее
  if (me) enter(me);
  else leave();
  return snapshot() !== was;
}
