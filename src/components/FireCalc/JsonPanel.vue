<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { json } from '@codemirror/lang-json'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Compartment } from '@codemirror/state'
import { tags } from '@lezer/highlight'
import { basicSetup, EditorView } from 'codemirror'
import type { ITheme } from '@/theme'
import { useTheme } from '@/theme'
import { financialStoreKey } from './types'

const store = inject(financialStoreKey)!
const { data } = store
const { theme } = useTheme()

const raw = ref(JSON.stringify(data.value, null, 2))
const error = ref('')
const editorRef = ref<HTMLDivElement>()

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
      <div class="col" />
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
</style>
