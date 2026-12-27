import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { Chess } from "chess.js";
import { ChessBoard } from "./ChessBoard";
import {
  API_URL,
  apiRequest,
  errorMessage,
  type AccessToken,
  type AdminGamesPage,
  type Game,
  type ActiveGame,
  type GameDetail,
  type LeaderboardPage,
  type Profile,
} from "./api";
import "./App.css";


const STATUS_LABELS: Record<string, string> = {
  WAITING: "Очікування",
  ACTIVE: "Триває",
  FINISHED: "Завершено",
  CANCELLED: "Скасовано",
};

const RESULT_LABELS: Record<string, string> = {
  WHITE_WIN: "Перемога білих",
  BLACK_WIN: "Перемога чорних",
  DRAW: "Нічия",
};

const STATUS_ORDER = ["WAITING", "ACTIVE", "FINISHED", "CANCELLED"];

/** Не дає застарілій HTTP-відповіді перезаписати новіший стан із WebSocket. */
function newerGame(prev: ActiveGame | null, next: ActiveGame): ActiveGame {
  if (!prev || prev.id !== next.id) return next;
  const byStatus =
    STATUS_ORDER.indexOf(next.status) - STATUS_ORDER.indexOf(prev.status);
  if (byStatus !== 0) return byStatus > 0 ? next : prev;
  return next.version >= prev.version ? next : prev;
}

type Tab = "lobby" | "game" | "leaderboard" | "profile" | "admin";

