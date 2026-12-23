const paybackTool = (() => {
  let activeFrame = null
  let bound = false

  function bindMessages() {
    if (bound) return
    bound = true
    window.addEventListener('message', (event) => {
      if (!activeFrame || event.source !== activeFrame.contentWindow) return
      if (event.data?.type !== 'payback-calculator-height') return
      const height = Number(event.data.height)
      if (Number.isFinite(height) && activeFrame.isConnected)
        activeFrame.style.height = Math.max(980, Math.ceil(height + 8)) + 'px'
    })
  }

  function mount(container) {
    bindMessages()
    const frame = document.createElement('iframe')
    frame.className = 'pbFrame'
    frame.title = '充电场站静态回收期快速计算工具'
    frame.src = 'payback-calculator.html?v=1.8.0'
    frame.loading = 'eager'
    activeFrame = frame
    container.replaceChildren(frame)
  }

  return { mount }
})()
