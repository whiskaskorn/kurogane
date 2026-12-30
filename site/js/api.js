// Запросы к серверу
export class ApiError extends Error {
  // status 0: до сервера не достучались. errors: { поле: [причины] }
  constructor(status, errors = {}) {
    super(`Ответ сервера: ${status}`);
    this.status = status;
    this.errors = errors;
  }
  // Связь пропала или сервер перезапускается: стоит повторить позже
  get temporary() {
    return !this.status || this.status >= 500;
  }
}

// О чём нужно сразу сказать зрителю, где бы это ни случилось. Что именно сделать, решает app.js
export const on = { signedOut() {}, notSaved() {} };

const reach = (path, options) =>
  fetch(path, options).catch(() => {
    throw new ApiError(0);
  });
// Файл или ответ, который просто читают
export async function get(path) {
  const r = await reach(path);
  if (!r.ok) throw new ApiError(r.status);
  return r.json();
}
export async function api(method, path, body, options) {
  const r = await reach('api/' + path, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    ...options,
  });
  if (r.ok) return r.status === 204 ? null : r.json();
  // При входе 401 значит неверный пароль, в остальных случаях сервер перестал узнавать вошедшего
  if (r.status === 401 && path !== 'auth/login') on.signedOut();
  throw new ApiError(r.status, (await r.json().catch(() => null))?.errors);
}
