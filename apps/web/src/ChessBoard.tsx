import { useState } from "react";
import { Chess, type Square } from "chess.js";

const PIECE_SYMBOLS: Record<string, string> = {
  wp: "♙",
  wn: "♘",
  wb: "♗",
  wr: "♖",
  wq: "♕",
  wk: "♔",
  bp: "♟",
  bn: "♞",
  bb: "♝",
  br: "♜",
  bq: "♛",
  bk: "♚",
};

interface Props {
  fen: string;
  playerColor: "WHITE" | "BLACK" | null;
  disabled: boolean;
  onMove: (from: string, to: string, promotion?: string) => void;
}

export function ChessBoard({ fen, playerColor, disabled, onMove }: Props) {
  const [selected, setSelected] = useState<Square | null>(null);
  const chess = new Chess(fen);
  const board = chess.board();

  const ranks =
    playerColor === "BLACK"
      ? [0, 1, 2, 3, 4, 5, 6, 7]
      : [7, 6, 5, 4, 3, 2, 1, 0];
  const files =
    playerColor === "BLACK"
      ? ["h", "g", "f", "e", "d", "c", "b", "a"]
      : ["a", "b", "c", "d", "e", "f", "g", "h"];

  const legalTargets = selected
    ? chess
        .moves({ square: selected, verbose: true })
        .map((m) => m.to)
    : [];

  const handleSquareClick = (sq: Square) => {
    if (disabled || !playerColor) return;

    const myTurn =
      (chess.turn() === "w" && playerColor === "WHITE") ||
      (chess.turn() === "b" && playerColor === "BLACK");
    if (!myTurn) return;

    if (selected && legalTargets.includes(sq)) {
      const piece = chess.get(selected);
      const isPromo =
        piece?.type === "p" && (sq.endsWith("8") || sq.endsWith("1"));
      onMove(selected, sq, isPromo ? "q" : undefined);
      setSelected(null);
      return;
    }

    const piece = chess.get(sq);
    if (
      piece &&
      ((piece.color === "w" && playerColor === "WHITE") ||
        (piece.color === "b" && playerColor === "BLACK"))
    ) {
      setSelected(sq);
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="board-grid">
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

          return (
            <button
              key={sq}
              type="button"
              onClick={() => handleSquareClick(sq)}
              className={`square ${isDark ? "dark" : "light"} ${
                isSelected ? "selected" : ""
              } ${isTarget ? "target" : ""}`}
            >
              {cell ? PIECE_SYMBOLS[`${cell.color}${cell.type}`] : ""}
              {fIdx === 0 && <span className="coord-rank">{rankNum}</span>}
              {rIdx === (playerColor === "BLACK" ? 7 : 0) && (
                <span className="coord-file">{file}</span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}