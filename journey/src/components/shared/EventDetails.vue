<script setup lang="ts">
import type { JourneyEvent, LifeStoryEntry } from '@/api/types'
import ChangeArrow from '@/components/shared/ChangeArrow.vue'
import DomainTag from '@/components/shared/DomainTag.vue'
import MdoDetails from '@/components/shared/MdoDetails.vue'

/** The body of an event (everything below its title), for panels and dialogs. */
defineProps<{ event: JourneyEvent; lifeStory: LifeStoryEntry[] }>()
</script>

<template>
  <div class="event-details">
    <p class="description">{{ event.description }}</p>

    <section v-if="event.changes.length">
      <h3>Wat veranderde</h3>
      <ul class="changes">
        <li v-for="change in event.changes" :key="change.from + change.to">
          <DomainTag :domain="change.domain" />
          <ChangeArrow :from="change.from" :to="change.to" />
        </li>
      </ul>
    </section>

    <section v-if="event.decisions.length">
      <h3>Afgesproken</h3>
      <ul class="decisions">
        <li v-for="decision in event.decisions" :key="decision">{{ decision }}</li>
      </ul>
    </section>

    <section v-if="lifeStory.length" class="life-story">
      <h3>Toegevoegd aan het levensverhaal</h3>
      <p v-for="entry in lifeStory" :key="entry.id">{{ entry.text }}</p>
    </section>

    <MdoDetails v-if="event.mdo" :mdo="event.mdo" open />

    <section>
      <h3>Onderwerpen</h3>
      <div class="domains">
        <DomainTag v-for="domain in event.domains" :key="domain" :domain="domain" />
      </div>
    </section>

    <section v-if="event.involved.length">
      <h3>Betrokken</h3>
      <p class="involved">{{ event.involved.join(', ') }}</p>
    </section>
  </div>
</template>

<style scoped>
.event-details {
  display: grid;
  gap: var(--space-4);
}

.description {
  margin: 0;
  font-size: 1rem;
}

h3 {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: var(--space-2);
}

.changes {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-2);
}

.changes li {
  display: grid;
  gap: var(--space-1);
  justify-items: start;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
}

.decisions {
  margin: 0;
  padding-left: var(--space-4);
}

.life-story {
  border-left: 3px solid var(--color-proposal);
  padding-left: var(--space-3);
}

.life-story p {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
}

.domains {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.involved {
  margin: 0;
  font-size: 0.9375rem;
}
</style>
