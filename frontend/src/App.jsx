import { useState, useEffect } from 'react'

function App() {
  const [bills, setBills] = useState([])
  const [title, setTitle] = useState('')

  useEffect(() => {
    fetch('http://localhost:5001/bills')
      .then(response => response.json())
      .then(data => setBills(data))
  }, [])

  function handleSubmit(event) {
    event.preventDefault()
    fetch('http://localhost:5001/bills', {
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
          <li key={bill.id}>{bill.title}</li>
        ))}
      </ul>
    </div>
  )
}

export default App