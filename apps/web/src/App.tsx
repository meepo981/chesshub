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
      setError(err.message || "Move failed");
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

  async function loadLeaderboard(page: number) {
    setLoading(true);
    try {
      const data = await apiRequest<LeaderboardPage>(`/users/leaderboard?page=${page}&limit=10`);
      setLeaderboard(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadAdminGames(page: number) {
    setLoading(true);
    try {
      const data = await apiRequest<AdminGamesPage>(`/users/admin/games?page=${page}&limit=10`);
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

  async function refreshGame() {
    if (!activeGame?.id) return;
    const game = await apiRequest<GameDetail>(`/games/${activeGame.id}`);
    setActiveGame(game);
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
        <h2 style={{ marginBottom: 4 }}>
          ♞ Chess<span style={{ color: "#629924" }}>Hub</span>
        </h2>
        <p className="auth-subtitle">
          {isRegister
            ? "Создайте аккаунт для рейтинговых онлайн-партий"
            : "Войдите в аккаунт, чтобы начать игру"}
        </p>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleAuth}>
          <label className="input-label">Email</label>
          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="player1@chesshub.com"
          />
          {isRegister && (
            <>
              <label className="input-label">Никнейм</label>
              <input
                className="input"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="grandmaster"
              />
            </>
          )}
          <label className="input-label">Пароль</label>
          <input
            className="input"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password123"
          />
          <button
            className="btn btn-primary"
            style={{ width: "100%", marginTop: 4, padding: "10px" }}
            type="submit"
          >
            {isRegister ? "Зарегистрироваться" : "Войти в ChessHub"}
          </button>
        </form>
        <button
          className="btn"
          style={{ width: "100%", marginTop: 10 }}
          onClick={() => setIsRegister(!isRegister)}
        >
          {isRegister ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Регистрация"}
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
      <nav className="navbar">
        <div className="logo" onClick={() => setTab("lobby")}>
          ♞ Chess<span>Hub</span>
        </div>
        <div className="nav-links">
          <button
            className={`btn ${tab === "lobby" ? "active-tab" : ""}`}
            onClick={() => setTab("lobby")}
          >
            Лобби
          </button>
          {activeGame && (
            <button
              className={`btn ${tab === "game" ? "active-tab" : ""}`}
              onClick={() => setTab("game")}
            >
              ⚔ Текущая партия
            </button>
          )}
          <button
            className={`btn ${tab === "leaderboard" ? "active-tab" : ""}`}
            onClick={() => setTab("leaderboard")}
          >
            Рейтинг
          </button>
          <button
            className={`btn ${tab === "profile" ? "active-tab" : ""}`}
            onClick={() => setTab("profile")}
          >
            {user?.username} ({user?.rating})
          </button>
          {user?.role === "ADMIN" && (
            <button
              className={`btn ${tab === "admin" ? "active-tab" : ""}`}
              onClick={() => setTab("admin")}
            >
              Админ-панель
            </button>
          )}
          <button className="btn btn-danger" onClick={logout}>
            Выйти
          </button>
        </div>
      </nav>

      <div className="container">
        {error && <div className="error">{error}</div>}

        {tab === "lobby" && (
          <div className="card">
            <div className="card-header">
              <div>
                <h2>Игровое лобби</h2>
                <p style={{ color: "#bababa", fontSize: 13.5, marginTop: 4 }}>
                  Присоединяйтесь к ожидающему сопернику или создайте свой вызов
                </p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn" onClick={loadWaiting}>
                  ↻ Обновить
                </button>
                <button className="btn btn-primary" onClick={createGame}>
                  + Создать партию
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID партии</th>
                    <th>Создатель (Белые)</th>
                    <th>Рейтинг</th>
                    <th>Статус</th>
                    <th>Действие</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={5} role="status">Загрузка…</td>
                    </tr>
                  )}
                  {!loading && waitingGames.length === 0 && (
                    <tr>
                      <td colSpan={5}>Нет открытых партий — создайте свою</td>
                    </tr>
                  )}
                  {waitingGames.map((g) => (
                    <tr key={g.id}>
                      <td style={{ fontFamily: "monospace", color: "#bababa" }}>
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
                        <span className={`badge ${g.status}`}>{g.status}</span>
                      </td>
                      <td>
                        {g.players[0]?.userId !== user?.id ? (
                          <button
                            className="btn btn-primary"
                            onClick={() => joinGame(g.id)}
                          >
                            Играть (Чёрные)
                          </button>
                        ) : (
                          <button
                            className="btn"
                            onClick={() => {
                              setActiveGame(g);
                              setTab("game");
                            }}
                          >
                            Открыть доску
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
                    {topPlayer?.user?.username ?? "Ожидание соперника..."}
                  </span>
                  {topPlayer?.user?.rating && (
                    <span className="rating-pill">
                      {topPlayer.user.rating}
                    </span>
                  )}
                </div>
                {activeGame.status === "ACTIVE" &&
                  topPlayer?.color === currentTurnColor && (
                    <span className="turn-tag">● Ход соперника</span>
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
                  <span>{bottomPlayer?.user?.username ?? "Белые"}</span>
                  {bottomPlayer?.user?.rating && (
                    <span className="rating-pill">
                      {bottomPlayer.user.rating}
                    </span>
                  )}
                </div>
                {activeGame.status === "ACTIVE" &&
                  bottomPlayer?.color === currentTurnColor && (
                    <span className="turn-tag">● Ваш ход</span>
                  )}
              </div>
            </div>

            {/* Right Info & Moves Panel */}
            <div className="side-panel">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h3>Партия #{activeGame.id.slice(0, 8)}</h3>
                <span className={`badge ${activeGame.status}`}>
                  {activeGame.status}
                </span>
              </div>

              <p style={{ fontSize: 13.5, color: "#bababa" }}>
                Перетащите фигуру мышкой или нажмите на неё и выберите клетку.
              </p>

              {activeGame.status === "WAITING" && (
                <button className="btn btn-primary" onClick={refreshGame}>
                  ↻ Проверить подключение соперника
                </button>
              )}

              {activeGame.status === "ACTIVE" && myPlayer && (
                <button className="btn btn-danger" onClick={handleResign}>
                  🏳 Сдаться
                </button>
              )}

              {activeGame.result && (
                <div className="result-banner">
                  Партия завершена: <b>{activeGame.result}</b>
                </div>
              )}

              <div>
                <h4 style={{ marginBottom: 8, fontSize: 14 }}>
                  Нотация партии (SAN)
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
                    <div style={{ color: "#888", padding: 6 }}>
                      Сделайте первый ход белыми...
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
              <h2>Таблица лидеров (Всего игроков: {leaderboard.total})</h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Игрок</th>
                    <th>Роль</th>
                    <th>Рейтинг Эло</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={4} role="status">Загрузка…</td>
                    </tr>
                  )}
                  {!loading && leaderboard.items.length === 0 && (
                    <tr>
                      <td colSpan={4}>Пока нет игроков</td>
                    </tr>
                  )}
                  {leaderboard.items.map((u, idx: number) => (
                    <tr key={u.id}>
                      <td style={{ color: "#bababa" }}>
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
                Страница <b>{leaderboard.page}</b> из{" "}
                <b>{leaderboard.totalPages}</b>
              </span>
              <button
                className="btn"
                disabled={leaderboard.page >= leaderboard.totalPages}
                onClick={() => loadLeaderboard(leaderboard.page + 1)}
              >
                Вперёд →
              </button>
            </div>
          </div>
        )}

        {tab === "profile" && user && (
          <div className="card">
            <div className="card-header">
              <h2>
                Профиль: {user.username}{" "}
                <span className="rating-pill" style={{ fontSize: 15 }}>
                  {user.rating} Elo
                </span>
              </h2>
            </div>
            <h3 style={{ marginBottom: 12, fontSize: 16 }}>
              История изменения рейтинга
            </h3>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Партия</th>
                    <th>Было</th>
                    <th>Стало</th>
                    <th>Изменение</th>
                    <th>Дата</th>
                  </tr>
                </thead>
                <tbody>
                  {user.ratingHistory?.map((h) => {
                    const diff = h.newRating - h.oldRating;
                    return (
                      <tr key={h.id}>
                        <td style={{ fontFamily: "monospace" }}>
                          #{h.gameId.slice(0, 8)}
                        </td>
                        <td>{h.oldRating}</td>
                        <td>
                          <b>{h.newRating}</b>
                        </td>
                        <td
                          style={{
                            color: diff >= 0 ? "#9ce04b" : "#f87171",
                            fontWeight: 700,
                          }}
                        >
                          {diff >= 0 ? `+${diff}` : diff}
                        </td>
                        <td style={{ color: "#bababa" }}>
                          {new Date(h.createdAt).toLocaleString()}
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
              <h2>Админ-панель — Все партии ({adminGames.total})</h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Статус</th>
                    <th>Результат</th>
                    <th>Игроки</th>
                    <th>Управление</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={5} role="status">Загрузка…</td>
                    </tr>
                  )}
                  {!loading && adminGames.items.length === 0 && (
                    <tr>
                      <td colSpan={5}>Партий пока нет</td>
                    </tr>
                  )}
                  {adminGames.items.map((g) => (
                    <tr key={g.id}>
                      <td style={{ fontFamily: "monospace" }}>
                        #{g.id.slice(0, 8)}
                      </td>
                      <td>
                        <span className={`badge ${g.status}`}>{g.status}</span>
                      </td>
                      <td>{g.result ?? "—"}</td>
                      <td>
                        {g.players.map((p) => p.user.username).join(" vs ")}
                      </td>
                      <td>
                        {(g.status === "WAITING" || g.status === "ACTIVE") && (
                          <button
                            className="btn btn-danger"
                            onClick={() => cancelAdminGame(g.id)}
                          >
                            Отменить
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
                Страница <b>{adminGames.page}</b> из{" "}
                <b>{adminGames.totalPages}</b>
              </span>
              <button
                className="btn"
                disabled={adminGames.page >= adminGames.totalPages}
                onClick={() => loadAdminGames(adminGames.page + 1)}
              >
                Вперёд →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;