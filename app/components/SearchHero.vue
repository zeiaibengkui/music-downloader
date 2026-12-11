<script setup lang="ts">
import type { Quality } from '~~/shared/types/music'

const {
  plugins,
  activeSourceId,
  activeSource,
  query,
  searching,
  sourcesLoading,
  sourcesInstalling,
  installProgress,
  quality,
  runSearch,
  selectSource
} = useMusicApp()

const sourceItems = computed(() =>
  [
    { label: `全部音源（${plugins.value.length}）`, value: 'all' },
    ...plugins.value.map(plugin => ({
      label: plugin.name,
      value: plugin.id
    }))
  ]
)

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
  <section class="grid gap-8 border-b border-default py-10 lg:grid-cols-[1fr_20rem] lg:py-14">
    <div class="max-w-3xl">
      <h1 class="font-display text-5xl leading-[0.98] font-semibold tracking-tight sm:text-6xl">
        找到它，<br class="sm:hidden"><span class="text-primary">留住它。</span>
      </h1>
      <p class="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg">
        通过 MusicFree 音源搜索歌曲，在线试听，并保存到你自己的设备。
      </p>

      <form class="mt-8" @submit.prevent="runSearch(1)">
        <div class="flex flex-col gap-2 rounded-2xl border border-default bg-elevated/50 p-2 sm:flex-row">
          <UInput
            v-model="query"
            size="xl"
            variant="none"
            icon="i-lucide-search"
            placeholder="歌曲、歌手或专辑"
            class="min-w-0 flex-1"
            autocomplete="off"
          />
          <UButton
            type="submit"
            size="xl"
            icon="i-lucide-arrow-right"
            trailing
            :loading="searching"
            :disabled="!plugins.length || !query.trim()"
          >
            搜索
          </UButton>
        </div>
      </form>

      <div class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted">
        <span>当前音源</span>
        <span class="size-1 rounded-full bg-primary" />
        <span class="font-medium text-default">
          {{ activeSource?.name || '尚未连接' }}
        </span>
        <span v-if="activeSource?.version">v{{ activeSource.version }}</span>
      </div>
    </div>

      <UCard variant="soft" class="self-end">
      <template #header>
        <div class="flex items-center justify-between">
          <p class="font-medium">音源与音质</p>
          <UBadge
            :color="sourcesInstalling ? 'warning' : plugins.length ? 'success' : 'neutral'"
            variant="soft"
            size="sm"
          >
            {{
              sourcesInstalling
                ? `安装中 ${installProgress.done}/${installProgress.total}`
                : plugins.length ? '已就绪' : '等待安装'
            }}
          </UBadge>
        </div>
      </template>

      <div class="space-y-4">
        <UFormField label="搜索音源">
          <USelect
            :model-value="activeSourceId"
            :items="sourceItems"
            :loading="sourcesLoading"
            :disabled="!plugins.length"
            icon="i-lucide-radio"
            class="w-full"
            @update:model-value="chooseSource"
          />
        </UFormField>
        <UFormField label="下载音质">
          <USelect
            v-model="quality"
            :items="qualityItems"
            icon="i-lucide-activity"
            class="w-full"
          />
        </UFormField>
      </div>
    </UCard>
  </section>
</template>
