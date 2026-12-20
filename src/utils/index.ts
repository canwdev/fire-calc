// 格式化 key -> label
export function formatLabel(key: string) {
  const words = key.split(/(?=[A-Z])/)
  return words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

// 将 n 个月转换为 x 年 y 月
export function convertMonthsToYearsAndMonths(months: string | number) {
  const totalMonths = Math.trunc(Number(months) || 0)
  const years = Math.floor(totalMonths / 12)
  const remainingMonths = totalMonths % 12

  let result = ''
  if (years !== 0) {
    result += `${years}年`
  }
  if (remainingMonths !== 0) {
    result += `${remainingMonths}月`
  }
  if (!result) {
    result = '初始'
  }
  return result
}

export function numberWithCommas(num: string | number) {
  const value = Number(num)
  // 如果输入不是有效数字，返回原样或处理异常
  if (Number.isNaN(value))
    return num.toString()

  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function downloadJson(content: string, filename = 'download.json') {
  const blob = new Blob([content], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function uploadJson() {
  return new Promise((r, j) => {
    const i = document.createElement('input')
    i.type = 'file'
    i.accept = 'application/json'
    i.onchange = (e) => {
      const f = (e.target as HTMLInputElement | null)?.files?.[0]
      if (!f) { j('No file'); document.body.removeChild(i); return }
      const R = new FileReader()
      R.onload = (ev) => {
        const result = ev.target?.result
        if (typeof result !== 'string') { j('Read error'); document.body.removeChild(i); return }
        try { r(JSON.parse(result)) }
        catch { j('Invalid JSON') }
        document.body.removeChild(i)
      }
      R.onerror = () => { j('Read error'); document.body.removeChild(i) }
      R.readAsText(f)
    }
    document.body.appendChild(i)
    i.click()
  })
}
