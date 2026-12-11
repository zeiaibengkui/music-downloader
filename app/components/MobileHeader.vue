<script setup lang="ts">
const { view } = useMusicApp()
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-default bg-default/90 backdrop-blur-xl lg:hidden">
    <div class="flex h-16 items-center justify-between px-4">
      <div class="flex items-center gap-2.5">
        <div class="grid size-9 place-items-center rounded-lg bg-primary text-inverted">
          <UIcon name="i-lucide-audio-lines" class="size-4" />
        </div>
        <span class="font-display text-xl font-semibold">拾音</span>
      </div>
      <div class="flex gap-1">
        <UButton
          color="neutral"
          :variant="view === 'search' ? 'soft' : 'ghost'"
          icon="i-lucide-compass"
          aria-label="发现音乐"
          @click="view = 'search'"
        />
        <UButton
          color="neutral"
          :variant="view === 'downloads' ? 'soft' : 'ghost'"
          icon="i-lucide-arrow-down-to-line"
          aria-label="下载记录"
          @click="view = 'downloads'"
        />
      </div>
    </div>
  </header>
</template>
