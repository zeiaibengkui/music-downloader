<script setup lang="ts">
import { formatDuration } from '~/utils/media'

const {
  tracks,
  searching,
  hasSearched,
  hasMore,
  isEnd,
  page,
  currentTrack,
  playTrack,
  downloadTrack,
  runSearch
} = useMusicApp()
</script>

<template>
  <section class="py-5">
    <div class="mb-2 flex items-center justify-between">
      <h2 class="text-sm font-medium">搜索结果</h2>
      <span class="text-xs text-muted">
        {{ tracks.length ? `${tracks.length} 条` : '等待搜索' }}
      </span>
    </div>

    <div class="border-y border-default">
      <div
        v-if="tracks.length"
        class="hidden grid-cols-[2.5rem_minmax(0,1fr)_9rem_4rem_5rem] gap-3 border-b border-default px-2 py-2 text-[11px] text-muted md:grid"
      >
        <span>#</span>
        <span>歌曲</span>
        <span>音源</span>
        <span class="text-right">时长</span>
        <span class="text-right">操作</span>
      </div>

      <div v-if="searching && !tracks.length">
        <div
          v-for="index in 6"
          :key="index"
          class="flex items-center gap-3 border-b border-default px-2 py-3 last:border-0"
        >
          <USkeleton class="h-3 w-1/3" />
          <USkeleton class="ml-auto h-7 w-14" />
        </div>
      </div>

      <div v-else-if="tracks.length" class="divide-y divide-default">
        <div
          v-for="(track, index) in tracks"
          :key="`${track.pluginId}-${track.id}-${index}`"
          class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-2 py-2.5 transition-colors hover:bg-elevated/50 md:grid-cols-[2.5rem_minmax(0,1fr)_9rem_4rem_5rem]"
          :class="currentTrack?.id === track.id ? 'bg-primary/5' : ''"
        >
          <span class="hidden text-xs tabular-nums text-muted md:block">
            {{ index + 1 }}
          </span>

          <button class="min-w-0 text-left" @click="playTrack(track)">
            <p class="truncate text-sm font-medium">{{ track.title }}</p>
            <p class="mt-0.5 truncate text-xs text-muted">
              {{ track.artist }}
              <span class="md:hidden"> · {{ track.pluginName }}</span>
            </p>
          </button>

          <UBadge class="hidden md:inline-flex" color="neutral" variant="soft" size="sm">
            {{ track.pluginName }}
          </UBadge>
          <span class="hidden text-right text-xs tabular-nums text-muted md:block">
            {{ formatDuration(track.duration) }}
          </span>

          <div class="flex justify-end gap-1">
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              :icon="currentTrack?.id === track.id ? 'i-lucide-volume-2' : 'i-lucide-play'"
              :aria-label="`播放 ${track.title}`"
              @click="playTrack(track)"
            />
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-download"
              :aria-label="`下载 ${track.title}`"
              @click="downloadTrack(track)"
            />
          </div>
        </div>
      </div>

      <div v-else class="px-2 py-12 text-center text-sm text-muted">
        {{ hasSearched ? '没有找到结果，换个关键词试试。' : '搜索后，歌曲会显示在这里。' }}
      </div>
    </div>

    <div v-if="hasMore" class="mt-3 flex justify-center">
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        :loading="searching"
        @click="runSearch(page + 1)"
      >
        加载更多
      </UButton>
    </div>
    <p v-else-if="isEnd && tracks.length" class="mt-3 text-center text-xs text-muted">
      已显示全部结果
    </p>
  </section>
</template>
