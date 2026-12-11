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
  <section class="py-8">
    <div class="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 class="text-lg font-semibold">搜索结果</h2>
        <p class="mt-1 text-sm text-muted">
          {{ tracks.length ? `${tracks.length} 首歌曲` : '默认搜索全部音源' }}
        </p>
      </div>
      <UBadge v-if="isEnd && tracks.length" color="neutral" variant="soft" size="sm">
        已到末页
      </UBadge>
    </div>

    <div class="overflow-hidden rounded-2xl border border-default bg-elevated/30">
      <div
        v-if="tracks.length"
        class="hidden grid-cols-[3rem_minmax(0,1fr)_13rem_5rem_5.5rem] gap-4 border-b border-default px-4 py-3 text-[11px] font-semibold tracking-wider text-muted md:grid"
      >
        <span>#</span>
        <span>曲目</span>
        <span>音源</span>
        <span class="text-right">时长</span>
        <span class="text-right">操作</span>
      </div>

      <div v-if="searching && !tracks.length" class="space-y-px">
        <div v-for="index in 6" :key="index" class="flex items-center gap-4 p-4">
          <USkeleton class="size-11 rounded-lg" />
          <div class="flex-1 space-y-2">
            <USkeleton class="h-3.5 w-1/3" />
            <USkeleton class="h-3 w-1/4" />
          </div>
          <USkeleton class="h-8 w-16" />
        </div>
      </div>

      <div v-else-if="tracks.length" class="divide-y divide-default">
        <div
          v-for="(track, index) in tracks"
          :key="`${track.pluginId}-${track.id}-${index}`"
          class="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 transition-colors hover:bg-elevated/80 md:grid-cols-[3rem_minmax(0,1fr)_13rem_5rem_5.5rem] md:gap-4 md:px-4"
          :class="currentTrack?.id === track.id ? 'bg-primary/5' : ''"
        >
          <div class="relative grid size-11 place-items-center">
            <UAvatar
              :src="track.artwork"
              :alt="track.album || track.title"
              size="lg"
              icon="i-lucide-disc-3"
              class="rounded-lg"
            />
            <UButton
              size="xs"
              color="neutral"
              variant="solid"
              :icon="currentTrack?.id === track.id ? 'i-lucide-volume-2' : 'i-lucide-play'"
              class="absolute inset-0 m-auto opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
              :aria-label="`播放 ${track.title}`"
              @click="playTrack(track)"
            />
          </div>

          <button class="min-w-0 text-left" @click="playTrack(track)">
            <p class="truncate text-sm font-medium">{{ track.title }}</p>
            <p class="mt-0.5 truncate text-xs text-muted">
              {{ track.artist }}<span v-if="track.album"> · {{ track.album }}</span>
            </p>
          </button>

          <div class="hidden md:block">
            <UBadge color="neutral" variant="soft" size="sm">
              {{ track.pluginName }}
            </UBadge>
          </div>
          <span class="hidden text-right text-xs tabular-nums text-muted md:block">
            {{ formatDuration(track.duration) }}
          </span>
          <div class="flex justify-end gap-1">
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-play"
              size="sm"
              aria-label="播放"
              @click="playTrack(track)"
            />
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-download"
              size="sm"
              aria-label="下载"
              @click="downloadTrack(track)"
            />
          </div>
        </div>
      </div>

      <div v-else class="flex flex-col items-center px-6 py-16 text-center">
        <div class="grid size-14 place-items-center rounded-2xl bg-elevated">
          <UIcon name="i-lucide-search" class="size-6 text-muted" />
        </div>
        <p class="mt-4 font-medium">
          {{ hasSearched ? '没有找到匹配的歌曲' : '从第一首歌开始' }}
        </p>
        <p class="mt-1 max-w-sm text-sm leading-6 text-muted">
          {{ hasSearched ? '换一个关键词或音源再试一次。' : '搜索歌曲后，可以在这里试听和下载。' }}
        </p>
      </div>
    </div>

    <div v-if="hasMore" class="mt-5 flex justify-center">
      <UButton
        color="neutral"
        variant="outline"
        :loading="searching"
        icon="i-lucide-chevrons-down"
        @click="runSearch(page + 1)"
      >
        加载更多
      </UButton>
    </div>
  </section>
</template>
