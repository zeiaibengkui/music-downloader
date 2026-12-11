<script setup lang="ts">
import type { Quality } from '~~/shared/types/music'

const {
  plugins,
  activeSourceId,
  query,
  searching,
  sourcesLoading,
  sourcesInstalling,
  installProgress,
  quality,
  runSearch,
  selectSource
} = useMusicApp()

const sourceItems = computed(() => [
  { label: `全部音源（${plugins.value.length}）`, value: 'all' },
  ...plugins.value.map(plugin => ({
    label: plugin.name,
    value: plugin.id
  }))
])

const qualityItems: { label: string, value: Quality }[] = [
  { label: '标准', value: 'standard' },
  { label: '较高', value: 'high' },
  { label: '极高', value: 'super' },
  { label: '省流', value: 'low' }
]

function chooseSource(value: string | number | undefined) {
  if (value) selectSource(String(value))
}
</script>

<template>
  <section class="border-b border-default py-6">
    <div class="mb-4 flex items-center justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold">音乐搜索</h1>
        <p class="mt-1 text-sm text-muted">搜索、试听，然后下载到你的设备。</p>
      </div>
      <UBadge
        v-if="sourcesInstalling"
        color="warning"
        variant="soft"
      >
        安装音源 {{ installProgress.done }}/{{ installProgress.total }}
      </UBadge>
      <UBadge v-else color="neutral" variant="soft">
        {{ plugins.length }} 个音源
      </UBadge>
    </div>

    <form
      class="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)_auto]"
      @submit.prevent="runSearch(1)"
    >
      <USelect
        :model-value="activeSourceId"
        :items="sourceItems"
        :loading="sourcesLoading"
        :disabled="!plugins.length"
        icon="i-lucide-radio"
        size="lg"
        class="w-full"
        aria-label="选择音源"
        @update:model-value="chooseSource"
      />
      <UInput
        v-model="query"
        size="lg"
        icon="i-lucide-search"
        placeholder="输入歌曲、歌手或专辑"
        autocomplete="off"
        class="w-full"
      />
      <UButton
        type="submit"
        size="lg"
        icon="i-lucide-search"
        :loading="searching"
        :disabled="!plugins.length || !query.trim()"
      >
        搜索
      </UButton>
    </form>

    <div class="mt-3 flex items-center gap-2 text-xs text-muted">
      <span>下载音质</span>
      <USelect
        v-model="quality"
        :items="qualityItems"
        size="xs"
        class="w-24"
        aria-label="选择下载音质"
      />
    </div>
  </section>
</template>
