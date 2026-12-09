export {}
// Keep the complete directory as data, not thousands of hidden DOM nodes.
type Entry = {
  name: string
  url: string
  category: string
  subcategory: string
  description: string
  mark: string
  sourceCount: number
  sources: string[]
}
const query = document.querySelector<HTMLInputElement>('#portal-query')!
const sections = [...document.querySelectorAll<HTMLElement>('.portal-section')]
const searchStatus = document.querySelector<HTMLElement>('#search-status')!
const clear = document.querySelector<HTMLButtonElement>('#clear-query')!
const empty = document.querySelector<HTMLElement>('#empty-results')!
const menu = document.querySelector<HTMLButtonElement>('#sidebar-toggle')!
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const behavior = () => (reducedMotion.matches ? ('instant' as const) : ('smooth' as const))
let directory: Promise<(Entry & { search: string })[]> | undefined
let revision = 0
let timer: ReturnType<typeof setTimeout>
const limits = new Map<HTMLElement, number>()
const matches = new Map<HTMLElement, Entry[]>()

function load() {
  return (directory ??= fetch('/navigation.json', { signal: AbortSignal.timeout(12000) })
    .then(async (response) => {
      if (!response.ok) throw new Error('Directory unavailable')
      const data: Entry[] = await response.json()
      return data
        .sort((a, b) => b.sourceCount - a.sourceCount)
        .map((entry) => ({
          ...entry,
          search: [entry.name, entry.url, entry.category, entry.subcategory, entry.description]
            .join(' ')
            .toLowerCase()
        }))
    })
    .catch((error) => {
      directory = undefined
      throw error
    }))
}
function imageFallback(image: HTMLImageElement) {
  image.addEventListener(
    'error',
    () => {
      image.hidden = true
    },
    { once: true }
  )
  if (image.complete && image.naturalWidth === 0) image.hidden = true
}
document.querySelectorAll<HTMLImageElement>('.entry-icon img').forEach(imageFallback)
const template = document
  .querySelector<HTMLAnchorElement>('.portal-entry')!
  .cloneNode(true) as HTMLAnchorElement
