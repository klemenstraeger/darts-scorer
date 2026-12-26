export const tournamentFormats = ['knockout', 'league', 'group_only', 'group_knockout', 'swiss', 'double_elimination'] as const
export type TournamentFormat = typeof tournamentFormats[number]
export type TeamMode = 'team' | 'doubles' | null

export function isRoundFormat(format: string): format is 'swiss' | 'double_elimination' {
  return format === 'swiss' || format === 'double_elimination'
}

export function swissRounds(count: number) {
  return Math.ceil(Math.log2(count))
}

export function validateRosters(rosters: string[][]) {
  const members = new Set<string>()
  for (const roster of rosters) {
    if (roster.length < 2 || roster.length !== rosters[0]!.length)
      return 'Select equal-sized teams with at least two members each.'
    for (const name of roster) {
      const key = name.trim().toLowerCase()
      if (!key || members.has(key))
        return 'Each player must appear only once across teams.'
      members.add(key)
    }
  }
}
