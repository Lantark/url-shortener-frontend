import { afterEach, expect, test, vi } from "vitest";
import { address, payload, request, load } from "./api";
afterEach(() => vi.unstubAllGlobals());
test("Адрес без схемы", () =>
  expect(address(" localhost:8000/ ")).toBe("http://localhost:8000"));
test("HTTPS", () =>
  expect(address("https://api.example.org/")).toBe("https://api.example.org"));
test.each([
  "",
  "ftp://test",
  "http://localhost:8000/docs",
  "http://a:b@host",
  "localhost:99999",
])("Ошибочный сервер %s", (v) => expect(() => address(v)).toThrow());
const url = "https://example.org/a?x=1#s";
test("Автогенерация", () =>
  expect(payload(url)).toEqual({ original_url: url }));
test("Свой код", () =>
  expect(payload(url, " Ab_2- ")).toEqual({
    original_url: url,
    custom_code: "Ab_2-",
  }));
test.each(["a b", "я", "a/b", "a".repeat(33)])("Ошибка кода %s", (v) =>
  expect(() => payload(url, v)).toThrow(),
);
test.each(["https:///x", "ftp://x", "http://", "https://x y"])(
  "Ошибка ссылки %s",
  (v) => expect(() => payload(v)).toThrow(),
);
test("Конфликт кодов", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 409 }));
  await expect(request("", "/")).rejects.toThrow("занят");
});
test("Удаление без тела ответа", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 204 }));
  expect(await request("", "/", "DELETE")).toBeUndefined();
});
test("Загрузка двух страниц", async () => {
  const rows = Array.from({ length: 101 }, (_, i) => ({
    short_code: String(i),
    clicks: 0,
    original_url: url,
  }));
  vi.stubGlobal("fetch", async (path) =>
    Response.json(
      path.endsWith("offset=100") ? rows.slice(100) : rows.slice(0, 100),
    ),
  );
  expect(await load("")).toEqual(rows);
});
