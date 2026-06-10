// 状态管理
const state = {
  mode: 'pomodoro',
  timeLeft: 25 * 60,
  totalTime: 25 * 60,
  isRunning: false,
  pomodoroCount: 0,
  intervalId: null
}

// DOM 元素
const timerDisplay = document.getElementById('timer')
const statusText = document.getElementById('status-text')
const pomodoroCountDisplay = document.getElementById('pomodoro-count')
const startBtn = document.getElementById('start-btn')
const pauseBtn = document.getElementById('pause-btn')
const resetBtn = document.getElementById('reset-btn')
const modeBtns = document.querySelectorAll('.mode-btn')

// 时间配置
const timeConfig = {
  pomodoro: 25,
  short: 5,
  long: 15
}

// 状态文本配置
const statusConfig = {
  pomodoro: '番茄时间',
  short: '短休息',
  long: '长休息'
}

// 格式化时间显示
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 更新显示
function updateDisplay() {
  timerDisplay.textContent = formatTime(state.timeLeft)
  pomodoroCountDisplay.textContent = `已完成: ${state.pomodoroCount}`
}

// 播放提示音
function playNotificationSound() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)()

  // 创建振荡器
  const oscillator = audioContext.createOscillator()
  const gainNode = audioContext.createGain()

  oscillator.connect(gainNode)
  gainNode.connect(audioContext.destination)

  oscillator.frequency.value = 800
  oscillator.type = 'sine'

  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

  oscillator.start(audioContext.currentTime)
  oscillator.stop(audioContext.currentTime + 0.5)

  // 第二声
  setTimeout(() => {
    const osc2 = audioContext.createOscillator()
    const gain2 = audioContext.createGain()

    osc2.connect(gain2)
    gain2.connect(audioContext.destination)

    osc2.frequency.value = 1000
    osc2.type = 'sine'

    gain2.gain.setValueAtTime(0.3, audioContext.currentTime)
    gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

    osc2.start(audioContext.currentTime)
    osc2.stop(audioContext.currentTime + 0.5)
  }, 200)
}

// 发送通知
async function sendNotification() {
  const title = statusConfig[state.mode] + '结束'
  let body

  if (state.mode === 'pomodoro') {
    body = '做得好！休息一下吧。'
  } else {
    body = '休息结束，开始新的番茄时间！'
  }

  if (window.electronAPI) {
    await window.electronAPI.showNotification(title, body)
  }
}

// 计时器结束
function timerComplete() {
  stopTimer()

  playNotificationSound()
  sendNotification()

  if (state.mode === 'pomodoro') {
    state.pomodoroCount++
    updateDisplay()
  }

  // 自动切换到下一个模式
  if (state.mode === 'pomodoro') {
    // 每4个番茄后长休息
    if (state.pomodoroCount % 4 === 0) {
      switchMode('long')
    } else {
      switchMode('short')
    }
  } else {
    switchMode('pomodoro')
  }
}

// 倒计时
function tick() {
  state.timeLeft--

  if (state.timeLeft <= 0) {
    timerComplete()
    return
  }

  updateDisplay()
}

// 开始计时
function startTimer() {
  if (state.isRunning) return

  state.isRunning = true
  state.intervalId = setInterval(tick, 1000)

  startBtn.disabled = true
  pauseBtn.disabled = false
}

// 暂停计时
function stopTimer() {
  if (!state.isRunning) return

  state.isRunning = false
  clearInterval(state.intervalId)
  state.intervalId = null

  startBtn.disabled = false
  pauseBtn.disabled = true
}

// 重置计时器
function resetTimer() {
  stopTimer()
  state.timeLeft = state.totalTime
  updateDisplay()
}

// 切换模式
function switchMode(mode) {
  stopTimer()

  state.mode = mode
  state.totalTime = timeConfig[mode] * 60
  state.timeLeft = state.totalTime

  statusText.textContent = statusConfig[mode]

  // 更新按钮状态
  modeBtns.forEach(btn => {
    btn.classList.remove('active')
    if (btn.dataset.mode === mode) {
      btn.classList.add('active')
    }
  })

  // 更新背景颜色
  const colors = {
    pomodoro: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%)',
    short: 'linear-gradient(135deg, #4ecdc4 0%, #44b3ab 100%)',
    long: 'linear-gradient(135deg, #45b7d1 0%, #3da3bc 100%)'
  }
  document.body.style.background = colors[mode]

  updateDisplay()
}

// 事件监听
startBtn.addEventListener('click', startTimer)
pauseBtn.addEventListener('click', stopTimer)
resetBtn.addEventListener('click', resetTimer)

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    switchMode(btn.dataset.mode)
  })
})

// 初始化
updateDisplay()
