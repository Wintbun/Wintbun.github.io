export {}
type Step = { name: string; url: string; note: string; done: boolean }
type Board = { id: string; name: string; items: Step[] }
type State = { version: 1; active: string; boards: Board[] }
const KEY = 'rabbit:workbench:v1'
const panel = document.querySelector<HTMLDetailsElement>('#workbench')!
const select = document.querySelector<HTMLSelectElement>('#workbench-select')!
const nameInput = document.querySelector<HTMLInputElement>('#workbench-name')!
const items = document.querySelector<HTMLOListElement>('#workbench-items')!
const notice = document.querySelector<HTMLElement>('#workbench-status')!
const incoming = document.querySelector<HTMLElement>('#workbench-incoming')!
let candidate: Board | null = null
const uid = () => crypto.randomUUID()
function parseBoard(value: unknown): Board {
  if (!value || typeof value !== 'object') throw Error('Invalid board')
  const raw = value as Record<string, unknown>
  if (
    typeof raw.name !== 'string' ||
    !raw.name.trim() ||
    raw.name.length > 36 ||
    !Array.isArray(raw.items) ||
    raw.items.length > 40
  )
    throw Error('Invalid board')
  const seen = new Set<string>()
  const steps = raw.items.map((value: unknown): Step => {
    if (!value || typeof value !== 'object') throw Error('Invalid step')
    const step = value as Record<string, unknown>
    if (
      typeof step.name !== 'string' ||
      !step.name.trim() ||
      step.name.length > 300 ||
      typeof step.url !== 'string' ||
      step.url.length > 2048 ||
      typeof step.note !== 'string' ||
      step.note.length > 240
    )
      throw Error('Invalid step')
    const url = new URL(step.url)
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      seen.has(url.href)
    )
      throw Error('Invalid URL')
    seen.add(url.href)
    return { name: step.name, url: url.href, note: step.note, done: step.done === true }
  })
  return {
    id: typeof raw.id === 'string' && /^[\w-]{1,64}$/.test(raw.id) ? raw.id : uid(),
    name: raw.name.trim(),
    items: steps
  }
}
function initial(): State {
  const board = { id: uid(), name: '常用清单', items: [] }
  return { version: 1, active: board.id, boards: [board] }
}
function read(): State {
  const text = localStorage.getItem(KEY)
  if (!text) return initial()
  const raw = JSON.parse(text)
  if (
    raw.version !== 1 ||
    !Array.isArray(raw.boards) ||
    !raw.boards.length ||
    raw.boards.length > 20
  )
    throw Error('Invalid backup')
  const boards = raw.boards.map(parseBoard)
  if (new Set(boards.map((b: Board) => b.id)).size !== boards.length) throw Error('Duplicate ids')
  return {
    version: 1,
    active: boards.some((b: Board) => b.id === raw.active) ? raw.active : boards[0].id,
    boards
  }
}
let state: State
let recovery = false
let deleted: Board | null = null
try {
  state = read()
} catch {
  state = initial()
  recovery = true
  notice.textContent = '原清单无法读取，原数据仍保留。请先导出备份；当前修改暂不保存。'
}
const active = () => state.boards.find((board) => board.id === state.active)!
function save(message = '') {
  if (recovery) {
    notice.textContent = '原数据仍保留，当前修改暂不保存。请先导出备份。'
    syncPins()
    return
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    notice.textContent = message
  } catch {
    notice.textContent = '浏览器未能保存清单。请导出备份，避免关闭页面后丢失。'
  }
  syncPins()
  document.querySelector('#workbench-count')!.textContent = String(active().items.length)
}
function syncPins() {
  const urls = new Set(active().items.map((step) => step.url))
  document.querySelectorAll<HTMLElement>('.entry-shell').forEach((shell) => {
    const link = shell.querySelector<HTMLAnchorElement>('.portal-entry')!
    const button = shell.querySelector<HTMLButtonElement>('.entry-pin')!
    const added = urls.has(link.href)
    button.textContent = added ? '✓' : '＋'
    button.setAttribute('aria-pressed', String(added))
    button.setAttribute(
      'aria-label',
      `${added ? '从当前清单移除' : '加入当前清单'}：${link.querySelector('strong')!.textContent}`
    )
  })
}
function button(label: string, text: string, action: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = text
  button.setAttribute('aria-label', label)
  button.addEventListener('click', action)
  return button
}
function render() {
  select.replaceChildren(
    ...state.boards.map((board) => {
      const option = document.createElement('option')
      option.value = board.id
      option.textContent = board.name
      return option
    })
  )
  select.value = state.active
  nameInput.value = active().name
  const board = active()
  items.replaceChildren(
    ...board.items.map((step, index) => {
      const row = document.createElement('li')
      row.className = step.done ? 'is-done' : ''
      const check = document.createElement('input')
      check.type = 'checkbox'
      check.checked = step.done
      check.setAttribute('aria-label', '完成：' + step.name)
      check.addEventListener('change', () => {
        step.done = check.checked
        row.classList.toggle('is-done', step.done)
        progress()
        save()
      })
      const content = document.createElement('div')
      content.className = 'step-content'
      const link = document.createElement('a')
      link.href = step.url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = step.name
      const domain = document.createElement('small')
      domain.textContent = new URL(step.url).hostname
      const note = document.createElement('input')
      note.type = 'text'
      note.maxLength = 240
      note.value = step.note
      note.placeholder = '写个用途或下一步'
      note.setAttribute('aria-label', step.name + ' 的备注')
      note.addEventListener('input', () => {
        step.note = note.value
        save()
      })
      content.append(link, domain, note)
      const controls = document.createElement('div')
      controls.className = 'step-controls'
      const move = (offset: number) => {
        const next = index + offset
        ;[board.items[index], board.items[next]] = [board.items[next], board.items[index]]
        save()
        render()
        items.children[next]
          .querySelector<HTMLButtonElement>(offset < 0 ? '[data-up]' : '[data-down]')
          ?.focus()
      }
      const up = button('上移：' + step.name, '↑', () => move(-1))
      up.dataset.up = ''
      up.disabled = index === 0
      const down = button('下移：' + step.name, '↓', () => move(1))
      down.dataset.down = ''
      down.disabled = index === board.items.length - 1
      const remove = button('移除：' + step.name, '×', () => {
        board.items.splice(index, 1)
        save('已移除 ' + step.name)
        render()
        items.children[Math.min(index, board.items.length - 1)]
          ?.querySelector<HTMLAnchorElement>('a')
          ?.focus()
      })
      controls.append(up, down, remove)
      row.append(check, content, controls)
      return row
    })
  )
  document.querySelector<HTMLElement>('#workbench-empty')!.hidden = board.items.length > 0
  document.querySelector<HTMLButtonElement>('#workbench-reset')!.disabled = !board.items.some(
    (step) => step.done
  )
  document.querySelector<HTMLButtonElement>('#workbench-share')!.disabled = !board.items.length
  document.querySelector('#workbench-count')!.textContent = String(board.items.length)
  progress()
  syncPins()
}
function progress() {
  const board = active()
  document.querySelector('#workbench-progress')!.textContent =
    `${board.items.filter((step) => step.done).length} / ${board.items.length} 已完成`
  document.querySelector<HTMLButtonElement>('#workbench-reset')!.disabled = !board.items.some(
    (step) => step.done
  )
  const next = board.items.find((step) => !step.done)
  const link = document.querySelector<HTMLAnchorElement>('#workbench-next')!
  link.hidden = !next
  if (next) {
    link.href = next.url
    link.textContent = '下一步：' + next.name + ' ↗'
    link.title = next.note || next.url
  } else link.removeAttribute('href')
}
document.addEventListener('directory:render', syncPins)
document.addEventListener('click', (event) => {
  const pin = (event.target as Element).closest<HTMLButtonElement>('.entry-pin')
  if (!pin) return
  const link = pin.parentElement!.querySelector<HTMLAnchorElement>('.portal-entry')!
  const board = active(),
    index = board.items.findIndex((step) => step.url === link.href)
  if (index >= 0) board.items.splice(index, 1)
  else {
    if (board.items.length >= 40) {
      panel.open = true
      notice.textContent = '每份清单最多 40 个网站，可新建另一份清单。'
      return
    }
    board.items.push({
      name: link.querySelector('strong')!.textContent!,
      url: link.href,
      note: '',
      done: false
    })
  }
  save(index >= 0 ? '已从清单移除' : `已加入「${board.name}」`)
  render()
  // Keep the directory in place. Open the panel when the user wants to arrange steps.
})
select.addEventListener('change', () => {
  state.active = select.value
  save()
  render()
})
nameInput.addEventListener('change', () => {
  const value = nameInput.value.trim()
  if (!value) {
    nameInput.value = active().name
    return
  }
  active().name = value
  save()
  render()
})
document.querySelector('#workbench-new')!.addEventListener('submit', (event) => {
  event.preventDefault()
  if (state.boards.length >= 20) {
    notice.textContent = '最多保存 20 份清单。'
    return
  }
  const input = document.querySelector<HTMLInputElement>('#workbench-new-name')!,
    name = input.value.trim()
  if (!name) return
  const board = { id: uid(), name, items: [] }
  state.boards.push(board)
  state.active = board.id
  save('清单已创建')
  render()
  input.value = ''
  nameInput.focus()
})
document.querySelector('#workbench-reset')!.addEventListener('click', () => {
  active().items.forEach((step) => (step.done = false))
  save('完成状态已重置')
  render()
})
document.querySelector('#workbench-export')!.addEventListener('click', () => {
  let content = JSON.stringify(state, null, 2)
  if (recovery) {
    try {
      content = localStorage.getItem(KEY) || content
    } catch {}
  }
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'rabbit-workbench.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})
document.querySelector('#workbench-delete')!.addEventListener('click', () => {
  deleted = active()
  state.boards = state.boards.filter((board) => board.id !== deleted!.id)
  if (!state.boards.length) state = initial()
  else state.active = state.boards[0].id
  save('清单已删除，可撤销')
  render()
  document.querySelector<HTMLButtonElement>('#workbench-undo')!.hidden = false
})
document.querySelector('#workbench-undo')!.addEventListener('click', () => {
  if (!deleted) return
  if (state.boards.length >= 20) {
    notice.textContent = '清单已达上限，请先移除一份清单再撤销。'
    return
  }
  state.boards.push(deleted)
  state.active = deleted.id
  deleted = null
  save('已恢复清单')
  render()
  document.querySelector<HTMLButtonElement>('#workbench-undo')!.hidden = true
})
function preview(board: Board) {
  candidate = { ...board, id: uid(), items: board.items.map((step) => ({ ...step, done: false })) }
  panel.open = true
  incoming.hidden = false
  document.querySelector('#workbench-incoming-sites')!.replaceChildren(
    ...board.items.map((step) => {
      const row = document.createElement('li')
      row.textContent = step.name + ' · ' + new URL(step.url).hostname
      return row
    })
  )
  document.querySelector('#workbench-incoming-description')!.textContent =
    `待导入：「${board.name}」，${board.items.length} 个网站。将保存为一份新清单。`
}
document
  .querySelector<HTMLInputElement>('#workbench-import')!
  .addEventListener('change', async (event) => {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0]
    if (!file) return
    try {
      if (file.size > 512000) throw Error('Too large')
      const raw = JSON.parse(await file.text())
      if (
        raw.version !== 1 ||
        !Array.isArray(raw.boards) ||
        !raw.boards.length ||
        raw.boards.length > 20
      )
        throw Error('Invalid backup')
      const boards = raw.boards.map(parseBoard)
      if (state.boards.length + boards.length > 20) throw Error('Too many lists')
      boards.forEach((board: Board) => {
        board.id = uid()
        state.boards.push(board)
      })
      state.active = boards[0].id
      save('备份已合并，原有清单保留')
      render()
    } catch {
      notice.textContent = '备份无法导入：请使用本站导出的 JSON 文件，合并后不能超过 20 份清单。'
    } finally {
      input.value = ''
    }
  })
document.querySelector('#workbench-share')!.addEventListener('click', async () => {
  try {
    const board = active(),
      snapshot = {
        name: board.name,
        items: board.items.map(({ name, url, note }) => ({ name, url, note, done: false }))
      }
    const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
    let binary = ''
    bytes.forEach((byte) => (binary += String.fromCharCode(byte)))
    const url = new URL(location.href)
    url.hash = 'list=' + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    if (url.href.length > 16000) {
      notice.textContent = '分享内容较长，请用导出备份分享。'
      return
    }
    await navigator.clipboard.writeText(url.href)
    notice.textContent = '分享链接已复制，包含此清单的网址和备注。'
  } catch {
    notice.textContent = '浏览器未允许复制，请用导出备份分享。'
  }
})
document.querySelector('#workbench-accept')!.addEventListener('click', () => {
  if (!candidate) return
  if (state.boards.length >= 20) {
    notice.textContent = '已达 20 份清单上限。'
    return
  }
  state.boards.push(candidate)
  state.active = candidate.id
  candidate = null
  incoming.hidden = true
  save('清单已导入')
  render()
  history.replaceState(null, '', location.pathname + location.search)
})
document.querySelector('#workbench-dismiss')!.addEventListener('click', () => {
  candidate = null
  incoming.hidden = true
  history.replaceState(null, '', location.pathname + location.search)
})
function readShare() {
  if (!location.hash.startsWith('#list=')) return
  try {
    const encoded = location.hash.slice(6)
    if (encoded.length > 16000 || !/^[\w-]+$/.test(encoded)) throw Error('Invalid link')
    const binary = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    preview(parseBoard(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))))
  } catch {
    panel.open = true
    notice.textContent = '这份分享链接无效，原有清单未变。'
  }
}
window.addEventListener('hashchange', readShare)
window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return
  try {
    state = read()
    render()
    notice.textContent = '清单已同步另一标签页的修改。'
  } catch {
    notice.textContent = '另一标签页的清单无法读取，当前内容保留。'
  }
})
render()
readShare()
