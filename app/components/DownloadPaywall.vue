<script setup lang="ts">
const config = useRuntimeConfig()
const { loading, error, redeem } = useAccess()
const {
  paymentOpen,
  pendingDownload,
  resumePaidDownload
} = useMusicApp()
const code = ref('')
const toast = useToast()

const price = computed(() => String(config.public.accessPrice))
const contact = computed(() => String(config.public.salesContact))

async function submit() {
  if (!code.value.trim()) return
  const unlocked = await redeem(code.value)
  if (!unlocked) return

  toast.add({
    title: '下载权限已激活',
    description: '正在继续你刚才的下载。',
    color: 'success'
  })
  resumePaidDownload()
}
</script>

<template>
  <USlideover
    v-model:open="paymentOpen"
    title="下载需要激活"
    description="搜索和试听永久免费，下载需要付费开通。"
    :ui="{ content: 'w-full max-w-3xl! sm:max-w-3xl!', body: 'p-0', header: 'p-5' }"
  >
    <template #body>
      <div class="hide-scrollbar h-[calc(100vh-8rem)] overflow-y-auto">
        <div class="grid gap-8 px-5 py-6 md:grid-cols-[1fr_19rem]">
          <section>
            <h2 class="font-display text-4xl font-semibold leading-tight">
              一次开通，<br>下载你想留下的歌。
            </h2>
            <p class="mt-4 text-sm leading-7 text-muted">
              搜索、音源切换和在线播放无需付费。点击下载时再进行开通，不打扰试听。
            </p>

            <div class="mt-6 border-y border-default py-4">
              <div class="flex items-end gap-2">
                <span class="font-display text-4xl font-semibold">¥{{ price }}</span>
                <span class="pb-1 text-xs text-muted">下载激活</span>
              </div>
              <p class="mt-1 text-xs text-muted">激活后可用于本站全部已安装音源</p>
            </div>

            <div class="mt-6 space-y-3 text-sm">
              <div class="flex items-center gap-3">
                <UIcon name="i-lucide-search" class="size-4 text-primary" />
                搜索和在线试听保持免费
              </div>
              <div class="flex items-center gap-3">
                <UIcon name="i-lucide-download" class="size-4 text-primary" />
                开通后下载当前歌曲
              </div>
              <div class="flex items-center gap-3">
                <UIcon name="i-lucide-radio-tower" class="size-4 text-primary" />
                适用于全部 MusicFree 音源
              </div>
            </div>

            <div v-if="pendingDownload" class="mt-6 rounded-xl bg-elevated/60 p-3">
              <p class="text-[11px] font-semibold tracking-wider text-muted">
                待下载
              </p>
              <p class="mt-1 truncate text-sm font-medium">
                {{ pendingDownload.title }}
              </p>
              <p class="truncate text-xs text-muted">
                {{ pendingDownload.artist }} · {{ pendingDownload.pluginName }}
              </p>
            </div>
          </section>

          <section class="order-first md:order-none">
            <UCard :ui="{ body: 'p-0 sm:p-0', footer: 'p-3 sm:p-3' }" class="overflow-hidden">
              <div class="flex items-center justify-between border-b border-default px-4 py-3">
                <p class="text-sm font-medium">微信扫码支付</p>
                <UBadge color="success" variant="soft" size="sm">推荐</UBadge>
              </div>
              <img
                src="/wechat-pay.png"
                alt="微信支付收款码"
                width="1397"
                height="1653"
                class="h-auto w-full"
              >
              <template #footer>
                <p class="text-center text-xs leading-5 text-muted">
                  付款后联系站长获取一次性激活码
                </p>
              </template>
            </UCard>
          </section>
        </div>

        <form class="border-t border-default px-5 py-5" @submit.prevent="submit">
          <label class="text-sm font-medium" for="download-access-code">
            已有激活码
          </label>
          <div class="mt-2 flex flex-col gap-2 sm:flex-row">
            <UInput
              id="download-access-code"
              v-model="code"
              size="lg"
              icon="i-lucide-key-round"
              placeholder="SY-XXXX-XXXX-XXXX"
              autocomplete="one-time-code"
              class="flex-1"
              @input="code = code.toUpperCase()"
            />
            <UButton
              type="submit"
              size="lg"
              icon="i-lucide-lock-open"
              :loading="loading"
              :disabled="!code.trim()"
            >
              激活并下载
            </UButton>
          </div>
          <UAlert
            v-if="error"
            class="mt-3"
            color="error"
            variant="soft"
            icon="i-lucide-circle-alert"
            :description="error"
          />
          <p class="mt-4 text-xs leading-5 text-muted">{{ contact }}</p>
        </form>
      </div>
    </template>
  </USlideover>
</template>
