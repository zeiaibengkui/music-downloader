<script setup lang="ts">
import { formatDuration } from '~/utils/media'

const {
  downloads,
  currentTrack,
  playTrack,
  downloadTrack,
  clearDownloads
} = useMusicApp()
</script>

<template>
  <section class="py-10 lg:py-14">
    <div class="flex items-end justify-between gap-4">
      <div>
        <h1 class="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          下载记录
        </h1>
        <p class="mt-3 text-sm text-muted">最近保存的曲目会显示在这里。</p>
      </div>
      <UButton
        v-if="downloads.length"
        color="neutral"
        variant="outline"
        icon="i-lucide-trash-2"
        @click="clearDownloads"
      >
        清空
      </UButton>
    </div>

    <div v-if="downloads.length" class="mt-8 overflow-hidden rounded-2xl border border-default">
      <div class="divide-y divide-default">
        <div
          v-for="record in downloads"
          :key="record.id"
          class="group flex items-center gap-3 px-3 py-3 transition-colors hover:bg-elevated/60 sm:px-4"
        >
          <UAvatar
            :src="record.track.artwork"
            :alt="record.track.title"
            size="lg"
            icon="i-lucide-disc-3"
            class="rounded-lg"
          />
          <button class="min-w-0 flex-1 text-left" @click="playTrack(record.track)">
            <p class="truncate text-sm font-medium">{{ record.track.title }}</p>
            <p class="truncate text-xs text-muted">
              {{ record.track.artist }} · {{ record.pluginName }}
            </p>
          </button>
          <span class="hidden text-xs tabular-nums text-muted sm:block">
            {{ formatDuration(record.track.duration) }}
          </span>
          <UButton
            color="neutral"
            variant="ghost"
            :icon="currentTrack?.id === record.track.id ? 'i-lucide-volume-2' : 'i-lucide-play'"
            aria-label="播放"
            @click="playTrack(record.track)"
          />
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-download"
            aria-label="重新下载"
            @click="downloadTrack(record.track)"
          />
        </div>
      </div>
    </div>

    <div v-else class="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-default px-6 py-20 text-center">
      <div class="grid size-16 place-items-center rounded-2xl bg-elevated">
        <UIcon name="i-lucide-arrow-down-to-line" class="size-7 text-muted" />
      </div>
      <p class="mt-5 font-medium">还没有下载记录</p>
      <p class="mt-1 max-w-sm text-sm leading-6 text-muted">
        搜索歌曲并点击下载按钮，曲目会出现在这里，方便你再次找到它。
      </p>
    </div>
  </section>
</template>
