import { useState, useEffect } from 'react'
import BillDetail from './BillDetail'
import { API } from './config'

function App() {
  const [bills, setBills] = useState([])
  const [title, setTitle] = useState('')
  const [selectedId, setSelectedId] = useState(null)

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
              onClick={() => setSelectedId(bill.id)}
            >
              {bill.title}
            </button>
          </li>
        ))}
      </ul>

      {selectedId && <BillDetail billId={selectedId} />}
    </div>
  )
}

export default App