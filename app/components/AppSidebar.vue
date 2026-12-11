<script setup lang="ts">
const {
  plugins,
  activeSource,
  view,
  currentTrack
} = useMusicApp()
</script>

<template>
  <aside class="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-default bg-default lg:flex">
    <div class="flex h-20 items-center gap-3 px-6">
      <div class="grid size-10 place-items-center rounded-xl bg-primary text-inverted">
        <UIcon name="i-lucide-audio-lines" class="size-5" />
      </div>
      <div>
        <p class="font-display text-xl font-semibold tracking-wide">拾音</p>
        <p class="text-[10px] font-semibold tracking-[0.22em] text-muted">
          MUSIC COLLECTOR
        </p>
      </div>
    </div>

    <nav class="mt-4 space-y-1 px-3">
      <UButton
        block
        size="lg"
        color="neutral"
        :variant="view === 'search' ? 'soft' : 'ghost'"
        icon="i-lucide-compass"
        class="justify-start"
        @click="view = 'search'"
      >
        发现音乐
      </UButton>
      <UButton
        block
        size="lg"
        color="neutral"
        :variant="view === 'downloads' ? 'soft' : 'ghost'"
        icon="i-lucide-arrow-down-to-line"
        class="justify-start"
        @click="view = 'downloads'"
      >
        下载记录
      </UButton>
    </nav>

    <div class="mt-auto p-4">
      <UCard variant="soft" :ui="{ body: 'p-4 sm:p-4' }">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-[11px] font-semibold tracking-wider text-muted">
              ACTIVE SOURCE
            </p>
            <p class="mt-1 truncate text-sm font-medium">
              {{ activeSource?.name || '等待连接' }}
            </p>
          </div>
          <UBadge
            :color="plugins.length ? 'success' : 'neutral'"
            variant="soft"
            size="sm"
          >
            {{ plugins.length }} 个
          </UBadge>
        </div>
      </UCard>

      <div v-if="currentTrack" class="mt-4 flex items-center gap-3 px-2">
        <UAvatar
          :src="currentTrack.artwork"
          :alt="currentTrack.title"
          size="sm"
          icon="i-lucide-disc-3"
        />
        <div class="min-w-0">
          <p class="truncate text-xs font-medium">{{ currentTrack.title }}</p>
          <p class="truncate text-[11px] text-muted">{{ currentTrack.artist }}</p>
        </div>
      </div>
    </div>
  </aside>
</template>
