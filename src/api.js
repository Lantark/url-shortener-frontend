export const key = "lr7.server";
export function address(raw) {
  const input = raw.trim();
  let url;
  try {
    url = new URL(input.includes("://") ? input : "http://" + input);
  } catch {
    throw Error("Введите адрес сервера, например localhost:8000");
  }
  if (
    !input ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    /[\s\\]/.test(input)
  )
    throw Error("Нужен адрес HTTP или HTTPS без пути и параметров");
  return url.origin;
}
export function payload(raw, code = "") {
  const original_url = raw.trim(),
    custom_code = code.trim();
  try {
    if (
      !/^https?:\/\/[^/?#]/i.test(original_url) ||
      /[\s\\]/.test(original_url) ||
      !new URL(original_url).hostname
    )
      throw Error();
  } catch {
    throw Error("Укажите полный адрес с http:// или https://");
  }
  if (custom_code && !/^[a-z0-9_-]{1,32}$/i.test(custom_code))
    throw Error(
      "Код должен содержать до 32 латинских букв, цифр, дефисов или подчёркиваний",
    );
  return custom_code ? { original_url, custom_code } : { original_url };
}
export async function request(base, path, method = "GET", data) {
  let r;
  try {
    r = await fetch(base + path, {
      method,
      signal: AbortSignal.timeout(10000),
      redirect: "error",
      ...(data
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : {}),
    });
  } catch {
    throw Error(
      "Сервер недоступен. Проверьте адрес, запуск контейнера и разрешения браузера.",
    );
  }
  if (!r.ok)
    throw Error(
      {
        404: "Ссылка или маршрут не найдены",
        409: "Этот код уже занят",
        422: "Проверьте адрес и код",
        503: "Не удалось подобрать код. Повторите попытку.",
      }[r.status] || "Ошибка HTTP " + r.status,
    );
  if (r.status === 204) return;
  return r.json().catch(() => {
    throw Error("Сервер вернул неверный формат данных");
  });
}
export async function load(base) {
  const all = [];
  for (let offset = 0; ; offset += 100) {
    const rows = await request(base, "/api/links?limit=100&offset=" + offset);
    if (
      !Array.isArray(rows) ||
      rows.some(
        (x) =>
          !x ||
          typeof x.original_url !== "string" ||
          typeof x.short_code !== "string" ||
          !/^[a-zA-Z0-9_-]{1,32}$/.test(x.short_code) ||
          !Number.isInteger(x.clicks),
      )
    )
      throw Error("Неверный формат списка ссылок");
    all.push(...rows);
    if (rows.length < 100) return all;
    if (
      rows.length > 100 ||
      (offset > 0 && rows[0].short_code === all[offset - 100]?.short_code)
    )
      throw Error("Ошибка разбивки на страницы");
  }
}
