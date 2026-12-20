<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { json } from '@codemirror/lang-json'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Compartment } from '@codemirror/state'
import { tags } from '@lezer/highlight'
import { basicSetup, EditorView } from 'codemirror'
import type { ITheme } from '@/theme'
import { useTheme } from '@/theme'
import { financialStoreKey, type IFinancialEntry } from './types'

const store = inject(financialStoreKey)!
const { data } = store
const { theme } = useTheme()

const raw = ref(JSON.stringify(data.value, null, 2))
const error = ref('')
const editorRef = ref<HTMLDivElement>()

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

function todayStr() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function lastEntryJson() {
  const list = data.value.fiancial_data
  const last = list?.length ? list[list.length - 1] : null
  return JSON.stringify(last ?? {}, null, 2)
}

function buildPrompt() {
  return `[粘贴截图]\n根据参考数据和截图，生成新的数据，只输出新的数据json。可能需要计算获取当时的美元价格。\n需要验算和是否接近net_assets。\n图片日期：${todayStr()}\n\`\`\`json\n${lastEntryJson()}\n\`\`\``
}

const prompt = ref(buildPrompt())
const promptEdited = ref(false)
const generatedDefault = ref(prompt.value)

function resetPrompt() {
  prompt.value = buildPrompt()
  generatedDefault.value = prompt.value
  promptEdited.value = false
}

function onPromptInput() {
  promptEdited.value = prompt.value !== generatedDefault.value
}

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(prompt.value)
  }
  catch {
    const ta = document.createElement('textarea')
    ta.value = prompt.value
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copied.value = true
  if (copiedTimer)
    clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
  }, 1500)
}

const importText = ref('')
const importMessage = ref('')
const importError = ref(false)

function parseImported(text: string): IFinancialEntry[] {
  const parsed = JSON.parse(text) as unknown
  let rawList: unknown[]
  if (Array.isArray(parsed)) {
    rawList = parsed
  }
  else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { fiancial_data?: unknown }).fiancial_data)) {
    rawList = (parsed as { fiancial_data: unknown[] }).fiancial_data
  }
  else {
    rawList = [parsed]
  }
  if (!rawList.length)
    throw new Error('没有可导入的数据')

  return rawList.map((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item))
      throw new Error(`第 ${idx + 1} 条不是 JSON 对象`)
    const entry = item as Partial<IFinancialEntry>
    const date = typeof entry.date === 'string' ? entry.date.trim() : ''
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      throw new Error(`第 ${idx + 1} 条缺少有效日期（YYYY-MM-DD）`)
    const netAssets = Number(entry.net_assets)
    if (!Number.isFinite(netAssets))
      throw new Error(`第 ${idx + 1} 条缺少有效净资产`)
    if (entry.detailed_data !== undefined && !Array.isArray(entry.detailed_data))
      throw new Error(`第 ${idx + 1} 条的 detailed_data 必须是数组`)
    return {
      ...entry,
      date,
      net_assets: netAssets,
    } as IFinancialEntry
  })
}

function importData() {
  importError.value = false
  if (!importText.value.trim()) {
    importError.value = true
    importMessage.value = '请先粘贴要导入的 JSON'
    return
  }

  let entries: IFinancialEntry[]
  try {
    entries = parseImported(importText.value)
  }
  catch (e) {
    importError.value = true
    importMessage.value = `导入失败：${(e as Error).message}`
    return
  }

  const map = new Map<string, IFinancialEntry>()
  for (const e of data.value.fiancial_data ?? [])
    map.set(e.date, e)
  for (const e of entries) {
    const prev = map.get(e.date)
    map.set(e.date, prev ? { ...prev, ...e } : e)
  }
  data.value.fiancial_data = [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
  store.status.value = `已导入 ${entries.length} 条记录`
  importText.value = ''
  importMessage.value = `已导入 ${entries.length} 条记录并更新 JSON`
}

let view: EditorView | undefined
const themeCompartment = new Compartment()

function editorTheme(t: ITheme) {
  const p = t.tokens
  return [
    EditorView.theme({
      '&': {
        height: '70vh',
        fontSize: '13px',
        backgroundColor: 'var(--surface)',
        color: 'var(--ink)',
      },
      '.cm-scroller': {
        fontFamily: 'var(--font-mono)',
        lineHeight: '1.6',
      },
      '.cm-content': {
        caretColor: 'var(--ink)',
      },
      '.cm-gutters': {
        backgroundColor: 'var(--surface-alt)',
        color: 'var(--muted)',
        borderRight: '1px solid var(--line)',
      },
      '.cm-activeLine': {
        backgroundColor: 'var(--surface-hover)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'var(--surface-hover)',
        color: 'var(--ink-2)',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: 'var(--ink)',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: 'var(--primary-soft)',
      },
      '.cm-tooltip': {
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--line)',
        color: 'var(--ink)',
      },
      '.cm-panels': {
        backgroundColor: 'var(--surface-alt)',
        color: 'var(--ink)',
      },
      '.cm-foldPlaceholder': {
        backgroundColor: 'var(--surface-alt)',
        border: '1px solid var(--line)',
        color: 'var(--muted)',
      },
      '&.cm-focused': {
        outline: 'none',
      },
    }, { dark: t.isDark }),
    syntaxHighlighting(HighlightStyle.define([
      { tag: [tags.propertyName, tags.definition(tags.propertyName)], color: p.primary },
      { tag: tags.string, color: p.positive },
      { tag: tags.number, color: p.warning },
      { tag: [tags.bool, tags.null, tags.keyword], color: t.isDark ? '#c4b5fd' : '#7c3aed' },
      { tag: [tags.punctuation, tags.separator, tags.bracket, tags.brace, tags.squareBracket], color: p.muted },
      { tag: tags.comment, color: p.muted, fontStyle: 'italic' },
    ], { themeType: t.isDark ? 'dark' : 'light' })),
  ]
}

