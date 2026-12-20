<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue'
import { DEFAULT_POSTER_OPTIONS, renderPoster } from './poster'
import { financialStoreKey } from './types'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>()

const store = inject(financialStoreKey)!

const selected = ref({ ...DEFAULT_POSTER_OPTIONS })
const anySelected = computed(() => selected.value.assets || selected.value.fire || selected.value.items)

const posterUrl = ref('')
const filename = ref('fire-calc-poster.webp')
const loading = ref(false)
const error = ref('')

let blobUrl = ''
let posterBlob: Blob | null = null

function revoke() {
  if (blobUrl) {
    URL.revokeObjectURL(blobUrl)
    blobUrl = ''
  }
}

function resetPoster() {
  revoke()
  posterUrl.value = ''
  posterBlob = null
  error.value = ''
  loading.value = false
}

const WEBP_QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45]
const MAX_POSTER_SIZE = 600 * 1024

function canvasToWebp(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let index = 0
    const attempt = () => {
      canvas.toBlob((b) => {
        if (!b) {
          reject(new Error('生成海报失败'))
          return
        }
        if (b.size <= MAX_POSTER_SIZE || index >= WEBP_QUALITIES.length - 1) {
          resolve(b)
          return
        }
        index += 1
        attempt()
      }, 'image/webp', WEBP_QUALITIES[index])
    }
    attempt()
  })
}

async function generate() {
  if (loading.value || !anySelected.value)
    return
  loading.value = true
  error.value = ''
  try {
    const now = new Date()
    const { canvas, filename: fn } = renderPoster(store.data.value, now, { ...selected.value })
    filename.value = fn
    const blob = await canvasToWebp(canvas)
    posterBlob = blob
    revoke()
    blobUrl = URL.createObjectURL(blob)
    posterUrl.value = blobUrl
  }
  catch (e) {
    error.value = (e as Error).message || '生成海报失败'
  }
  finally {
    loading.value = false
  }
}

function reselect() {
  resetPoster()
}

function download() {
  if (!posterBlob || !posterUrl.value)
    return
  const a = document.createElement('a')
  a.href = posterUrl.value
  a.download = filename.value
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

function close() {
  if (loading.value)
    return
  emit('update:open', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open && !loading.value)
    close()
}

watch(() => props.open, (open) => {
  resetPoster()
  if (open)
    selected.value = { ...DEFAULT_POSTER_OPTIONS }
})

onMounted(() => window.addEventListener('keydown', onKeydown))

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  revoke()
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="poster-overlay" @click.self="close">
      <div class="poster-dialog" role="dialog" aria-modal="true" aria-label="海报">
        <div class="poster-head">
          <span>海报</span>
          <button class="p-btn icon" type="button" :disabled="loading" aria-label="关闭" @click="close">✕</button>
        </div>

        <div class="poster-body">
          <div v-if="loading" class="poster-state">
            正在生成海报…
          </div>
          <img v-else-if="posterUrl" class="poster-preview" :src="posterUrl" alt="FIRE 财务报告海报">
          <div v-else class="poster-options">
            <div class="options-title">选择海报内容</div>
            <label class="option-item">
              <input v-model="selected.assets" type="checkbox">
              <span class="option-text">
                <strong>资产</strong>
                <small>当前净资产、走势、近期记录与资产分布</small>
              </span>
            </label>
            <label class="option-item">
              <input v-model="selected.fire" type="checkbox">
              <span class="option-text">
                <strong>FIRE</strong>
                <small>关键指标、规划参数与里程碑</small>
              </span>
            </label>
            <label class="option-item">
              <input v-model="selected.items" type="checkbox">
              <span class="option-text">
                <strong>物品</strong>
                <small>物品清单（全部物品）</small>
              </span>
            </label>
            <p v-if="!anySelected" class="options-warn">请至少勾选一项内容</p>
            <p v-if="error" class="options-warn">{{ error }}</p>
          </div>
        </div>

        <div class="poster-foot">
          <template v-if="posterUrl && !loading">
            <span class="poster-hint">{{ filename }}</span>
            <button class="p-btn" type="button" @click="reselect">重新选择</button>
            <button class="p-btn" type="button" @click="close">关闭</button>
            <button class="p-btn primary" type="button" :disabled="!posterBlob" @click="download">
              下载海报
            </button>
          </template>
          <template v-else>
            <button class="p-btn" type="button" :disabled="loading" @click="close">关闭</button>
            <button class="p-btn primary" type="button" :disabled="!anySelected || loading" @click="generate">
              {{ loading ? '生成中…' : '生成海报' }}
            </button>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss" scoped>
.poster-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(4, 10, 20, 0.72);
  backdrop-filter: blur(4px);
}

.poster-dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 430px;
  max-height: 92vh;
  overflow: hidden;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
  color: #f8fafc;
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 13px;
}

.poster-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 14px;
  font-weight: 600;
}

.poster-body {
  flex: 1;
  min-height: 0;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 16px;
  overflow: auto;
  background: #0a1222;
}

.poster-preview {
  display: block;
  width: 100%;
  max-width: 375px;
  height: auto;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
}

.poster-state {
  width: 100%;
  padding: 64px 16px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;

  &.error {
    color: #fda4af;
  }
}

.poster-foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: #111c30;
}

.poster-hint {
  flex: 1 1 100%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #64748b;
  font-size: 11px;
}

.p-btn {
  height: 34px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.05);
  color: #e2e8f0;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s, color 0.15s;

  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }

  &:focus-visible {
    outline: none;
    border-color: #34d399;
    box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.28);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &.primary {
    border-color: #34d399;
    background: #34d399;
    color: #04121f;
    font-weight: 600;

    &:hover:not(:disabled) {
      border-color: #6ee7b7;
      background: #6ee7b7;
      color: #04121f;
    }
  }

  &.icon {
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: 8px;
  }
}

.poster-foot .p-btn.primary {
  margin-left: auto;
}

.poster-options {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 0;
}

.options-title {
  font-size: 12px;
  font-weight: 600;
  color: #94a3b8;
  letter-spacing: 0.02em;
}

.option-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 13px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.035);
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;

  &:hover {
    border-color: rgba(52, 211, 153, 0.35);
    background: rgba(255, 255, 255, 0.06);
  }

  input {
    width: 16px;
    height: 16px;
    margin: 1px 0 0;
    flex: none;
    accent-color: #34d399;
    cursor: pointer;
  }
}

.option-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;

  strong {
    font-size: 13px;
    font-weight: 600;
    color: #f8fafc;
  }

  small {
    font-size: 11px;
    line-height: 1.5;
    color: #7c8ba1;
  }
}

.options-warn {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: #fda4af;
}

@media (max-width: 600px) {
  .poster-overlay {
    padding: 10px;
  }

  .poster-dialog {
    max-height: 94vh;
  }

  .poster-body {
    padding: 12px;
  }
}
</style>
