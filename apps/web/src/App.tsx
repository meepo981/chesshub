import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { apiRequest } from "./api";
import { ChessBoard } from "./ChessBoard";
import "./App.css";

type Tab = "lobby" | "game" | "leaderboard" | "profile" | "admin";

export function App() {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token"),
  );
  const [user, setUser] = useState<any>(null);
  const [tab, setTab] = useState<Tab>("lobby");
  const [error, setError] = useState<string>("");


  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");


  const [waitingGames, setWaitingGames] = useState<any[]>([]);
  const [activeGame, setActiveGame] = useState<any>(null);
  const socketRef = useRef<Socket | null>(null);


  const [leaderboard, setLeaderboard] = useState<any>({
    items: [],
    page: 1,
    totalPages: 1,
  });
  const [adminGames, setAdminGames] = useState<any>({
    items: [],
    page: 1,
    totalPages: 1,
  });

  useEffect(() => {
    if (!token) return;
    apiRequest("/users/me")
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

    const socket = io("http://localhost:3000", {
      auth: { token },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("joinGame", { gameId: activeGame.id });
    });

    socket.on("moveMade", (payload: any) => {
      if (payload.game) {
        setActiveGame(payload.game);
      }
    });

    socket.on("gameFinished", (game: any) => {
      setActiveGame(game);
      loadProfile();
    });

    socket.on("exception", (err: any) => {
      setError(err.message || "Ошибка хода");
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
      const res = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("token", res.accessToken);
      setToken(res.accessToken);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const loadWaiting = async () => {
    try {
      const list = await apiRequest("/games/waiting");
      setWaitingGames(list);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const loadProfile = async () => {
    const me = await apiRequest("/users/me");
    setUser(me);
  };

  const loadLeaderboard = async (page: number) => {
    const data = await apiRequest(`/users/leaderboard?page=${page}&limit=10`);
    setLeaderboard(data);
  };

  const loadAdminGames = async (page: number) => {
    try {
      const data = await apiRequest(`/users/admin/games?page=${page}&limit=10`);
      setAdminGames(data);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const createGame = async () => {
    setError("");
    try {
      const game = await apiRequest("/games", { method: "POST" });
      setActiveGame(game);
      setTab("game");
    } catch (err: any) {
      setError(err.message);
    }
  };

  const joinGame = async (id: string) => {
    setError("");
    try {
      const game = await apiRequest(`/games/${id}/join`, { method: "POST" });
      setActiveGame(game);
      setTab("game");
    } catch (err: any) {
      setError(err.message);
    }
  };

  const refreshGame = async () => {
    if (!activeGame?.id) return;
    const game = await apiRequest(`/games/${activeGame.id}`);
    setActiveGame(game);
  };

  const handleMove = (from: string, to: string, promotion?: string) => {
    setError("");
    socketRef.current?.emit("makeMove", {
      gameId: activeGame.id,
      from,
      to,
      promotion,
    });
  };

  const handleResign = () => {
    socketRef.current?.emit("resign", { gameId: activeGame.id });
  };

  const cancelAdminGame = async (id: string) => {
    await apiRequest(`/users/admin/games/${id}/cancel`, { method: "PATCH" });
    loadAdminGames(adminGames.page);
  };

  if (!token) {
    return (
      <div className="card auth-box">
        <h2 style={{ marginBottom: 16 }}>
          ♟ ChessHub — {isRegister ? "Регистрация" : "Вход"}
        </h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleAuth}>
          <label>Email</label>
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
              <label>Никнейм</label>
              <input
                className="input"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="grandmaster"
              />
            </>
          )}
          <label>Пароль</label>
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
            style={{ width: "100%", marginTop: 6 }}
            type="submit"
          >
            {isRegister ? "Зарегистрироваться" : "Войти"}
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

  const myPlayer = activeGame?.players?.find((p: any) => p.userId === user?.id);

  return (
    <div>
      <nav className="navbar">
        <div className="logo">♟ ChessHub</div>
        <div className="nav-links">
          <button className="btn" onClick={() => setTab("lobby")}>
            Лобби
          </button>
          {activeGame && (
            <button className="btn" onClick={() => setTab("game")}>
              Текущая партия
            </button>
          )}
          <button className="btn" onClick={() => setTab("leaderboard")}>
            Рейтинг
          </button>
          <button className="btn" onClick={() => setTab("profile")}>
            Профиль ({user?.username} · {user?.rating})
          </button>
          {user?.role === "ADMIN" && (
            <button className="btn btn-primary" onClick={() => setTab("admin")}>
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
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h2>Игровое лобби</h2>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn" onClick={loadWaiting}>
                  Обновить
                </button>
                <button className="btn btn-primary" onClick={createGame}>
                  + Создать партию
                </button>
              </div>
            </div>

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
                {waitingGames.map((g) => (
                  <tr key={g.id}>
                    <td>{g.id.slice(0, 8)}...</td>
                    <td>{g.players[0]?.user?.username}</td>
                    <td>{g.players[0]?.user?.rating}</td>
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
                          Открыть
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "game" && activeGame && (
          <div className="card game-layout">
            <ChessBoard
              fen={activeGame.fen}
              playerColor={myPlayer?.color ?? null}
              disabled={activeGame.status !== "ACTIVE"}
              onMove={handleMove}
            />

            <div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <h3>Партия #{activeGame.id.slice(0, 8)}</h3>
                <span className={`badge ${activeGame.status}`}>
                  {activeGame.status}
                </span>
              </div>

              <p style={{ margin: "12px 0", fontSize: 14 }}>
                Ваш цвет: <b>{myPlayer?.color ?? "Наблюдатель"}</b>
              </p>

              <div style={{ marginBottom: 12 }}>
                {activeGame.players?.map((p: any) => (
                  <div key={p.id} style={{ fontSize: 14, marginBottom: 4 }}>
                    {p.color === "WHITE" ? "⚪" : "⚫"} {p.user.username} (
                    {p.user.rating})
                  </div>
                ))}
              </div>

              {activeGame.status === "WAITING" && (
                <button className="btn" onClick={refreshGame}>
                  Проверить подключение соперника
                </button>
              )}

              {activeGame.status === "ACTIVE" && myPlayer && (
                <button className="btn btn-danger" onClick={handleResign}>
                  Сдаться
                </button>
              )}

              {activeGame.result && (
                <div
                  style={{
                    marginTop: 12,
                    padding: 10,
                    background: "#0f172a",
                    borderRadius: 6,
                  }}
                >
                  Результат: <b>{activeGame.result}</b>
                </div>
              )}

              <h4 style={{ marginTop: 16 }}>История ходов</h4>
              <div className="moves-list">
                {activeGame.moves?.length
                  ? activeGame.moves.map((m: any) => (
                      <div key={m.id}>
                        {m.moveNumber}. {m.san} ({m.fromSquare} → {m.toSquare})
                      </div>
                    ))
                  : "Ходов пока нет"}
              </div>
            </div>
          </div>
        )}

        {tab === "leaderboard" && (
          <div className="card">
            <h2>Таблица лидеров (Всего: {leaderboard.total})</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Игрок</th>
                  <th>Роль</th>
                  <th>Рейтинг</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.items.map((u: any, idx: number) => (
                  <tr key={u.id}>
                    <td>{(leaderboard.page - 1) * 10 + idx + 1}</td>
                    <td>{u.username}</td>
                    <td>{u.role}</td>
                    <td>
                      <b>{u.rating}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button
                className="btn"
                disabled={leaderboard.page <= 1}
                onClick={() => loadLeaderboard(leaderboard.page - 1)}
              >
                ← Назад
              </button>
              <span>
                Страница {leaderboard.page} из {leaderboard.totalPages}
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
            <h2>
              Профиль: {user.username} (Рейтинг: {user.rating})
            </h2>
            <h3 style={{ marginTop: 18 }}>История изменения рейтинга</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Партия</th>
                  <th>Было</th>
                  <th>Стало</th>
                  <th>Дата</th>
                </tr>
              </thead>
              <tbody>
                {user.ratingHistory?.map((h: any) => (
                  <tr key={h.id}>
                    <td>{h.gameId.slice(0, 8)}...</td>
                    <td>{h.oldRating}</td>
                    <td>
                      <b>{h.newRating}</b>
                    </td>
                    <td>{new Date(h.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "admin" && (
          <div className="card">
            <h2>Админ-панель — Все партии ({adminGames.total})</h2>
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
                {adminGames.items.map((g: any) => (
                  <tr key={g.id}>
                    <td>{g.id.slice(0, 8)}...</td>
                    <td>
                      <span className={`badge ${g.status}`}>{g.status}</span>
                    </td>
                    <td>{g.result ?? "—"}</td>
                    <td>
                      {g.players.map((p: any) => p.user.username).join(" vs ")}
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
            <div className="pagination">
              <button
                className="btn"
                disabled={adminGames.page <= 1}
                onClick={() => loadAdminGames(adminGames.page - 1)}
              >
                ← Назад
              </button>
              <span>
                Страница {adminGames.page} из {adminGames.totalPages}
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