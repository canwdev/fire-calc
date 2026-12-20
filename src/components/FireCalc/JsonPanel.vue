<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { json } from '@codemirror/lang-json'
import { basicSetup, EditorView } from 'codemirror'
import { financialStoreKey } from './types'

const store = inject(financialStoreKey)!
const { data } = store

const raw = ref(JSON.stringify(data.value, null, 2))
const error = ref('')
const editorRef = ref<HTMLDivElement>()

let view: EditorView | undefined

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
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          raw.value = update.state.doc.toString()
          error.value = ''
        }
      }),
      EditorView.theme({
        '&': { height: '70vh', fontSize: '12px' },
        '.cm-scroller': {
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          lineHeight: '1.5',
        },
        '&.cm-focused': { outline: 'none' },
      }),
    ],
  })
})

onBeforeUnmount(() => {
  view?.destroy()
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
            <button v-if="dirty" class="a-button save" @click="save">保存</button>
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

.save {
  margin-left: auto;
  border-color: #5070dd;
  color: #5070dd;

  &:hover {
    background: #eef1ff;
  }
}

.json-error {
  font-size: 11px;
  color: #c0392b;
}

.json-editor {
  border-radius: 0 0 8px 8px;
  overflow: hidden;
}
</style>
