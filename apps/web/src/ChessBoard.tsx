import { useState } from "react";
import { Chess, type Square } from "chess.js";

function PieceSvg({ piece }: { piece: string }) {
  switch (piece) {
    case "wp":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill="#fff"
            stroke="#000"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "bp":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill="#1e1e1e"
            stroke="#000"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "wr":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="#fff" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
            <path d="M34 14l-3 3H14l-3-3" />
            <path d="M31 17v12.5H14V17" />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
            <path d="M11 14h23" fill="none" strokeLinejoin="miter" />
          </g>
        </svg>
      );
    case "br":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="#1e1e1e" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" />
            <path d="M14 29.5v-13h17v13H14z" />
            <path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" />
            <path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#ececec" strokeWidth="1" strokeLinejoin="miter" />
          </g>
        </svg>
      );
    case "wn":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#fff" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#fff" />
            <circle cx="14.5" cy="15.5" r="1" fill="#000" />
            <circle cx="9.5" cy="25.5" r="1" fill="#000" />
          </g>
        </svg>
      );
    case "bn":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#1e1e1e" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#1e1e1e" />
            <circle cx="14.5" cy="15.5" r="1.2" fill="#ececec" stroke="none" />
            <circle cx="9.5" cy="25.5" r="1.2" fill="#ececec" stroke="none" />
          </g>
        </svg>
      );
    case "wb":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <g fill="#fff">
              <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
              <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
              <circle cx="22.5" cy="8" r="2.5" />
            </g>
            <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" />
          </g>
        </svg>
      );
    case "bb":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <g fill="#1e1e1e">
              <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
              <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
              <circle cx="22.5" cy="8" r="2.5" />
            </g>
            <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#ececec" />
          </g>
        </svg>
      );
    case "wq":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="#fff" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="12" r="2.2" />
            <circle cx="14" cy="9" r="2.2" />
            <circle cx="22.5" cy="8" r="2.2" />
            <circle cx="31" cy="9" r="2.2" />
            <circle cx="39" cy="12" r="2.2" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
            <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" />
          </g>
        </svg>
      );
    case "bq":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="#1e1e1e" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="12" r="2.2" />
            <circle cx="14" cy="9" r="2.2" />
            <circle cx="22.5" cy="8" r="2.2" />
            <circle cx="31" cy="9" r="2.2" />
            <circle cx="39" cy="12" r="2.2" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
            <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="#ececec" />
          </g>
        </svg>
      );
    case "wk":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22.5 11.63V6M20 8h5" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fff" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fff" />
            <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" />
          </g>
        </svg>
      );
    case "bk":
      return (
        <svg viewBox="0 0 45 45" className="piece-svg">
          <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22.5 11.63V6M20 8h5" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#1e1e1e" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#1e1e1e" />
            <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#ececec" />
          </g>
        </svg>
      );
    default:
      return null;
  }
}

interface Props {
  fen: string;
  playerColor: "WHITE" | "BLACK" | null;
  disabled: boolean;
  lastMove?: { fromSquare: string; toSquare: string } | null;
  onMove: (from: string, to: string, promotion?: string) => void;
}

const PIECE_NAMES: Record<string, { name: string; feminine: boolean }> = {
  p: { name: "пешка", feminine: true },
  n: { name: "конь", feminine: false },
  b: { name: "слон", feminine: false },
  r: { name: "ладья", feminine: true },
  q: { name: "ферзь", feminine: false },
  k: { name: "король", feminine: false },
};

/** Текстовое описание клетки для скринридеров, например «e4, белая пешка». */
function squareLabel(
  sq: string,
  cell: { type: string; color: string } | null,
): string {
  if (!cell) return `${sq}, пусто`;
  const piece = PIECE_NAMES[cell.type];
  const white = cell.color === "w";
  const color = piece.feminine
    ? white ? "белая" : "чёрная"
    : white ? "белый" : "чёрный";
  return `${sq}, ${color} ${piece.name}`;
}

