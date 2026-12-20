import type { Chart } from './echartsRuntime'

export type { Chart } from './echartsRuntime'

/**
 * 等容器有实际尺寸后再按需加载 ECharts 并初始化，同时监听容器尺寸变化自动 resize。
 *
 * - 未激活的标签页和默认隐藏的卡片 clientWidth / clientHeight 为 0，
 *   此时不初始化，避免「Can't get DOM width or height」警告。
 * - ECharts 通过动态 import 拆分为独立异步 chunk，不进入首屏主包。
 * - 初始化后保留 ResizeObserver：移动端布局变化、标签页切换后需要 resize。
 *
 * @param el 图表容器
 * @param onReady 容器可见、图表创建后的回调（在此处 setOption）
 * @returns 清理函数：停止观察并销毁图表
 */
export function initChartWhenReady(el: HTMLElement, onReady: (chart: Chart) => void): () => void {
  let chart: Chart | null = null
  let observer: ResizeObserver | null = null
  let disposed = false
  let loading = false
  let lastW = 0
  let lastH = 0

  async function createChart() {
    if (chart || loading || disposed)
      return
    loading = true
    try {
      const { initChart } = await import('./echartsRuntime')
      if (disposed)
        return
      const w = el.clientWidth
      const h = el.clientHeight
      // 异步加载期间容器可能已被隐藏，等下次可见时再初始化
      if (!w || !h)
        return
      lastW = w
      lastH = h
      chart = initChart(el)
      onReady(chart)
    }
    finally {
      loading = false
    }
  }

  function handleSize() {
    const w = el.clientWidth
    const h = el.clientHeight

    // 容器不可见（display:none）时不动图表，既不初始化也不 resize 到 0
    if (!w || !h)
      return

    if (!chart) {
      void createChart()
      return
    }

    if (w === lastW && h === lastH)
      return
    lastW = w
    lastH = h
    chart.resize()
  }

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(handleSize)
    observer.observe(el)
  }
  // 标签页切换时会派发 resize，作为 ResizeObserver 之外的双保险
  window.addEventListener('resize', handleSize)
  handleSize()

  return () => {
    disposed = true
    observer?.disconnect()
    observer = null
    window.removeEventListener('resize', handleSize)
    chart?.dispose()
    chart = null
  }
}
