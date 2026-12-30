import { useState, useEffect } from 'react'
import BillDetail from './BillDetail'
import { API } from './config'

function App() {
  const [bills, setBills] = useState([])
  const [title, setTitle] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [billToDelete, setBillToDelete] = useState(null)

  useEffect(() => {
    fetch(`${API}/bills`)
      .then(response => response.json())
      .then(data => setBills(data))
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    fetch(`${API}/bills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title })
    })
      .then(response => response.json())
      .then(newBill => {
        if (newBill.id) {
          setBills([...bills, newBill])
          setTitle('')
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

  return (
    <div>
      <h1>Bill Splitter</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={title}
          onChange={event => setTitle(event.target.value)}
          placeholder="Bill title"
        />
        <button type="submit">Create bill</button>
      </form>
      <ul>
        {bills.map(bill => (
          <li key={bill.id}>
            <button
              className={bill.id === selectedId ? 'selected' : ''}
              onClick={() => setSelectedId(bill.id === selectedId ? null : bill.id)}
            >
              {bill.title}
            </button>
            <button
              className="delete"
              onClick={() => setBillToDelete(bill)}
              title="Delete bill"
              aria-label={`Delete ${bill.title}`}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      {selectedId && <BillDetail billId={selectedId} />}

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