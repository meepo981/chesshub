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
      problem.detail || (data as { message?: string }).message || "Request failed",
      res.status,
      problem.type ? (data as Problem) : undefined,
    );
  }
  return data as T;
}

/** Безпечно дістає текст помилки з будь-якого значення, що потрапило в catch. */
export function errorMessage(err: unknown, fallback = "Request failed"): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err !== null && "message" in err) {
    const m = (err as { message: unknown }).message;
    if (typeof m === "string" && m) return m;
  }
  return fallback;
}
