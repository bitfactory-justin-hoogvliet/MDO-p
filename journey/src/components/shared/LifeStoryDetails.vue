<script setup lang="ts">
import { computed } from 'vue'
import type { JourneyResponse } from '@/api/types'
import LifeStoryProposal from '@/components/shared/LifeStoryProposal.vue'
import { latestMdoEvent } from '@/lib/derive'
import { formatDate } from '@/lib/format'
import { useSettingsStore } from '@/stores/settings'

const props = defineProps<{ journey: JourneyResponse }>()

const mdo = computed(() => latestMdoEvent(props.journey))
const eventDate = computed(() => new Map(props.journey.events.map((e) => [e.id, e.date])))

const settings = useSettingsStore()
</script>

<template>
  <div class="life-story-details">
    <section>
      <h3>Huidig levensverhaal</h3>
      <ul class="story">
        <li v-for="entry in journey.lifeStory" :key="entry.id">
          <span class="text">{{ entry.text }}</span>
          <span v-if="entry.eventId && eventDate.get(entry.eventId)" class="added">
            toegevoegd {{ formatDate(eventDate.get(entry.eventId) ?? '') }}
          </span>
        </li>
      </ul>
    </section>

    <section v-if="mdo?.mdo?.lifeStoryProposals.length">
      <h3>Voorstellen uit het {{ settings.wording.mdo }} van {{ formatDate(mdo.date) }}</h3>
      <p class="note">Nog niet verwerkt; ter bespreking met de familie.</p>
      <div class="proposals">
        <LifeStoryProposal
          v-for="proposal in mdo.mdo.lifeStoryProposals"
          :key="proposal.proposed"
          :proposal="proposal"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.life-story-details {
  display: grid;
  gap: var(--space-5);
}

h3 {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: var(--space-2);
}

.story {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-2);
}

.story li {
  display: grid;
}

.text {
  font-family: var(--font-serif);
  font-size: 1.0625rem;
}

.added,
.note {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.note {
  margin: 0 0 var(--space-2);
}

.proposals {
  display: grid;
  gap: var(--space-2);
}
</style>
