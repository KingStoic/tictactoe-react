import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import './App.css'

type Player = 'X' | 'O'
type CellValue = Player | null

type WinnerInfo = {
  player: Player
  line: [number, number, number]
}

type Score = Record<Player, number> & { ties: number }

type HighScoreEntry = {
  player: Player
  name: string
  wins: number
}

type ConfettiPiece = {
  id: number
  color: string
  x: number
  delay: number
  duration: number
  rotation: number
  size: number
}

const HIGH_SCORES_STORAGE_KEY = 'tictactoe-react-highscores'
const CELEBRATION_DURATION_MS = 3200

const defaultNames: Record<Player, string> = {
  X: 'Player X',
  O: 'Player O',
}

const winningLines: WinnerInfo['line'][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

const createEmptyBoard = () => Array<CellValue>(9).fill(null)

const calculateWinner = (board: CellValue[]): WinnerInfo | null => {
  for (const [a, b, c] of winningLines) {
    const cell = board[a]
    if (cell && cell === board[b] && cell === board[c]) {
      return { player: cell, line: [a, b, c] }
    }
  }

  return null
}

const createConfettiPieces = (count: number): ConfettiPiece[] => {
  const palette = ['#f472b6', '#facc15', '#34d399', '#60a5fa', '#c084fc']
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    color: palette[index % palette.length],
    x: Math.random() * 100,
    delay: (index % 6) * 0.08,
    duration: 2.4 + Math.random() * 0.8,
    rotation: index % 2 === 0 ? 320 + Math.random() * 60 : -320 - Math.random() * 60,
    size: 8 + Math.random() * 10,
  }))
}

const readStoredHighScores = (): HighScoreEntry[] => {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(HIGH_SCORES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HighScoreEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function App() {
  const [board, setBoard] = useState<CellValue[]>(createEmptyBoard)
  const [isXNext, setIsXNext] = useState(true)
  const [round, setRound] = useState(1)
  const [score, setScore] = useState<Score>({ X: 0, O: 0, ties: 0 })
  const [playerNames, setPlayerNames] =
    useState<Record<Player, string>>(defaultNames)
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() =>
    readStoredHighScores(),
  )
  const [isCelebrating, setIsCelebrating] = useState(false)
  const confettiPieces = useMemo(() => createConfettiPieces(22), [])

  const winnerInfo = useMemo(() => calculateWinner(board), [board])
  const isBoardFull = board.every((cell) => cell !== null)
  const isDraw = isBoardFull && !winnerInfo
  const isRoundOver = Boolean(winnerInfo) || isDraw
  const currentPlayer: Player = isXNext ? 'X' : 'O'
  const getDisplayName = (player: Player) => {
    const trimmed = playerNames[player]?.trim()
    return trimmed || defaultNames[player]
  }
  const playerXName = getDisplayName('X')
  const playerOName = getDisplayName('O')
  const currentPlayerName = getDisplayName(currentPlayer)

  const statusMessage = winnerInfo
    ? `${getDisplayName(winnerInfo.player)} wins this round`
    : isDraw
      ? 'Round ends in a draw'
      : `Next move: ${currentPlayerName} (${currentPlayer})`

  const handleSquareClick = (index: number) => {
    if (board[index] || winnerInfo) {
      return
    }

    const nextBoard = board.map((cell, cellIndex) =>
      cellIndex === index ? currentPlayer : cell,
    )

    const nextWinner = calculateWinner(nextBoard)
    const filledBoard = nextBoard.every((cell) => cell !== null)

    if (nextWinner) {
      registerWinner(nextWinner.player)
    } else if (filledBoard) {
      setScore((prev) => ({ ...prev, ties: prev.ties + 1 }))
    }

    setBoard(nextBoard)
    setIsXNext((prev) => !prev)
  }

  const registerWinner = (player: Player) => {
    setScore((prev) => ({
      ...prev,
      [player]: prev[player] + 1,
    }))
    setHighScores((prev) => {
      const championName = getDisplayName(player)
      const existingIndex = prev.findIndex(
        (entry) => entry.player === player && entry.name === championName,
      )
      const updatedEntry: HighScoreEntry =
        existingIndex > -1
          ? { ...prev[existingIndex], wins: prev[existingIndex].wins + 1 }
          : { player, name: championName, wins: 1 }

      const merged =
        existingIndex > -1
          ? prev.map((entry, idx) =>
              idx === existingIndex ? updatedEntry : entry,
            )
          : [...prev, updatedEntry]

      return merged.sort((a, b) => b.wins - a.wins).slice(0, 5)
    })
  }

  const handleNextRound = () => {
    if (!isRoundOver) return
    setBoard(createEmptyBoard())
    setIsXNext(true)
    setRound((prev) => prev + 1)
  }

  const handleResetMatch = () => {
    setBoard(createEmptyBoard())
    setIsXNext(true)
    setRound(1)
    setScore({ X: 0, O: 0, ties: 0 })
  }

  const handleNameChange = (player: Player, name: string) => {
    setPlayerNames((prev) => ({ ...prev, [player]: name }))
  }

  const winningLine: number[] = winnerInfo?.line ?? []
  const winnerName = winnerInfo ? getDisplayName(winnerInfo.player) : null

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(
      HIGH_SCORES_STORAGE_KEY,
      JSON.stringify(highScores),
    )
  }, [highScores])
  useEffect(() => {
    if (!winnerInfo) {
      setIsCelebrating(false)
      return
    }

    setIsCelebrating(true)
    const timeoutId = window.setTimeout(() => {
      setIsCelebrating(false)
    }, CELEBRATION_DURATION_MS)

    return () => window.clearTimeout(timeoutId)
  }, [winnerInfo])

  return (
    <main className="app-shell">
      <header className="app-header">
        <p className="eyebrow">Round {round}</p>
        <h1>Tic-Tac-Toe</h1>
        <p className="subtitle">
          Align three marks before your opponent. X always goes first.
        </p>
      </header>

      <section className="player-setup" aria-label="Player names">
        <div className="player-field">
          <label htmlFor="player-x-name">Player X name</label>
          <input
            id="player-x-name"
            type="text"
            maxLength={18}
            value={playerNames.X}
            placeholder="Player X"
            onChange={(event) => handleNameChange('X', event.target.value)}
          />
        </div>
        <div className="player-field">
          <label htmlFor="player-o-name">Player O name</label>
          <input
            id="player-o-name"
            type="text"
            maxLength={18}
            value={playerNames.O}
            placeholder="Player O"
            onChange={(event) => handleNameChange('O', event.target.value)}
          />
        </div>
      </section>

      <section className="status-panel">
        <span className="status-pill">{statusMessage}</span>
        <div className="scoreboard" aria-label="Scoreboard">
          <ScoreCard label={`${playerXName} (X)`} value={score.X} accent="x" />
          <ScoreCard label="Draws" value={score.ties} accent="ties" />
          <ScoreCard label={`${playerOName} (O)`} value={score.O} accent="o" />
        </div>
      </section>

      <HighScores entries={highScores} />

      <section
        className="board"
        role="grid"
        aria-label="Tic-Tac-Toe board"
      >
        {board.map((value, index) => (
          <Square
            key={index}
            index={index}
            value={value}
            isHighlighted={winningLine.includes(index)}
            disabled={Boolean(value) || Boolean(winnerInfo)}
            occupantName={value ? getDisplayName(value) : null}
            onClick={() => handleSquareClick(index)}
          />
        ))}
      </section>

      <div className="actions">
        <button
          type="button"
          className="action-button"
          onClick={handleNextRound}
          disabled={!isRoundOver}
        >
          Start next round
        </button>
        <button
          type="button"
          className="action-button action-button--ghost"
          onClick={handleResetMatch}
        >
          Reset match
        </button>
      </div>
      {winnerName && isCelebrating && (
        <ConfettiOverlay winnerName={winnerName} pieces={confettiPieces} />
      )}
    </main>
  )
}

