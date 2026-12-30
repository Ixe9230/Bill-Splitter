import { useState, useEffect, useRef } from 'react'
import BillDetail from './BillDetail'
import { API } from './config'

function Svg({ size = 18, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

function SearchIcon() {
  return (
    <Svg>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </Svg>
  )
}

function PlusIcon() {
  return (
    <Svg>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </Svg>
  )
}

function TrashIcon() {
  return (
    <Svg>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </Svg>
  )
}

function MoonIcon() {
  return (
    <Svg>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </Svg>
  )
}

function SunIcon() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </Svg>
  )
}

function ReceiptIcon() {
  return (
    <Svg>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
      <path d="M12 17.5v-11" />
    </Svg>
  )
}

function LogoIcon() {
  return (
    <Svg size={20}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <circle cx="12" cy="6" r="1.3" fill="currentColor" />
      <circle cx="12" cy="18" r="1.3" fill="currentColor" />
    </Svg>
  )
}

function Collapse({ open, children }) {
  const [mounted, setMounted] = useState(open)
  const outerRef = useRef(null)
  const innerRef = useRef(null)

  if (open && !mounted) {
    setMounted(true)
  }

  useEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) {
      return
    }
    if (!open) {
      outer.style.height = '0px'
      outer.style.opacity = '0'
      return
    }
    function update() {
      outer.style.height = inner.offsetHeight + 'px'
      outer.style.opacity = '1'
    }
    const observer = new ResizeObserver(update)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [open, mounted])

  useEffect(() => {
    if (open) {
      return
    }
    const timer = setTimeout(() => setMounted(false), 350)
    return () => clearTimeout(timer)
  }, [open])

  if (!mounted) {
    return null
  }

  return (
    <div className="collapse" ref={outerRef}>
      <div ref={innerRef}>{children}</div>
    </div>
  )
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') {
      return saved
    }
  } catch (e) {
    // storage not available, fall through
  }
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function App() {
  const [bills, setBills] = useState([])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [billToDelete, setBillToDelete] = useState(null)
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [createError, setCreateError] = useState('')
  const [theme, setTheme] = useState(getInitialTheme)

  function loadBills() {
    fetch(`${API}/bills`)
      .then(response => response.json())
      .then(data => setBills(data))
  }

  useEffect(() => {
    loadBills()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme', theme)
    } catch (e) {
      // storage not available, ignore
    }
  }, [theme])

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') {
        setAdding(false)
        setBillToDelete(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function openAdd() {
    setTitle('')
    setCreateError('')
    setAdding(true)
  }

  function handleCreate(event) {
    event.preventDefault()
    setCreateError('')
    fetch(`${API}/bills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title })
    })
      .then(response => response.json().then(data => ({ ok: response.ok, data: data })))
      .then(result => {
        if (result.ok) {
          setAdding(false)
          setSearch('')
          setSelectedId(result.data.id)
          loadBills()
        } else {
          setCreateError(result.data.error)
        }
      })
  }

  function confirmDelete() {
    const bill = billToDelete
    setBillToDelete(null)
    fetch(`${API}/bills/${bill.id}`, { method: 'DELETE' })
      .then(response => {
        if (response.ok) {
          setBills(bills.filter(b => b.id !== bill.id))
          if (selectedId === bill.id) {
            setSelectedId(null)
          }
        }
      })
  }

  function toggleBill(id) {
    setSelectedId(id === selectedId ? null : id)
  }

  const shown = bills
    .filter(bill => bill.title.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => b.id - a.id)

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <LogoIcon />
          </span>
          <span className="brand-name">
            BILL <span>SPLITTER</span>
          </span>
        </div>

        <nav>
          <button className="nav-item active">
            <ReceiptIcon />
            Bills
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button
            className="nav-item"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="page-head">
          <h1>Bills</h1>
          <label className="search">
            <SearchIcon />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search bills..."
            />
          </label>
          <button className="add-btn" onClick={openAdd}>
            Add Bill
            <PlusIcon />
          </button>
        </div>

        <div className="table">
          <div className="table-head">
            <span>Bill</span>
            <span className="col-people">People</span>
            <span className="col-items">Items</span>
            <span>Total</span>
            <span className="col-action">Action</span>
          </div>

          {shown.length === 0 && (
            <p className="empty">
              {bills.length === 0
                ? 'No bills yet. Click "Add Bill" to start one.'
                : 'No bills match your search.'}
            </p>
          )}

          {shown.map(bill => (
            <div key={bill.id} className="table-group">
              <div
                className={bill.id === selectedId ? 'table-row selected' : 'table-row'}
                role="button"
                tabIndex={0}
                onClick={() => toggleBill(bill.id)}
                onKeyDown={event => {
                  if (event.target !== event.currentTarget) {
                    return
                  }
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    toggleBill(bill.id)
                  }
                }}
              >
                <span className="cell-name">
                  <span className="truncate">{bill.title}</span>
                </span>
                <span className="col-people">{bill.people}</span>
                <span className="col-items">{bill.items}</span>
                <span>${bill.total.toFixed(2)}</span>
                <span className="col-action">
                  <button
                    className="icon-btn"
                    onClick={event => {
                      event.stopPropagation()
                      setBillToDelete(bill)
                    }}
                    title="Delete bill"
                    aria-label={`Delete ${bill.title}`}
                  >
                    <TrashIcon />
                  </button>
                </span>
              </div>

              <Collapse open={bill.id === selectedId}>
                <div className="detail">
                  <BillDetail billId={bill.id} onChange={loadBills} />
                </div>
              </Collapse>
            </div>
          ))}
        </div>
      </main>

      {adding && (
        <div className="overlay" onClick={() => setAdding(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            onClick={event => event.stopPropagation()}
          >
            <h2>New bill</h2>
            <form onSubmit={handleCreate}>
              <input
                autoFocus
                value={title}
                onChange={event => setTitle(event.target.value)}
                placeholder="Bill title, e.g. Friday sushi"
              />
              {createError !== '' && <p className="error">{createError}</p>}
              <div className="modal-buttons">
                <button type="button" onClick={() => setAdding(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary">
                  Create bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {billToDelete && (
        <div className="overlay" onClick={() => setBillToDelete(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            onClick={event => event.stopPropagation()}
          >
            <h2>Delete this bill?</h2>
            <p>
              "{billToDelete.title}" and all of its items and payments will be
              deleted. This can't be undone.
            </p>
            <div className="modal-buttons">
              <button onClick={() => setBillToDelete(null)}>Cancel</button>
              <button className="danger" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App