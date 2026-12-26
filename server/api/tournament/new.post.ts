import type { CreateTournamentConfig } from '../../utils/tournament-manager'
import { tournamentFormats } from '../../../shared/tournament'

export default defineEventHandler(async (event) => {
  const { id: userId } = await requireAuth(event)
  const body = await readBody<CreateTournamentConfig>(event)

  if (!body.name?.trim()) {
    throw createError({ statusCode: 400, message: 'Tournament name is required' })
  }

  if (!tournamentFormats.includes(body.format)) {
    throw createError({ statusCode: 400, message: 'Unknown tournament format' })
  }

  if (!Array.isArray(body.playerNames) || body.playerNames.length < 2) {
    throw createError({ statusCode: 400, message: 'At least 2 players required' })
  }

  if (body.playerNames.length > 16) {
    throw createError({ statusCode: 400, message: 'Maximum 16 players' })
  }

  if (body.teamMode != null && !['team', 'doubles'].includes(body.teamMode))
    throw createError({ statusCode: 400, message: 'Unknown team mode' })

  if (body.playerNames.some(n => typeof n !== 'string' || !n.trim()) || new Set(body.playerNames).size !== body.playerNames.length)
    throw createError({ statusCode: 400, message: 'Participants must have unique, non-empty names' })

  return tournamentManager.create(userId, {
    name: body.name.trim(),
    format: body.format,
    playerNames: body.playerNames,
    gameMode: body.gameMode,
    checkout: body.checkout,
    legsToWin: body.legsToWin,
    setsToWin: body.setsToWin,
    groupCount: body.groupCount,
    advancePerGroup: body.advancePerGroup,
    teamMode: body.teamMode,
  })
})