type SquareProps = {
  value: CellValue
  isHighlighted: boolean
  disabled: boolean
  index: number
  occupantName: string | null
  onClick: () => void
}

const Square = ({
  value,
  isHighlighted,
  disabled,
  index,
  occupantName,
  onClick,
}: SquareProps) => (
  <button
    type="button"
    className={`square${isHighlighted ? ' square--highlighted' : ''}`}
    aria-label={`Square ${index + 1}${
      occupantName ? `, occupied by ${occupantName}` : ''
    }`}
    disabled={disabled}
    onClick={onClick}
  >
    {value ?? ''}
  </button>
)

type ScoreCardProps = {
  label: string
  value: number
  accent: 'x' | 'o' | 'ties'
}

const ScoreCard = ({ label, value, accent }: ScoreCardProps) => (
  <div className={`score-card score-card--${accent}`}>
    <p>{label}</p>
    <strong>{value}</strong>
  </div>
)

type HighScoresProps = {
  entries: HighScoreEntry[]
}

const HighScores = ({ entries }: HighScoresProps) => (
  <section className="high-scores" aria-label="High scores">
    <div className="high-scores__header">
      <h2>Hall of Fame</h2>
      <p>Capped at the top 5 winning streaks.</p>
    </div>
    {entries.length === 0 ? (
      <p className="high-scores__empty">No high scores yet — claim the board!</p>
    ) : (
      <ol>
        {entries.map((entry, index) => (
          <li key={`${entry.player}-${entry.name}`}>
            <span>
              {index + 1}. {entry.name}{' '}
              <em>
                ({entry.player}) — {entry.wins} win{entry.wins === 1 ? '' : 's'}
              </em>
            </span>
          </li>
        ))}
      </ol>
    )}
  </section>
)

type ConfettiOverlayProps = {
  winnerName: string
  pieces: ConfettiPiece[]
}

const ConfettiOverlay = ({ winnerName, pieces }: ConfettiOverlayProps) => (
  <div className="confetti-overlay" aria-hidden="true">
    {pieces.map((piece) => (
      <span
        key={piece.id}
        className="confetti-piece"
        style={
          {
            '--confetti-color': piece.color,
            '--confetti-x': `${piece.x}%`,
            '--confetti-delay': `${piece.delay}s`,
            '--confetti-duration': `${piece.duration}s`,
            '--confetti-size': `${piece.size}px`,
            '--confetti-rotation': `${piece.rotation}deg`,
          } as CSSProperties
        }
      />
    ))}
    <p className="confetti-overlay__message">Coffety time, {winnerName}!</p>
  </div>
)

export default App
