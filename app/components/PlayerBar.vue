<script setup lang="ts">
import { mediaUrl } from '~/utils/media'

const {
  currentTrack,
  playRequest,
  quality,
  downloadTrack
} = useMusicApp()
const toast = useToast()
const audioEl = ref<HTMLAudioElement>()
const playing = ref(false)
const buffering = ref(false)
const muted = ref(false)
const currentTime = ref(0)
const duration = ref(0)

const source = computed(() =>
  currentTrack.value ? mediaUrl(currentTrack.value, quality.value) : ''
)

watch([source, playRequest], async ([url]) => {
  if (!url || !import.meta.client) return
  await nextTick()
  currentTime.value = 0
  duration.value = currentTrack.value?.duration || 0
  audioEl.value?.play().catch(() => {
    playing.value = false
  })
})

function togglePlayback() {
  if (!audioEl.value) return
  if (audioEl.value.paused) {
    audioEl.value.play().catch(() => {
      toast.add({ title: '播放失败', description: '音源可能暂时不可用', color: 'error' })
    })
  } else {
    audioEl.value.pause()
  }
}

function updateProgress(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  currentTime.value = value
  if (audioEl.value) audioEl.value.currentTime = value
}

function toggleMute() {
  muted.value = !muted.value
  if (audioEl.value) audioEl.value.muted = muted.value
}

function clock(value: number) {
  if (!Number.isFinite(value)) return '0:00'
  const minutes = Math.floor(value / 60)
  const seconds = Math.floor(value % 60)
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
</script>

<template>
  <div class="fixed inset-x-0 bottom-0 z-40 border-t border-default bg-default/95 backdrop-blur-xl">
    <div
      v-if="currentTrack"
      class="h-0.5 bg-elevated"
      role="progressbar"
      :aria-valuenow="Math.round(currentTime)"
      :aria-valuemax="Math.round(duration)"
    >
      <div
        class="h-full bg-primary transition-[width]"
        :style="{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }"
      />
    </div>

    <div class="mx-auto flex h-[5.25rem] max-w-[110rem] items-center gap-3 px-4 sm:gap-5 sm:px-6">
      <div class="flex min-w-0 flex-1 items-center gap-3 lg:w-64 lg:flex-none">
        <UAvatar
          :src="currentTrack?.artwork"
          :alt="currentTrack?.title || '未播放'"
          size="lg"
          icon="i-lucide-disc-3"
          class="rounded-lg"
        />
        <div class="min-w-0">
          <p class="truncate text-sm font-medium">
            {{ currentTrack?.title || '选择一首歌开始' }}
          </p>
          <p class="truncate text-xs text-muted">
            {{ currentTrack ? `${currentTrack.artist} · ${currentTrack.pluginName}` : '拾音播放器' }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1 sm:gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          :icon="muted ? 'i-lucide-volume-x' : 'i-lucide-volume-2'"
          class="hidden sm:flex"
          aria-label="静音"
          @click="toggleMute"
        />
        <UButton
          size="lg"
          color="primary"
          :icon="playing ? 'i-lucide-pause' : 'i-lucide-play'"
          :disabled="!currentTrack"
          :loading="buffering"
          class="rounded-full"
          aria-label="播放或暂停"
          @click="togglePlayback"
        />
      </div>

      <div class="hidden flex-1 items-center gap-3 md:flex">
        <span class="w-9 text-right text-[11px] tabular-nums text-muted">
          {{ clock(currentTime) }}
        </span>
        <input
          type="range"
          min="0"
          :max="duration || 0"
          step="0.1"
          :value="currentTime"
          :disabled="!currentTrack"
          aria-label="播放进度"
          class="min-w-0 flex-1 accent-primary"
          @input="updateProgress"
        >
        <span class="w-9 text-[11px] tabular-nums text-muted">{{ clock(duration) }}</span>
      </div>

      <div class="flex items-center justify-end gap-2 lg:w-64">
        <UBadge color="neutral" variant="soft" size="sm" class="hidden sm:inline-flex">
          {{ quality.toUpperCase() }}
        </UBadge>
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-download"
          :disabled="!currentTrack"
          aria-label="下载当前歌曲"
          @click="currentTrack && downloadTrack(currentTrack)"
        />
      </div>
    </div>

    <audio
      ref="audioEl"
      :src="source"
      preload="metadata"
      @play="playing = true"
      @pause="playing = false"
      @waiting="buffering = true"
      @playing="buffering = false"
      @loadedmetadata="duration = audioEl?.duration || duration"
      @timeupdate="currentTime = audioEl?.currentTime || 0"
      @ended="playing = false"
      @error="buffering = false"
    />
  </div>
</template>
