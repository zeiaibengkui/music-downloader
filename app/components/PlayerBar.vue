<script setup lang="ts">
import { mediaUrl } from '~/utils/media'

const {
  currentTrack,
  playRequest,
  quality,
  previousTrack,
  nextTrack,
  downloadTrack
} = useMusicApp()
const toast = useToast()
const audioEl = ref<HTMLAudioElement>()
const playing = ref(false)
const buffering = ref(false)
const muted = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const lyrics = ref<{ time: number, text: string }[]>([])
const translations = ref<{ time: number, text: string }[]>([])
const lyricLoading = ref(false)
let lastPlaybackError = 0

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
    notifyPlaybackError()
  })
})

watch(
  () => [currentTrack.value?.pluginId, currentTrack.value?.id],
  async ([pluginId, trackId]) => {
    lyrics.value = []
    translations.value = []
    if (!pluginId || !trackId || !currentTrack.value) return
    lyricLoading.value = true
    try {
      const result = await $fetch<{
        rawLrc: string
        translation: string
      }>('/api/music/lyric', {
        method: 'POST',
        body: { pluginId, track: currentTrack.value }
      })
      lyrics.value = parseLrc(result.rawLrc)
      translations.value = parseTranslation(result.rawLrc, result.translation || '')
    } catch {
      // Lyrics are optional and should not interrupt playback.
    } finally {
      lyricLoading.value = false
    }
  }
)

const currentLyric = computed(() => {
  return currentLyricLine(lyrics.value)
})

const currentTranslation = computed(() => {
  return currentLyricLine(translations.value)
})

const lyricCaption = computed(() => {
  if (currentLyric.value) return currentLyric.value
  if (lyricLoading.value) return '歌词加载中…'
  return currentTrack.value ? '暂无歌词' : ''
})

function parseLrc(raw: string) {
  return raw.split(/\r?\n/).flatMap(line => {
    const stamps = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?\]/g)]
    const text = line.replace(/\[[^\]]+\]/g, '').trim()
    if (!text) return []
    return stamps.map(stamp => {
      const fraction = Number(`0.${stamp[3] || '0'}`)
      return {
        time: Number(stamp[1]) * 60 + Number(stamp[2]) + fraction,
        text
      }
    })
  }).sort((a, b) => a.time - b.time)
}

function parseTranslation(raw: string, translation: string) {
  if (/\[\d{1,2}:\d{2}/.test(translation)) return parseLrc(translation)

  const translatedLines = translation.split(/\r?\n/)
  return raw.split(/\r?\n/).flatMap((line, index) => {
    const text = translatedLines[index]?.trim()
    if (!text) return []
    return [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{2,3}))?\]/g)]
      .map(stamp => ({
        time: Number(stamp[1]) * 60 + Number(stamp[2]) +
          Number(`0.${stamp[3] || '0'}`),
        text
      }))
  })
}

function currentLyricLine(lines: { time: number, text: string }[]) {
  let text = ''
  for (const line of lines) {
    if (line.time > currentTime.value + 0.15) break
    text = line.text
  }
  return text
}

function notifyPlaybackError() {
  playing.value = false
  buffering.value = false
  const now = Date.now()
  if (now - lastPlaybackError < 1_500) return
  lastPlaybackError = now
  toast.add({
    title: '播放失败',
    description: '当前音源暂时不可用，请尝试其他音源或歌曲。',
    color: 'error'
  })
}

function togglePlayback() {
  if (!audioEl.value) return
  if (audioEl.value.paused) {
    audioEl.value.play().catch(() => {
      notifyPlaybackError()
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
  <div class="fixed inset-x-0 bottom-0 z-40 border-t border-default bg-default">
    <div class="mx-auto flex h-16 max-w-5xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
      <div class="flex w-32 min-w-0 items-center gap-2 sm:w-52">
        <UAvatar
          :src="currentTrack?.artwork"
          :alt="currentTrack?.title || '未播放'"
          size="lg"
          icon="i-lucide-disc-3"
          class="shrink-0 rounded-md"
        />
        <div class="min-w-0">
          <p class="truncate text-sm font-medium">
            {{ currentTrack?.title || '未播放' }}
          </p>
          <p class="truncate text-xs text-muted">
            {{ currentTrack?.artist || '选择歌曲开始播放' }}
          </p>
        </div>
      </div>

      <div class="flex shrink-0 items-center">
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-skip-back"
          :disabled="!currentTrack"
          aria-label="上一首"
          @click="previousTrack"
        />
        <UButton
          color="neutral"
          :variant="playing ? 'soft' : 'ghost'"
          :icon="playing ? 'i-lucide-pause' : 'i-lucide-play'"
          :disabled="!currentTrack"
          :loading="buffering"
          aria-label="播放或暂停"
          @click="togglePlayback"
        />
        <UButton
          color="neutral"
          variant="ghost"
          icon="i-lucide-skip-forward"
          :disabled="!currentTrack"
          aria-label="下一首"
          @click="nextTrack"
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <div class="flex min-w-0 items-center gap-2">
          <span class="hidden w-8 text-right text-[11px] tabular-nums text-muted sm:block">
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
          <span class="hidden w-8 text-[11px] tabular-nums text-muted sm:block">
            {{ clock(duration) }}
          </span>
        </div>
        <div class="flex min-h-4 min-w-0 items-center gap-4">
          <p class="min-w-0 flex-1 truncate text-left text-[11px] text-muted">
            {{ lyricCaption }}
          </p>
          <p
            v-if="currentTranslation"
            class="min-w-0 max-w-[45%] truncate text-right text-[11px] text-muted/70"
          >
            {{ currentTranslation }}
          </p>
        </div>
      </div>

      <div class="flex shrink-0 items-center">
        <UButton
          color="neutral"
          variant="ghost"
          :icon="muted ? 'i-lucide-volume-x' : 'i-lucide-volume-2'"
          class="hidden sm:flex"
          aria-label="静音"
          @click="toggleMute"
        />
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
      @ended="nextTrack"
      @error="notifyPlaybackError"
    />
  </div>
</template>
