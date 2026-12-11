<script setup lang="ts">
const { loadSources } = useMusicApp()
const colorMode = useColorMode()

onMounted(() => loadSources())

const isDark = computed({
  get: () => colorMode.value === 'dark',
  set: (value: boolean) => {
    colorMode.preference = value ? 'dark' : 'light'
  }
})
</script>

<template>
  <div class="min-h-screen bg-default text-default">
    <header class="border-b border-default">
      <div class="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div class="flex items-center gap-2.5">
          <div class="grid size-8 place-items-center rounded-lg bg-primary text-inverted">
            <UIcon name="i-lucide-audio-lines" class="size-4" />
          </div>
          <span class="font-semibold">拾音</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="hidden text-xs text-muted sm:inline">
            MusicFree 音乐下载器
          </span>
          <ClientOnly v-if="!colorMode.forced">
            <UButton
              :icon="isDark ? 'i-lucide-sun' : 'i-lucide-moon'"
              color="neutral"
              variant="ghost"
              size="sm"
              :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
              @click="isDark = !isDark"
            />
            <template #fallback>
              <div class="size-8" />
            </template>
          </ClientOnly>
        </div>
      </div>
    </header>
    <main class="mx-auto min-h-screen w-full max-w-5xl px-4 pb-28 sm:px-6">
      <slot />
    </main>
    <PlayerBar />
  </div>
</template>
