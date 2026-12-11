<script setup lang="ts">
const { view, loadSources } = useMusicApp()

onMounted(() => loadSources())
</script>

<template>
  <div>
    <template v-if="view === 'search'">
      <SearchHero />
      <TrackList />
    </template>
    <DownloadsView v-else />
  </div>
</template>
