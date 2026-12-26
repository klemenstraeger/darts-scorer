import { describe, expect, it } from 'vitest'
import { nextRound } from '../../server/utils/tournament-rounds'
import { swissRounds, validateRosters } from '../../shared/tournament'

function field(size: number) {
  return Array.from({ length: size }, (_, i) => ({
    playerName: String(i + 1),
    seed: i + 1,
    points: 0,
    lost: 0,
    legDifference: 0,
  }))
}

describe('round pairings', () => {
  for (const format of ['swiss', 'double_elimination'] as const) {
    for (let size = 2; size <= 16; size++) {
      it(`${format} finishes with ${size} entrants`, () => {
        const standings = field(size)
        const history: ReturnType<typeof nextRound>['matches'] = []
        const byes = new Set<string>()
        for (let round = 1; round <= 2 * size; round++) {
          const { winner, matches } = nextRound(format, standings, history)
          if (winner) {
            if (format === 'swiss') {
              expect(round - 1).toBe(swissRounds(size))
              expect(standings.find(s => s.playerName === winner)?.points).toBe(Math.max(...standings.map(s => s.points)))
            }
            else {
              expect(standings.filter(s => s.lost < 2).map(s => s.playerName)).toEqual([winner])
              expect(standings.every(s => s.lost <= 2)).toBe(true)
            }
            return
          }
          expect(matches.some(m => m.player2Name)).toBe(true)
          const seen = new Set<string>()
          for (const m of matches) {
            expect(m.round).toBe(round)
            for (const name of [m.player1Name, m.player2Name]) {
              if (!name)
                continue
              expect(seen.has(name)).toBe(false)
              seen.add(name)
            }
            const a = standings[Number(m.player1Name) - 1]!
            if (!m.player2Name) {
              if (format === 'swiss') {
                expect(byes.has(a.playerName)).toBe(false)
                byes.add(a.playerName)
                a.points += 3
              }
              continue
            }
            const b = standings[Number(m.player2Name) - 1]!
            const [win, lose] = (round + m.position) % 2 ? [a, b] as const : [b, a] as const
            win.points += 3
            lose.lost++
          }
          if (format === 'swiss')
            expect(seen.size).toBe(size)
          history.push(...matches)
        }
        throw new Error('Tournament stalled')
      })
    }
  }

  it('resets the final when the unbeaten side loses', () => {
    const players = field(2)
    players[1]!.lost = 1
    const final = nextRound('double_elimination', players, [])
    players[0]!.lost++
    const reset = nextRound('double_elimination', players, final.matches)
    expect(reset.matches).toHaveLength(1)
    players[1]!.lost++
    expect(nextRound('double_elimination', players, [...final.matches, ...reset.matches]).winner).toBe('1')
  })

  it('avoids a forced last-pair rematch and breaks ties by legs then seed', () => {
    const players = field(4)
    const previous = [{ round: 1, player1Name: '3', player2Name: '4' }]
    const { matches } = nextRound('swiss', players, previous)
    expect(matches[0]?.player2Name).toBe('3')
    players[2]!.legDifference = players[3]!.legDifference = 2
    expect(nextRound('swiss', players.reverse(), matches).winner).toBe('3')
  })

  it('requires distinct equally sized rosters', () => {
    expect(validateRosters([['A', 'B'], ['C', 'D']])).toBeUndefined()
    expect(validateRosters([['A', 'B'], ['C', ' a ']])).toBeTruthy()
    expect(validateRosters([['A', 'B'], ['C', 'D', 'E']])).toBeTruthy()
  })
})
