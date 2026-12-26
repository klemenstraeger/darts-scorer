import { swissRounds } from '../../shared/tournament'

interface Standing {
  playerName: string
  points: number
  lost: number
  legDifference: number
  seed: number
}

interface Pair {
  player1Name: string
  player2Name: string | null
}

interface Result {
  round: number
  player1Name: string | null
  player2Name: string | null
}

// At most 16 entrants. Memoize subsets so avoiding a rematch for the
// last two players can change an earlier pairing in the same round.
function pairPool(pool: Standing[], history: Result[], swiss: boolean): Pair[] {
  const pairs: Pair[] = []
  if (pool.length % 2) {
    const byes = (name: string) => history.filter(m => !m.player2Name && m.player1Name === name).length
    // Lowest ranked eligible Swiss entrant, highest seed in elimination.
    const candidates = swiss ? [...pool].reverse() : [...pool]
    const bye = candidates.sort((a, b) => byes(a.playerName) - byes(b.playerName))[0]!
    pairs.push({ player1Name: bye.playerName, player2Name: null })
    pool = pool.filter(p => p !== bye)
  }

  const costs = pool.map(a => pool.map((b) => {
    const repeats = history.filter(m =>
      (m.player1Name === a.playerName && m.player2Name === b.playerName)
      || (m.player1Name === b.playerName && m.player2Name === a.playerName),
    ).length
    // One rematch costs more than all possible point gaps combined.
    return repeats * 1000 + (swiss ? Math.abs(a.points - b.points) : 0)
  }))
  const memo = new Map<number, { cost: number, opponent: number }>()
  function solve(mask: number): number {
    if (!mask)
      return 0
    const cached = memo.get(mask)
    if (cached)
      return cached.cost
    const first = 31 - Math.clz32(mask & -mask)
    const rest = mask ^ (1 << first)
    let cost = Infinity
    let opponent = -1
    for (let j = first + 1; j < pool.length; j++) {
      if (!(rest & (1 << j)))
        continue
      const candidate = costs[first]![j]! + solve(rest ^ (1 << j))
      if (candidate < cost) {
        cost = candidate
        opponent = j
        if (!cost)
          break
      }
    }
    memo.set(mask, { cost, opponent })
    return cost
  }

  let mask = (1 << pool.length) - 1
  solve(mask)
  while (mask) {
    const first = 31 - Math.clz32(mask & -mask)
    const { opponent } = memo.get(mask)!
    pairs.push({ player1Name: pool[first]!.playerName, player2Name: pool[opponent]!.playerName })
    mask ^= (1 << first) | (1 << opponent)
  }
  return pairs
}

export function nextRound(format: 'swiss' | 'double_elimination', standings: Standing[], history: Result[]) {
  const round = 1 + Math.max(0, ...history.map(m => m.round))
  const seeded = [...standings].sort((a, b) => a.seed - b.seed)
  let pairs: Pair[]
  if (format === 'swiss') {
    const ranked = seeded.sort((a, b) => b.points - a.points || b.legDifference - a.legDifference)
    if (round > swissRounds(ranked.length))
      return { winner: ranked[0]!.playerName, matches: [] }
    pairs = pairPool(ranked, history, true)
  }
  else {
    const unbeaten = seeded.filter(p => !p.lost)
    const lower = seeded.filter(p => p.lost === 1)
    const remaining = [...unbeaten, ...lower]
    if (remaining.length === 1)
      return { winner: remaining[0]!.playerName, matches: [] }
    // A lower-bracket win in the final leaves two one-loss finalists.
    // They play again for the title. A lone unbeaten waits for the final.
    pairs = remaining.length === 2
      ? pairPool(remaining, history, false)
      : [unbeaten, lower].flatMap(pool => pool.length > 1 ? pairPool(pool, history, false) : [])
  }
  const matches = pairs.map((pair, position) => ({
    ...pair,
    phase: 'main' as const,
    round,
    position,
    status: pair.player2Name ? 'pending' : 'completed',
    winnerName: pair.player2Name ? null : pair.player1Name,
  }))
  return { winner: null, matches }
}
