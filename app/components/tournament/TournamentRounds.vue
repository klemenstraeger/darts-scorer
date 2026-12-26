<script setup lang="ts">
import type { TournamentMatch, TournamentStanding } from '~/types/tournament'
import { swissRounds } from '#shared/tournament'

const props = defineProps<{
  format: 'swiss' | 'double_elimination'
  matches: TournamentMatch[]
  standings: TournamentStanding[]
  showPlayButton?: boolean
}>()
const emit = defineEmits<{ play: [matchId: number] }>()

const rounds = computed(() => {
  const groups = new Map<number, TournamentMatch[]>()
  for (const match of [...props.matches].sort((a, b) => b.round - a.round || a.position - b.position)) {
    if (!groups.has(match.round))
      groups.set(match.round, [])
    groups.get(match.round)!.push(match)
  }
  return [...groups]
})
const brackets = computed(() => ['Unbeaten', 'One loss', 'Eliminated'].map((label, losses) => ({
  label,
  names: props.standings.filter(s => s.lost === losses).map(s => s.playerName),
})))
</script>

<template>
  <div class="w-full flex flex-col gap-lg">
    <p v-if="format === 'swiss'" class="text-sm text-fg-muted">
      {{ swissRounds(standings.length) }} rounds · 3 points per win or bye. Ties go to leg difference, then initial seed.
    </p>
    <div v-else class="flex flex-col gap-xs text-sm">
      <div v-for="group in brackets" :key="group.label">
        <strong>{{ group.label }}</strong> · {{ group.names.join(', ') || '—' }}
      </div>
      <p class="text-fg-muted">
        Two losses eliminate a side. If the unbeaten finalist loses, the finalists play again.
      </p>
    </div>
    <section v-for="[round, games] in rounds" :key="round" class="flex flex-col gap-sm">
      <h3 class="font-bold text-sm uppercase tracking-wide">
        Round {{ round }}
      </h3>
      <template v-for="match in games" :key="match.id">
        <MatchCard
          v-if="match.player2Name"
          :match="match"
          :show-play-button="showPlayButton"
          @play="emit('play', $event)"
        />
        <p v-else class="text-sm text-fg-muted">
          {{ match.player1Name }} · Bye
        </p>
      </template>
    </section>
    <div v-if="format === 'swiss'" class="bg-surface-1 border-2 border-black rounded-lg shadow-md p-md">
      <StandingsTable :standings="standings" />
    </div>
  </div>
</template>