export function App() {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token"),
  );
  const [user, setUser] = useState<Profile | null>(null);
  const [tab, setTab] = useState<Tab>("lobby");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);


  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");


  const [waitingGames, setWaitingGames] = useState<Game[]>([]);
  const [activeGame, setActiveGame] = useState<ActiveGame | null>(null);
  const socketRef = useRef<Socket | null>(null);


  const [leaderboard, setLeaderboard] = useState<LeaderboardPage>({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [adminStatus, setAdminStatus] = useState("");
  const [adminGames, setAdminGames] = useState<AdminGamesPage>({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });

  useEffect(() => {
    if (!token) return;
    apiRequest<Profile>("/users/me")
      .then((me) => setUser(me))
      .catch(() => logout());
  }, [token]);

  useEffect(() => {
    if (!token) return;
    if (tab === "lobby") loadWaiting();
    if (tab === "leaderboard") loadLeaderboard(1);
    if (tab === "profile") loadProfile();
    if (tab === "admin") loadAdminGames(1);
  }, [tab, token]);

  useEffect(() => {
    if (!token || !activeGame?.id) return;

    const socket = io(API_URL, {
      auth: { token },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("joinGame", { gameId: activeGame.id });
    });

    // Кімнату підключено: дочитуємо стан, що міг змінитися до підписки
    socket.on("joinedGame", () => {
      void refreshGame(activeGame.id);
    });

    socket.on("gameStarted", (game: ActiveGame) => {
      setActiveGame((prev) => newerGame(prev, game));
    });

    socket.on("moveMade", (payload: { game?: ActiveGame }) => {
      if (payload.game) {
        setActiveGame(payload.game);
      }
    });

    socket.on("gameFinished", (game: ActiveGame) => {
      setActiveGame(game);
      loadProfile();
    });

    socket.on("exception", (err: { message?: string }) => {
      setError(errorMessage(err, "Не вдалося виконати хід"));
    });

    return () => {
      socket.disconnect();
    };
  }, [activeGame?.id, token]);

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setActiveGame(null);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (isRegister) {
        await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({ email, username, password }),
        });
      }
      const res = await apiRequest<AccessToken>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("token", res.accessToken);
      setToken(res.accessToken);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  async function loadWaiting() {
    setLoading(true);
    try {
      const list = await apiRequest<Game[]>("/games/waiting");
      setWaitingGames(list);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadProfile() {
    const me = await apiRequest<Profile>("/users/me");
    setUser(me);
  }

  async function loadLeaderboard(page: number, query: string = search) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (query.trim()) params.set("search", query.trim());
      const data = await apiRequest<LeaderboardPage>(
        `/users/leaderboard?${params.toString()}`,
      );
      setLeaderboard(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadAdminGames(page: number, status: string = adminStatus) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status) params.set("status", status);
      const data = await apiRequest<AdminGamesPage>(
        `/users/admin/games?${params.toString()}`,
      );
      setAdminGames(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const createGame = async () => {
    setError("");
    try {
      const game = await apiRequest<Game>("/games", { method: "POST" });
      setActiveGame(game);
      setTab("game");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const joinGame = async (id: string) => {
    setError("");
    try {
      const game = await apiRequest<Game>(`/games/${id}/join`, { method: "POST" });
      setActiveGame(game);
      setTab("game");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  async function refreshGame(id: string) {
    try {
      const game = await apiRequest<GameDetail>(`/games/${id}`);
      setActiveGame((prev) => (prev?.id === id ? newerGame(prev, game) : prev));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const handleMove = (from: string, to: string, promotion?: string) => {
    setError("");
    socketRef.current?.emit("makeMove", {
      gameId: activeGame?.id,
      from,
      to,
      promotion,
    });
  };

  const handleResign = () => {
    socketRef.current?.emit("resign", { gameId: activeGame?.id });
  };

const cancelAdminGame = async (id: string) => {
    setError("");
    try {
      await apiRequest(`/users/admin/games/${id}/cancel`, { method: "PATCH" });
      if (activeGame?.id === id) {
        setActiveGame(null);
        localStorage.removeItem("activeGameId");
      }
    } catch (err) {
      setError(errorMessage(err));
    }
    loadAdminGames(adminGames.page);
  };

  if (!token) {
    return (
      <div className="card auth-box">
        <h1 className="auth-title">
          ♞ Chess<span className="brand-accent">Hub</span>
        </h1>
        <p className="auth-subtitle">
          {isRegister
            ? "Створіть акаунт для рейтингових онлайн-партій"
            : "Увійдіть в акаунт, щоб почати гру"}
        </p>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <form onSubmit={handleAuth}>
          <label className="input-label" htmlFor="auth-email">
            Email
          </label>
          <input
            id="auth-email"
            autoComplete="email"
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="player1@chesshub.com"
          />
          {isRegister && (
            <>
              <label className="input-label" htmlFor="auth-username">
                Нікнейм
              </label>
              <input
                id="auth-username"
                autoComplete="username"
                className="input"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="grandmaster"
              />
            </>
          )}
          <label className="input-label" htmlFor="auth-password">
            Пароль
          </label>
          <input
            id="auth-password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            className="input"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password123"
          />
          <button
            className="btn btn-primary btn-block btn-lg"
            type="submit"
          >
            {isRegister ? "Зареєструватися" : "Увійти в ChessHub"}
          </button>
        </form>
        <button
          className="btn btn-block mt-10"
          onClick={() => setIsRegister(!isRegister)}
        >
          {isRegister ? "Вже є акаунт? Увійти" : "Немає акаунта? Реєстрація"}
        </button>
      </div>
    );
  }

  const myPlayer = activeGame?.players?.find((p) => p.userId === user?.id);
  const topPlayer =
    myPlayer?.color === "BLACK"
      ? activeGame?.players?.find((p) => p.color === "WHITE")
      : activeGame?.players?.find((p) => p.color === "BLACK");
  const bottomPlayer =
    myPlayer?.color === "BLACK"
      ? activeGame?.players?.find((p) => p.color === "BLACK")
      : activeGame?.players?.find((p) => p.color === "WHITE");

  const currentTurnColor = activeGame?.fen
    ? new Chess(activeGame.fen).turn() === "w"
      ? "WHITE"
      : "BLACK"
    : "WHITE";

  const moves = activeGame?.moves ?? [];
  const lastMove = moves.length > 0 ? moves[moves.length - 1] : null;


  const movePairs: Array<{ num: number; white?: string; black?: string }> = [];
  if (activeGame?.moves) {
    for (let i = 0; i < activeGame.moves.length; i += 2) {
      movePairs.push({
        num: Math.floor(i / 2) + 1,
        white: activeGame.moves[i]?.san,
        black: activeGame.moves[i + 1]?.san,
      });
    }
  }

  return (
    <div>
      <nav className="navbar" aria-label="Основна навігація">
        <h1 className="logo">
          <button
            type="button"
            className="logo-btn"
            onClick={() => setTab("lobby")}
          >
            ♞ Chess<span>Hub</span>
          </button>
        </h1>
        <div className="nav-links">
          <button
            className={`btn ${tab === "lobby" ? "active-tab" : ""}`}
            aria-current={tab === "lobby" ? "page" : undefined}
            onClick={() => setTab("lobby")}
          >
            Лобі
          </button>
          {activeGame && (
            <button
              className={`btn ${tab === "game" ? "active-tab" : ""}`}
            aria-current={tab === "game" ? "page" : undefined}
              onClick={() => setTab("game")}
            >
              ⚔ Поточна партія
            </button>
          )}
          <button
            className={`btn ${tab === "leaderboard" ? "active-tab" : ""}`}
            aria-current={tab === "leaderboard" ? "page" : undefined}
            onClick={() => setTab("leaderboard")}
          >
            Рейтинг
          </button>
          <button
            className={`btn ${tab === "profile" ? "active-tab" : ""}`}
            aria-current={tab === "profile" ? "page" : undefined}
            onClick={() => setTab("profile")}
          >
            {user?.username} ({user?.rating})
          </button>
          {user?.role === "ADMIN" && (
            <button
              className={`btn ${tab === "admin" ? "active-tab" : ""}`}
            aria-current={tab === "admin" ? "page" : undefined}
              onClick={() => setTab("admin")}
            >
              Адмін-панель
            </button>
          )}
          <button className="btn btn-danger" onClick={logout}>
            Вийти
          </button>
        </div>
      </nav>

      <div className="container">
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}

        {tab === "lobby" && (
          <div className="card">
            <div className="card-header">
              <div>
                <h2>Ігрове лобі</h2>
                <p className="hint mt-4">
                  Приєднуйтеся до суперника, який чекає, або створіть власну партію
                </p>
              </div>
              <div className="flex-gap">
                <button className="btn" onClick={loadWaiting}>
                  ↻ Оновити
                </button>
                <button className="btn btn-primary" onClick={createGame}>
                  + Створити партію
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID партії</th>
                    <th>Творець (білі)</th>
                    <th>Рейтинг</th>
                    <th>Статус</th>
                    <th>Дія</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={5} role="status">Завантаження…</td>
                    </tr>
                  )}
                  {!loading && waitingGames.length === 0 && (
                    <tr>
                      <td colSpan={5}>Немає відкритих партій — створіть свою</td>
                    </tr>
                  )}
                  {waitingGames.map((g) => (
                    <tr key={g.id}>
                      <td className="mono muted">
                        #{g.id.slice(0, 8)}
                      </td>
                      <td>
                        <b>{g.players[0]?.user?.username}</b>
                      </td>
                      <td>
                        <span className="rating-pill">
                          {g.players[0]?.user?.rating}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${g.status}`}>{STATUS_LABELS[g.status] ?? g.status}</span>
                      </td>
                      <td>
                        {g.players[0]?.userId !== user?.id ? (
                          <button
                            className="btn btn-primary"
                            onClick={() => joinGame(g.id)}
                          >
                            Грати (чорні)
                          </button>
                        ) : (
                          <button
                            className="btn"
                            onClick={() => {
                              setActiveGame(g);
                              setTab("game");
                            }}
                          >
                            Відкрити дошку
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "game" && activeGame && (
          <div className="card game-layout">
            <div className="board-column">
              {/* Top Player Bar */}
              <div
                className={`player-bar ${
                  activeGame.status === "ACTIVE" &&
                  topPlayer?.color === currentTurnColor
                    ? "active-turn"
                    : ""
                }`}
              >
                <div className="player-info">
                  <span
                    className={`color-dot ${
                      topPlayer?.color ??
                      (myPlayer?.color === "BLACK" ? "WHITE" : "BLACK")
                    }`}
                  />
                  <span>
                    {topPlayer?.user?.username ?? "Очікування суперника…"}
                  </span>
                  {topPlayer?.user?.rating && (
                    <span className="rating-pill">
                      {topPlayer.user.rating}
                    </span>
                  )}
                </div>
                {activeGame.status === "ACTIVE" &&
                  topPlayer?.color === currentTurnColor && (
                    <span className="turn-tag">● Хід суперника</span>
                  )}
              </div>

              <ChessBoard
                fen={activeGame.fen}
                playerColor={myPlayer?.color ?? null}
                disabled={activeGame.status !== "ACTIVE"}
                lastMove={lastMove}
                onMove={handleMove}
              />

              {/* Bottom Player Bar */}
              <div
                className={`player-bar ${
                  activeGame.status === "ACTIVE" &&
                  bottomPlayer?.color === currentTurnColor
                    ? "active-turn"
                    : ""
                }`}
              >
                <div className="player-info">
                  <span
                    className={`color-dot ${bottomPlayer?.color ?? "WHITE"}`}
                  />
                  <span>{bottomPlayer?.user?.username ?? "Білі"}</span>
                  {bottomPlayer?.user?.rating && (
                    <span className="rating-pill">
                      {bottomPlayer.user.rating}
                    </span>
                  )}
                </div>
                {activeGame.status === "ACTIVE" &&
                  bottomPlayer?.color === currentTurnColor && (
                    <span className="turn-tag">● Ваш хід</span>
                  )}
              </div>
            </div>

            {/* Right Info & Moves Panel */}
            <div className="side-panel">
              <div className="row-between">
                <h3>Партія #{activeGame.id.slice(0, 8)}</h3>
                <span className={`badge ${activeGame.status}`}>
                  {STATUS_LABELS[activeGame.status] ?? activeGame.status}
                </span>
              </div>

              <p className="hint">
                Перетягніть фігуру мишкою або натисніть на неї й виберіть клітинку.
              </p>

              {activeGame.status === "WAITING" && (
                <button
                  className="btn btn-primary"
                  onClick={() => refreshGame(activeGame.id)}
                >
                  ↻ Перевірити підключення суперника
                </button>
              )}

              {activeGame.status === "ACTIVE" && myPlayer && (
                <button className="btn btn-danger" onClick={handleResign}>
                  🏳 Здатися
                </button>
              )}

              {activeGame.result && (
                <div className="result-banner">
                  Партію завершено: <b>{RESULT_LABELS[activeGame.result] ?? activeGame.result}</b>
                </div>
              )}

              <div>
                <h4 className="h-sm">
                  Нотація партії (SAN)
                </h4>
                <div className="moves-table">
                  {movePairs.length ? (
                    movePairs.map((pair) => (
                      <div key={pair.num} className="move-row">
                        <span className="move-num">{pair.num}.</span>
                        <span>{pair.white ?? ""}</span>
                        <span>{pair.black ?? ""}</span>
                      </div>
                    ))
                  ) : (
                    <div className="empty-hint">
                      Ходів ще немає. Починають білі.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "leaderboard" && (
          <div className="card">
            <div className="card-header">
              <h2>Таблиця лідерів (усього гравців: {leaderboard.total})</h2>
              <form
                className="flex-gap"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  loadLeaderboard(1);
                }}
              >
                <label className="visually-hidden" htmlFor="lb-search">
                  Пошук гравця за нікнеймом
                </label>
                <input
                  id="lb-search"
                  className="input input-inline"
                  type="search"
                  maxLength={30}
                  placeholder="Пошук за нікнеймом"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button className="btn" type="submit">
                  Знайти
                </button>
              </form>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Гравець</th>
                    <th>Роль</th>
                    <th>Рейтинг Ело</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={4} role="status">Завантаження…</td>
                    </tr>
                  )}
                  {!loading && leaderboard.items.length === 0 && (
                    <tr>
                      <td colSpan={4}>Гравців поки немає</td>
                    </tr>
                  )}
                  {leaderboard.items.map((u, idx: number) => (
                    <tr key={u.id}>
                      <td className="muted">
                        {(leaderboard.page - 1) * 10 + idx + 1}
                      </td>
                      <td>
                        <b>{u.username}</b>
                      </td>
                      <td>
                        <span className="badge">{u.role}</span>
                      </td>
                      <td>
                        <span className="rating-pill">{u.rating}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button
                className="btn"
                disabled={leaderboard.page <= 1}
                onClick={() => loadLeaderboard(leaderboard.page - 1)}
              >
                ← Назад
              </button>
              <span>
                Сторінка <b>{leaderboard.page}</b> із{" "}
                <b>{leaderboard.totalPages}</b>
              </span>
              <button
                className="btn"
                disabled={leaderboard.page >= leaderboard.totalPages}
                onClick={() => loadLeaderboard(leaderboard.page + 1)}
              >
                Вперед →
              </button>
            </div>
          </div>
        )}

        {tab === "profile" && user && (
          <div className="card">
            <div className="card-header">
              <h2>
                Профіль: {user.username}{" "}
                <span className="rating-pill rating-pill-lg">
                  {user.rating} Ело
                </span>
              </h2>
            </div>
            <h3 className="h-md">
              Історія зміни рейтингу
            </h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Партія</th>
                    <th>Було</th>
                    <th>Стало</th>
                    <th>Зміна</th>
                    <th>Дата</th>
                  </tr>
                </thead>
                <tbody>
                  {user.ratingHistory?.map((h) => {
                    const diff = h.newRating - h.oldRating;
                    return (
                      <tr key={h.id}>
                        <td className="mono">
                          #{h.gameId.slice(0, 8)}
                        </td>
                        <td>{h.oldRating}</td>
                        <td>
                          <b>{h.newRating}</b>
                        </td>
                        <td className={diff >= 0 ? "delta-up" : "delta-down"}>
                          {diff >= 0 ? `+${diff}` : diff}
                        </td>
                        <td className="muted">
                          {new Date(h.createdAt).toLocaleString("uk-UA")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "admin" && (
          <div className="card">
            <div className="card-header">
              <h2>Адмін-панель — Усі партії ({adminGames.total})</h2>
              <div className="flex-gap">
                <label className="visually-hidden" htmlFor="admin-status">
                  Фільтр за статусом партії
                </label>
                <select
                  id="admin-status"
                  className="input input-inline"
                  value={adminStatus}
                  onChange={(e) => {
                    setAdminStatus(e.target.value);
                    loadAdminGames(1, e.target.value);
                  }}
                >
                  <option value="">Усі статуси</option>
                  <option value="WAITING">{STATUS_LABELS.WAITING}</option>
                  <option value="ACTIVE">{STATUS_LABELS.ACTIVE}</option>
                  <option value="FINISHED">{STATUS_LABELS.FINISHED}</option>
                  <option value="CANCELLED">{STATUS_LABELS.CANCELLED}</option>
                </select>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Статус</th>
                    <th>Результат</th>
                    <th>Гравці</th>
                    <th>Керування</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={5} role="status">Завантаження…</td>
                    </tr>
                  )}
                  {!loading && adminGames.items.length === 0 && (
                    <tr>
                      <td colSpan={5}>Партій поки немає</td>
                    </tr>
                  )}
                  {adminGames.items.map((g) => (
                    <tr key={g.id}>
                      <td className="mono">
                        #{g.id.slice(0, 8)}
                      </td>
                      <td>
                        <span className={`badge ${g.status}`}>{STATUS_LABELS[g.status] ?? g.status}</span>
                      </td>
                      <td>{g.result ? (RESULT_LABELS[g.result] ?? g.result) : "—"}</td>
                      <td>
                        {g.players.map((p) => p.user.username).join(" — ")}
                      </td>
                      <td>
                        {(g.status === "WAITING" || g.status === "ACTIVE") && (
                          <button
                            className="btn btn-danger"
                            onClick={() => cancelAdminGame(g.id)}
                          >
                            Скасувати
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button
                className="btn"
                disabled={adminGames.page <= 1}
                onClick={() => loadAdminGames(adminGames.page - 1)}
              >
                ← Назад
              </button>
              <span>
                Сторінка <b>{adminGames.page}</b> із{" "}
                <b>{adminGames.totalPages}</b>
              </span>
              <button
                className="btn"
                disabled={adminGames.page >= adminGames.totalPages}
                onClick={() => loadAdminGames(adminGames.page + 1)}
              >
                Вперед →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;