function card(entry: Entry) {
  const element = template.cloneNode(true) as HTMLAnchorElement
  element.href = entry.url
  element.title = `${entry.name} · ${entry.url}${entry.sourceCount ? ` · ${entry.sourceCount} 站收录：${entry.sources.join('、')}` : ''}`
  element.dataset.sourceCount = String(entry.sourceCount)
  element.dataset.category = entry.category
  element.dataset.subcategory = entry.subcategory
  element.removeAttribute('data-search')
  element.querySelector('strong')!.textContent = entry.name
  element.querySelector('.entry-subcategory')!.textContent =
    (entry.sourceCount > 1 ? entry.sourceCount + '站收录 · ' : '') + entry.subcategory
  const icon = element.querySelector<HTMLElement>('.entry-icon')!
  icon.className =
    'entry-icon ' +
    ['blue', 'green', 'orange', 'purple', 'red'][
      [...entry.name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5
    ]
  icon.querySelector('span')!.textContent = entry.mark
  const image = icon.querySelector('img')!
  image.hidden = false
  image.addEventListener(
    'error',
    () => {
      image.hidden = true
    },
    { once: true }
  )
  image.src = 'https://icons.duckduckgo.com/ip3/' + new URL(entry.url).hostname + '.ico'
  const shell = document.createElement('div')
  shell.className = 'entry-shell'
  const pin = document.createElement('button')
  pin.type = 'button'
  pin.className = 'entry-pin'
  pin.textContent = '＋'
  pin.setAttribute('aria-label', '将 ' + entry.name + ' 加入当前清单')
  pin.setAttribute('aria-pressed', 'false')
  shell.append(element, pin)
  return shell
}
function render(section: HTMLElement, append = false) {
  const entries = matches.get(section) || []
  const grid = section.querySelector<HTMLElement>('.portal-grid')!
  const start = append ? grid.children.length : 0
  const limit = limits.get(section) || 12
  const fragment = document.createDocumentFragment()
  entries.slice(start, limit).forEach((entry) => fragment.append(card(entry)))
  if (append) grid.append(fragment)
  else grid.replaceChildren(fragment)
  document.dispatchEvent(new Event('directory:render'))
  const more = section.querySelector<HTMLButtonElement>('.load-more')!
  more.hidden = entries.length <= limit
  more.firstChild!.textContent = `显示更多 · 还有 ${Math.max(0, entries.length - limit)} 个 `
}
async function filter(reset = true) {
  const token = ++revision
  const term = query.value.trim().toLowerCase()
  clear.hidden = !term
  searchStatus.hidden = false
  searchStatus.textContent = term ? '搜索中…' : '加载中…'
  try {
    const entries = await load()
    if (token !== revision) return
    let total = 0
    sections.forEach((section) => {
      const selected =
        section.querySelector<HTMLElement>('.section-tab.active')!.dataset.subcategory
      const found = entries.filter(
        (entry) =>
          entry.category === section.dataset.category &&
          (term ? entry.search.includes(term) : entry.subcategory === selected)
      )
      matches.set(section, found)
      if (reset) limits.set(section, 12)
      section.hidden = found.length === 0
      section.classList.toggle('is-searching', !!term)
      section.querySelector('.section-count')!.textContent = String(
        term
          ? found.length
          : entries.filter((entry) => entry.category === section.dataset.category).length
      )
      render(section)
      total += found.length
    })
    empty.hidden = total !== 0
    searchStatus.hidden = !term
    searchStatus.textContent = term ? `找到 ${total} 条相关导航` : ''
  } catch {
    if (token !== revision) return
    searchStatus.hidden = false
    searchStatus.textContent = '目录暂时未能加载，已展示的链接仍可使用。请稍后重试。'
  }
}
// Begin downloading on intent; no directory JSON is needed for the initial view.
query.addEventListener(
  'focus',
  () => {
    void load().catch(() => {})
  },
  { once: true }
)
query.addEventListener('input', () => {
  ++revision
  clearTimeout(timer)
  timer = setTimeout(() => void filter(), 100)
})
query.addEventListener('search', () => {
  clearTimeout(timer)
  void filter()
})
document.querySelector('.portal-search')!.addEventListener('submit', (event) => {
  event.preventDefault()
  clearTimeout(timer)
  void filter().then(() => {
    if (query.value.trim())
      document.querySelector('#navigation-content')!.scrollIntoView({ behavior: behavior() })
  })
})
clear.addEventListener('click', () => {
  clearTimeout(timer)
  query.value = ''
  void filter()
  query.focus()
})
for (const section of sections) {
  section.querySelectorAll<HTMLButtonElement>('.section-tab').forEach((tab) =>
    tab.addEventListener('click', () => {
      clearTimeout(timer)
      section.querySelectorAll('.section-tab').forEach((button) => {
        button.classList.toggle('active', button === tab)
        button.setAttribute('aria-pressed', String(button === tab))
      })
      query.value = ''
      void filter()
    })
  )
  section
    .querySelector<HTMLButtonElement>('.load-more')!
    .addEventListener('click', async (event) => {
      const button = event.currentTarget as HTMLButtonElement
      const token = revision
      button.disabled = true
      try {
        if (!matches.has(section)) {
          const entries = await load()
          if (token !== revision) return
          const selected =
            section.querySelector<HTMLElement>('.section-tab.active')!.dataset.subcategory
          matches.set(
            section,
            entries.filter(
              (entry) =>
                entry.category === section.dataset.category && entry.subcategory === selected
            )
          )
        }
        const oldCount = section.querySelector('.portal-grid')!.children.length
        limits.set(section, (limits.get(section) || 12) + 24)
        render(section, true)
        // If the control disappears, keep keyboard focus near the new content.
        if (button.hidden)
          section
            .querySelectorAll<HTMLAnchorElement>('.portal-entry')
            [oldCount]?.focus({ preventScroll: true })
      } catch {
        searchStatus.hidden = false
        searchStatus.textContent = '目录暂时未能加载，请稍后重试。'
      } finally {
        button.disabled = false
      }
    })
}
const mobile = matchMedia('(max-width: 900px)')
const sidebar = document.querySelector<HTMLElement>('#portal-sidebar')!
function syncMenu() {
  const open = document.body.classList.contains('sidebar-open')
  menu.setAttribute(
    'aria-expanded',
    String(mobile.matches ? open : !document.body.classList.contains('sidebar-collapsed'))
  )
  sidebar.inert = mobile.matches && !open
}

function closeMenu() {
  document.body.classList.remove('sidebar-open')
  syncMenu()
}
menu.addEventListener('click', () => {
  document.body.classList.toggle(mobile.matches ? 'sidebar-open' : 'sidebar-collapsed')
  syncMenu()
})
mobile.addEventListener('change', closeMenu)
syncMenu()
document.querySelector('.sidebar-backdrop')!.addEventListener('click', closeMenu)
document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab' && mobile.matches && document.body.classList.contains('sidebar-open')) {
    const focusable = [menu, ...sidebar.querySelectorAll<HTMLAnchorElement>('a')]
    const first = focusable[0],
      last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }
  const editing =
    event.target instanceof Element &&
    event.target.closest('input, textarea, select, [contenteditable]')
  if (event.key === '/' && !editing && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault()
    query.focus()
  }
  if (event.key === 'Escape') {
    const wasOpen = document.body.classList.contains('sidebar-open')
    closeMenu()
    if (wasOpen) menu.focus()
    if (document.activeElement === query && query.value) {
      query.value = ''
      void filter()
    }
  }
})
document.querySelectorAll<HTMLAnchorElement>('.sidebar-link, .hero-shortcuts a').forEach((link) =>
  link.addEventListener('click', (event) => {
    closeMenu()
    if (query.value) {
      event.preventDefault()
      query.value = ''
      void filter().then(() =>
        document.querySelector(link.hash)?.scrollIntoView({ behavior: behavior() })
      )
    }
  })
)
const sideLinks = [...document.querySelectorAll<HTMLAnchorElement>('.sidebar-link')]
const observer = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
    if (visible)
      sideLinks.forEach((link) => {
        const active = link.hash === '#' + visible.target.id
        link.classList.toggle('active', active)
        if (active) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      })
  },
  { rootMargin: '-10% 0px -60% 0px' }
)
sections.forEach((section) => observer.observe(section))
document.querySelector('#portal-theme')!.addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch {}
})
document
  .querySelector('#back-to-top')!
  .addEventListener('click', () => window.scrollTo({ top: 0, behavior: behavior() }))