export function ChessBoard({
  fen,
  playerColor,
  disabled,
  lastMove,
  onMove,
}: Props) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const [dragOver, setDragOver] = useState<Square | null>(null);

  const chess = new Chess(fen);
  const board = chess.board();
  const inCheck = chess.inCheck();
  const turn = chess.turn();

  const ranks =
    playerColor === "BLACK"
      ? [0, 1, 2, 3, 4, 5, 6, 7]
      : [7, 6, 5, 4, 3, 2, 1, 0];
  const files =
    playerColor === "BLACK"
      ? ["h", "g", "f", "e", "d", "c", "b", "a"]
      : ["a", "b", "c", "d", "e", "f", "g", "h"];

  const activeSquare = dragFrom ?? selected;
  const legalTargets = activeSquare
    ? chess.moves({ square: activeSquare, verbose: true }).map((m) => m.to)
    : [];

  const isMyPiece = (sq: Square) => {
    if (disabled || !playerColor) return false;
    const myTurn =
      (turn === "w" && playerColor === "WHITE") ||
      (turn === "b" && playerColor === "BLACK");
    if (!myTurn) return false;
    const piece = chess.get(sq);
    return Boolean(
      piece &&
        ((piece.color === "w" && playerColor === "WHITE") ||
          (piece.color === "b" && playerColor === "BLACK")),
    );
  };

  const commitMove = (from: Square, to: Square) => {
    const piece = chess.get(from);
    const isPromo =
      piece?.type === "p" && (to.endsWith("8") || to.endsWith("1"));
    onMove(from, to, isPromo ? "q" : undefined);
    setSelected(null);
    setDragFrom(null);
    setDragOver(null);
  };

  const handleSquareClick = (sq: Square) => {
    if (disabled || !playerColor) return;

    if (selected && legalTargets.includes(sq)) {
      commitMove(selected, sq);
      return;
    }

    if (isMyPiece(sq)) {
      setSelected(selected === sq ? null : sq);
    } else {
      setSelected(null);
    }
  };

  const handleDragStart = (e: React.DragEvent, sq: Square) => {
    if (!isMyPiece(sq)) {
      e.preventDefault();
      return;
    }
    setDragFrom(sq);
    setSelected(sq);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", sq);
  };

  const handleDrop = (e: React.DragEvent, targetSq: Square) => {
    e.preventDefault();
    const fromSq = (dragFrom || e.dataTransfer.getData("text/plain")) as Square;
    if (fromSq && fromSq !== targetSq) {
      const valid = chess
        .moves({ square: fromSq, verbose: true })
        .some((m) => m.to === targetSq);
      if (valid) {
        commitMove(fromSq, targetSq);
        return;
      }
    }
    setDragFrom(null);
    setDragOver(null);
  };

  return (
    <div className="board-wrapper">
      <div className="board-grid" role="group" aria-label="Шахова дошка">
        {ranks.map((rIdx) =>
          files.map((file, fIdx) => {
            const rankNum = rIdx + 1;
            const sq = `${file}${rankNum}` as Square;
            const boardRow = 8 - rankNum;
            const boardCol = "abcdefgh".indexOf(file);
            const cell = board[boardRow][boardCol];
            const isDark = (boardRow + boardCol) % 2 === 1;
            const isSelected = selected === sq;
            const isTarget = legalTargets.includes(sq);
            const hasCapture = isTarget && Boolean(cell);
            const isLastMove =
              lastMove?.fromSquare === sq || lastMove?.toSquare === sq;
            const isKingInCheck =
              inCheck && cell?.type === "k" && cell?.color === turn;
            const canDrag = isMyPiece(sq);

            return (
              <div
                key={sq}
                role="button"
                tabIndex={0}
                aria-label={squareLabel(sq, cell)}
                aria-pressed={isSelected}
                onClick={() => handleSquareClick(sq)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSquareClick(sq);
                  }
                }}
                onDragOver={(e) => {
                  if (isTarget) {
                    e.preventDefault();
                    setDragOver(sq);
                  }
                }}
                onDragLeave={() => {
                  if (dragOver === sq) setDragOver(null);
                }}
                onDrop={(e) => handleDrop(e, sq)}
                className={[
                  "square",
                  isDark ? "dark" : "light",
                  isLastMove ? "last-move" : "",
                  isSelected ? "selected" : "",
                  isKingInCheck ? "in-check" : "",
                  isTarget && !hasCapture ? "target-dot" : "",
                  hasCapture ? "target-capture" : "",
                  dragOver === sq ? "drag-over" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {cell && (
                  <div
                    draggable={canDrag}
                    onDragStart={(e) => handleDragStart(e, sq)}
                    onDragEnd={() => {
                      setDragFrom(null);
                      setDragOver(null);
                    }}
                    className={`piece-holder ${canDrag ? "grabbable" : ""} ${
                      dragFrom === sq ? "dragging" : ""
                    }`}
                  >
                    <PieceSvg piece={`${cell.color}${cell.type}`} />
                  </div>
                )}

                {fIdx === 0 && <span className="coord-rank">{rankNum}</span>}
                {rIdx === (playerColor === "BLACK" ? 7 : 0) && (
                  <span className="coord-file">{file}</span>
                )}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}