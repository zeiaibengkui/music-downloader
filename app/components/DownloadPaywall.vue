<script setup lang="ts">
import paymentQr from '~/assets/images/wechat-pay.png'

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
  if (!(await redeem(code.value))) return
  toast.add({ title: '下载权限已激活', color: 'success' })
  resumePaidDownload()
}
</script>

<template>
  <USlideover
    v-model:open="paymentOpen"
    title="下载需要激活"
    description="试听免费，下载需要付费开通。"
    :ui="{ content: 'w-full sm:max-w-md!', body: 'p-0', header: 'p-5' }"
  >
    <template #body>
      <div class="hide-scrollbar h-[calc(100vh-8rem)] overflow-y-auto px-5 py-5">
        <div class="flex items-end justify-between border-b border-default pb-4">
          <div>
            <p class="text-xs text-muted">下载价格</p>
            <p class="mt-1 text-3xl font-semibold">¥{{ price }}</p>
          </div>
          <p class="max-w-44 text-right text-xs leading-5 text-muted">
            {{ pendingDownload?.title || '当前歌曲' }}
          </p>
        </div>

        <div class="mt-5 overflow-hidden rounded-lg border border-default">
          <img
            :src="paymentQr"
            alt="微信支付收款码"
            width="1397"
            height="1653"
            class="h-auto w-full"
          >
        </div>

        <p class="mt-3 text-center text-xs leading-5 text-muted">
          扫码付款后联系站长获取一次性激活码
        </p>

        <form class="mt-5" @submit.prevent="submit">
          <label class="text-sm font-medium" for="download-access-code">
            激活码
          </label>
          <div class="mt-2 flex gap-2">
            <UInput
              id="download-access-code"
              v-model="code"
              icon="i-lucide-key-round"
              placeholder="SY-XXXX-XXXX-XXXX"
              autocomplete="one-time-code"
              class="min-w-0 flex-1"
              @input="code = code.toUpperCase()"
            />
            <UButton
              type="submit"
              icon="i-lucide-lock-open"
              :loading="loading"
              :disabled="!code.trim()"
            >
              激活
            </UButton>
          </div>
          <UAlert
            v-if="error"
            class="mt-3"
            color="error"
            variant="soft"
            :description="error"
          />
          <p class="mt-3 text-xs leading-5 text-muted">{{ contact }}</p>
        </form>
      </div>
    </template>
  </USlideover>
</template>
