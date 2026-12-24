import { useState, useEffect } from 'react'

function App() {
  const [bills, setBills] = useState([])

  useEffect(() => {
    fetch('http://localhost:5001/bills')
      .then(response => response.json())
      .then(data => setBills(data))
  }, [])

  return (
    <div>
      <h1>Bill Splitter</h1>
      <ul>
        {bills.map(bill => (
          <li key={bill.id}>{bill.title}</li>
        ))}
      </ul>
    </div>
  )
}

export default App