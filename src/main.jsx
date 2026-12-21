import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Link2,
  ArrowRight,
  Settings2,
  RefreshCw,
  Copy,
  Trash2,
  MousePointerClick,
  ExternalLink,
  Plus,
  Server,
  Search,
  Check,
  ChartNoAxesColumn,
} from "lucide-react";
import { key, address, payload, request, load } from "./api";
import "./style.css";

function saved() {
  try {
    return address(localStorage.getItem(key) || "");
  } catch {
    return "";
  }
}
function date(value) {
  return value ? new Date(value).toLocaleString("ru-RU") : "Переходов пока нет";
}
function App() {
  const [base, setBase] = useState(saved),
    [host, setHost] = useState(base || "http://127.0.0.1:8001");
  const [editing, edit] = useState(!base),
    [rows, setRows] = useState([]),
    [busy, wait] = useState(false);
  const [url, setUrl] = useState(""),
    [code, setCode] = useState(""),
    [filter, search] = useState("");
  const [error, fail] = useState(""),
    [info, notify] = useState(""),
    [detail, show] = useState(null);
  async function run(fn) {
    if (busy) return;
    wait(true);
    fail("");
    notify("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  async function connect(raw) {
    const next = address(raw);
    const health = await request(next, "/health");
    if (health?.status !== "ok") throw Error("Проверьте адрес сервера");
    const list = await load(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      notify("Адрес действует до перезагрузки. Браузер запретил сохранение.");
    }
    setBase(next);
    setHost(next);
    setRows(list);
    show(null);
    edit(false);
    search("");
  }
  useEffect(() => {
    if (base)
      run(async () => {
        try {
          await connect(base);
        } catch (e) {
          setBase("");
          edit(true);
          throw e;
        }
      });
  }, []);
  function submit(e) {
    e.preventDefault();
    if (editing) return run(() => connect(host));
    run(async () => {
      const item = await request(
        base,
        "/api/links",
        "POST",
        payload(url, code),
      );
      if (
        !item ||
        typeof item.short_code !== "string" ||
        !/^[a-z0-9_-]{1,32}$/i.test(item.short_code) ||
        typeof item.original_url !== "string"
      )
        throw Error("Не удалось прочитать новую ссылку");
      setRows([item, ...rows.filter((x) => x.short_code !== item.short_code)]);
      setUrl("");
      setCode("");
      search("");
      show(null);
      notify("Готово! Новая ссылка вверху списка.");
    });
  }
  const visible = rows.filter((x) =>
    (x.short_code + " " + x.original_url)
      .toLowerCase()
      .includes(filter.toLowerCase().trim()),
  );
  return (
    <>
      <header>
        <div className="wrap between">
          <strong className="brand">
            <b>
              <Link2 size={25} />
            </b>
            Короче
          </strong>
          <button
            disabled={busy}
            className="server"
            onClick={() => {
              setHost(base || host);
              edit(true);
              fail("");
              notify("");
            }}
          >
            <i className={base ? "on" : ""} />
            {base || "Настройки сервера"}
            <Settings2 size={17} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <div className="art">
            <Link2 size={164} strokeWidth={2.8} />
            <Plus size={30} />
            <Plus size={19} />
          </div>
          <h1>
            Длинная ссылка?
            <br />
            Сделаем короче.
          </h1>
          <p>Создавайте короткие адреса и следите за переходами.</p>
        </section>
        <form onSubmit={submit}>
          {editing ? (
            <>
              <label htmlFor="host">Адрес сервера</label>
              <div className="line">
                <div className="field">
                  <Server />
                  <input
                    id="host"
                    required
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="localhost:8000"
                  />
                </div>
                <button className="primary" disabled={busy}>
                  Подключиться <ArrowRight />
                </button>
                {base && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      edit(false);
                      fail("");
                    }}
                  >
                    Отмена
                  </button>
                )}
              </div>
              <small>
                Укажите адрес API без /docs. Сохраним его в этом браузере.
              </small>
            </>
          ) : (
            <>
              <label htmlFor="url">Исходная ссылка</label>
              <div className="line">
                <div className="field">
                  <Link2 />
                  <input
                    required
                    id="url"
                    placeholder="https://example.org/long-link"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                </div>
                <input
                  className="code"
                  aria-label="Свой код"
                  maxLength={32}
                  placeholder="Свой код (необязательно)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <button className="primary" disabled={busy}>
                  Сократить <ArrowRight />
                </button>
              </div>
            </>
          )}
        </form>
        <div role="status" className={error ? "error" : "info"}>
          {error || (busy ? "Выполняем запрос…" : info)}
        </div>
        <div className="between tools">
          <h2>
            Ссылки <span>{rows.length}</span>
          </h2>
          {base && (
            <div className="line">
              <div className="field">
                <Search />
                <input
                  aria-label="Поиск"
                  placeholder="Поиск по ссылкам"
                  value={filter}
                  onChange={(e) => search(e.target.value)}
                />
              </div>
              <button
                title="Обновить"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    setRows(await load(base));
                    show(null);
                    notify("Статистика обновлена");
                  })
                }
              >
                <RefreshCw />
              </button>
            </div>
          )}
        </div>
        <section className="list">
          {!visible.length && (
            <div className="empty">
              <ChartNoAxesColumn size={36} />
              <h3>
                {!base
                  ? "Подключите сервер"
                  : filter
                    ? "Совпадений нет"
                    : "Здесь появятся ваши ссылки"}
              </h3>
              <p>
                {!base
                  ? "После подключения вы увидите ссылки и статистику."
                  : filter
                    ? "Попробуйте другой запрос."
                    : "Вставьте длинный адрес в форму выше."}
              </p>
            </div>
          )}
          {visible.map((x) => {
            const id = x.short_code,
              short = base + "/r/" + id,
              path = "/api/links/" + id;
            return (
              <article key={id}>
                <div className="row">
                  <div className="text">
                    <a target="_blank" rel="noreferrer" href={short}>
                      {short} <ExternalLink size={14} />
                    </a>
                    <small title={x.original_url}>{x.original_url}</small>
                  </div>
                  <div className="line">
                    <button
                      title="Статистика"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          if (detail?.short_code === id) return show(null);
                          const data = await request(base, path);
                          if (
                            data?.short_code !== id ||
                            !Number.isInteger(data.clicks)
                          )
                            throw Error("Не удалось получить статистику");
                          show(data);
                          setRows(
                            rows.map((y) =>
                              y.short_code === id
                                ? { ...y, clicks: data.clicks }
                                : y,
                            ),
                          );
                        })
                      }
                    >
                      <MousePointerClick />
                      {x.clicks}
                    </button>
                    <button
                      disabled={busy}
                      title="Скопировать"
                      onClick={() =>
                        run(async () => {
                          try {
                            await navigator.clipboard.writeText(short);
                            notify("Ссылка скопирована");
                          } catch {
                            window.prompt("Скопируйте ссылку вручную", short);
                          }
                        })
                      }
                    >
                      {info === "Ссылка скопирована" && rows.length === 1 ? (
                        <Check />
                      ) : (
                        <Copy />
                      )}
                    </button>
                    <button
                      className="delete"
                      title="Удалить"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm("Удалить ссылку /r/" + id + "?"))
                          run(async () => {
                            await request(base, path, "DELETE");
                            setRows(rows.filter((y) => y.short_code !== id));
                            show(null);
                            notify("Ссылка удалена");
                          });
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
                {detail?.short_code === id && (
                  <div className="detail">
                    Создана {date(x.created_at)} · Переходов {x.clicks} ·
                    Последний переход — {date(detail.last_accessed_at)}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
