import type { components } from "./api.types";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";


type Schemas = components["schemas"];
export type Game = Schemas["GameWithPlayersDto"];
export type GameDetail = Schemas["GameDetailDto"];

export type ActiveGame = Game & { moves?: GameDetail["moves"] };
export type GamePlayer = Schemas["GamePlayerDto"];
export type Profile = Schemas["ProfileDto"];
export type LeaderboardPage = Schemas["LeaderboardPageDto"];
export type AdminGamesPage = Schemas["AdminGamesPageDto"];
export type MakeMoveResult = Schemas["MakeMoveResultDto"];
export type AccessToken = Schemas["AccessTokenDto"];
export type Problem = Schemas["Problem"];


export class ApiError extends Error {
  status: number;
  problem?: Problem;

  constructor(message: string, status: number, problem?: Problem) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const problem = data as Partial<Problem>;
    throw new ApiError(
      problem.detail || (data as { message?: string }).message || "Помилка запиту",
      res.status,
      problem.type ? (data as Problem) : undefined,
    );
  }
  return data as T;
}

/** Переклад повідомлень API; невідомі тексти показуємо без змін. */
const API_MESSAGES: Record<string, string> = {
  "Not your turn": "Зараз хід суперника",
  "Invalid chess move": "Такий хід неможливий",
  "Illegal chess move": "Такий хід неможливий",
  "Concurrent move detected, try again": "Хід уже зроблено, спробуйте ще раз",
  "Game is not active": "Партія не активна",
  "Game not found": "Партію не знайдено",
  "Game already finished": "Партію вже завершено",
  "Game has already started or finished": "Партія вже почалася або завершена",
  "Game is already finished or cancelled": "Партію вже завершено або скасовано",
  "You are already in this game": "Ви вже берете участь у цій партії",
  "Access denied": "Доступ заборонено",
  "Administrator role required": "Потрібні права адміністратора",
  "Failed to fetch": "Сервер недоступний, спробуйте пізніше",
};

const translate = (message: string) => API_MESSAGES[message] ?? message;

/** Безпечно дістає текст помилки з будь-якого значення, що потрапило в catch. */
export function errorMessage(err: unknown, fallback = "Помилка запиту"): string {
  if (err instanceof Error && err.message) return translate(err.message);
  if (typeof err === "object" && err !== null && "message" in err) {
    const m = (err as { message: unknown }).message;
    if (typeof m === "string" && m) return translate(m);
  }
  return fallback;
}
