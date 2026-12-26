import { expect, it } from 'vitest'
import { GameEngine } from '../../shared/game-engine'
import { nextThrower } from '../../shared/game-models'

it('rotates teammates on shared visits across undo, restore, checkout and new legs', () => {
  const engine = new GameEngine()
  const state = engine.newGame('301', [
    { name: 'Red', members: ['A', 'B', 'C'] },
    { name: 'Blue', members: ['D', 'E', 'F'] },
  ], 'double_out', 2)
  expect(nextThrower(state.players[0]!)).toBe('A')
  engine.applyVisitScore(180)
  expect(nextThrower(state.players[0]!)).toBe('B')
  engine.undoThrow()
  expect(nextThrower(state.players[0]!)).toBe('A')
  engine.applyVisitScore(180)
  engine.applyVisitScore(60)
  const restored = new GameEngine(JSON.parse(JSON.stringify(state)))
  expect(nextThrower(restored.state.players[0]!)).toBe('B')
  expect(restored.state.players.map(p => p.score)).toEqual([121, 241])
  restored.applyVisitScore(121)
  expect(restored.state.current_set_legs).toEqual([1, 0])
  expect(nextThrower(restored.state.players[0]!)).toBe('A')
  expect(restored.state.current_player_index).toBe(1)
})
