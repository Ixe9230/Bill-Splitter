import { useState, useEffect } from 'react'

const API = 'http://localhost:5001'

function BillDetail({ billId }) {
  const [bill, setBill] = useState(null)
  const [settlement, setSettlement] = useState(null)
  const [tipInput, setTipInput] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    fetch(`${API}/bills/${billId}`)
      .then(response => response.json())
      .then(data => {
        setBill(data)
        setTipInput(String(data.tip_amount))
      })

    fetch(`${API}/bills/${billId}/settlement`)
      .then(response => response.json())
      .then(data => setSettlement(data))
  }, [billId, version])

  function saveTip() {
    fetch(`${API}/bills/${billId}/tip`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tip_amount: Number(tipInput) })
    })
      .then(response => response.json())
      .then(() => setVersion(v => v + 1))
  }

  if (bill === null || settlement === null) {
    return <p>Loading...</p>
  }

  const subtotal = bill.items.reduce((sum, item) => sum + item.price, 0)
  const gap = Object.values(settlement.balances).reduce((sum, b) => sum + b, 0)

  return (
    <div>
      <h2>{bill.title}</h2>

      <h3>Items</h3>
      <ul>
        {bill.items.map(item => (
          <li key={item.id}>
            {item.name} - ${item.price.toFixed(2)} (shared by {item.people.join(', ')})
          </li>
        ))}
      </ul>

      <h3>Payments</h3>
      <ul>
        {bill.payments.map(payment => (
          <li key={payment.id}>
            {payment.person} paid ${payment.amount.toFixed(2)}
          </li>
        ))}
      </ul>

      <h3>Tip</h3>
      <p>Food total before tax: ${subtotal.toFixed(2)}</p>
      <div>
        {[15, 18, 20].map(percent => (
          <button
            key={percent}
            onClick={() => setTipInput((subtotal * percent / 100).toFixed(2))}
          >
            {percent}% = ${(subtotal * percent / 100).toFixed(2)}
          </button>
        ))}
      </div>
      <div>
        $
        <input
          value={tipInput}
          onChange={event => setTipInput(event.target.value)}
        />
        <button onClick={saveTip}>Save tip</button>
      </div>

      <h3>Who owes who</h3>
      {Math.abs(gap) > 0.01 && (
        <p>
          Heads up: payments are ${Math.abs(gap).toFixed(2)}{' '}
          {gap > 0 ? 'short of' : 'over'} the bill total.
        </p>
      )}
      {settlement.transfers.length === 0 ? (
        <p>Nothing to settle yet.</p>
      ) : (
        <ul>
          {settlement.transfers.map((t, index) => (
            <li key={index}>
              {t.from} pays {t.to} ${t.amount.toFixed(2)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default BillDetail