function setDoc(text: string) {
  if (!view || view.state.doc.toString() === text)
    return
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: text },
  })
}

onMounted(() => {
  if (!editorRef.value)
    return
  view = new EditorView({
    doc: raw.value,
    parent: editorRef.value,
    extensions: [
      basicSetup,
      json(),
      themeCompartment.of(editorTheme(theme.value)),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          raw.value = update.state.doc.toString()
          error.value = ''
        }
      }),
    ],
  })
})

onBeforeUnmount(() => {
  view?.destroy()
  if (copiedTimer)
    clearTimeout(copiedTimer)
})

watch(theme, (t) => {
  view?.dispatch({
    effects: themeCompartment.reconfigure(editorTheme(t)),
  })
})

watch(data, (v) => {
  raw.value = JSON.stringify(v, null, 2)
  setDoc(raw.value)
  error.value = ''
}, { deep: true })

// 左侧数据保存后，未手动修改过的提示词跟随最新的最后一条记录
watch(() => lastEntryJson(), () => {
  if (!promptEdited.value)
    resetPrompt()
})

const dirty = computed(() => raw.value !== JSON.stringify(data.value, null, 2))

function save() {
  try {
    store.applyData(JSON.parse(raw.value))
    error.value = ''
    store.status.value = '已保存 JSON'
  }
  catch (e) {
    error.value = `JSON 无效：${(e as Error).message}`
  }
}
</script>

<template>
  <section class="json-panel">
    <div class="split">
      <div class="col">
        <div class="card">
          <div class="card-title">
            <span>JSON</span>
            <button v-if="dirty" class="a-button primary" @click="save">保存</button>
            <span v-if="error" class="json-error">{{ error }}</span>
          </div>
          <div ref="editorRef" class="json-editor" />
        </div>
      </div>
      <div class="col">
        <div class="card">
          <div class="card-title">
            <span>AI 提示词</span>
            <div class="prompt-actions">
              <button class="a-button" @click="resetPrompt">重置</button>
              <button class="a-button primary" @click="copyPrompt">{{ copied ? '已复制' : '复制' }}</button>
            </div>
          </div>
          <textarea
            v-model="prompt"
            class="prompt-editor"
            spellcheck="false"
            aria-label="AI 提示词"
            @input="onPromptInput"
          />
        </div>
        <div class="card">
          <div class="card-title">
            <span>导入数据</span>
            <div class="prompt-actions">
              <button class="a-button primary" @click="importData">导入</button>
            </div>
          </div>
          <textarea
            v-model="importText"
            class="import-editor"
            spellcheck="false"
            placeholder="粘贴 fiancial_data 的 JSON 对象（或对象数组）"
            aria-label="待导入的 JSON 数据"
            @input="importMessage = ''"
          />
          <div v-if="importMessage" class="import-message" :class="{ error: importError }">
            {{ importMessage }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.json-error {
  font-size: 12px;
  color: var(--negative);
}

.json-editor {
  border-radius: 0 0 var(--radius-card) var(--radius-card);
  overflow: hidden;
}

.prompt-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.prompt-editor,
.import-editor {
  display: block;
  width: 100%;
  padding: 12px 16px;
  border: none;
  background: var(--surface);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.6;
  resize: none;
  outline: none;
  white-space: pre;
  overflow: auto;

  &:focus {
    box-shadow: inset 0 0 0 2px var(--focus-ring);
  }

  &::selection {
    background: var(--primary-soft);
  }

  &::placeholder {
    color: var(--muted);
  }
}

.prompt-editor {
  height: 35vh;
  border-radius: 0 0 var(--radius-card) var(--radius-card);
}

.import-editor {
  height: 35vh;
}

.import-message {
  padding: 8px 16px;
  font-size: 12px;
  color: var(--positive);
  border-top: 1px solid var(--line);
  word-break: break-word;

  &.error {
    color: var(--negative);
  }
}
</style>
