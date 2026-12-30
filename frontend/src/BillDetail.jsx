import { useState, useEffect } from 'react'

import { API } from './config'

function BillDetail({ billId }) {
  const [bill, setBill] = useState(null)
  const [settlement, setSettlement] = useState(null)
  const [people, setPeople] = useState([])
  const [tipInput, setTipInput] = useState('')
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')

  const [itemName, setItemName] = useState('')
  const [itemPrice, setItemPrice] = useState('')
  const [itemPeople, setItemPeople] = useState('')

  const [payPerson, setPayPerson] = useState('')
  const [payAmount, setPayAmount] = useState('')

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

    fetch(`${API}/people`)
      .then(response => response.json())
      .then(data => setPeople(data))
  }, [billId, version])

  function send(url, method, body, onSuccess) {
    setError('')
    fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(response => response.json().then(data => ({ ok: response.ok, data: data })))
      .then(result => {
        if (result.ok) {
          onSuccess()
          setVersion(v => v + 1)
        } else {
          setError(result.data.error)
        }
      })
  }

  function saveTip() {
    send(`${API}/bills/${billId}/tip`, 'PUT', { tip_amount: Number(tipInput) }, () => {})
  }

  function addItem(event) {
    event.preventDefault()
    const names = itemPeople
      .split(',')
      .map(name => name.trim())
      .filter(name => name !== '')
    send(
      `${API}/bills/${billId}/items`,
      'POST',
      { name: itemName, price: Number(itemPrice), people: names },
      () => {
        setItemName('')
        setItemPrice('')
        setItemPeople('')
      }
    )
  }

  function addPayment(event) {
    event.preventDefault()
    send(
      `${API}/bills/${billId}/payments`,
      'POST',
      { person: payPerson, amount: Number(payAmount) },
      () => {
        setPayPerson('')
        setPayAmount('')
      }
    )
  }

  if (bill === null || settlement === null) {
    return <p>Loading...</p>
  }

  const subtotal = bill.items.reduce((sum, item) => sum + item.price, 0)
  const gap = Object.values(settlement.balances).reduce((sum, b) => sum + b, 0)

  return (
    <div>
      <h2>{bill.title}</h2>

      {error !== '' && <p className="error">Error: {error}</p>}

      <h3>Items</h3>
      <ul>
        {bill.items.map(item => (
          <li key={item.id}>
            {item.name} - ${item.price.toFixed(2)} (shared by {item.people.join(', ')})
          </li>
        ))}
      </ul>
      <form onSubmit={addItem}>
        <input
          value={itemName}
          onChange={event => setItemName(event.target.value)}
          placeholder="Item name"
        />
        <input
          value={itemPrice}
          onChange={event => setItemPrice(event.target.value)}
          placeholder="Price"
        />
        <input
          value={itemPeople}
          onChange={event => setItemPeople(event.target.value)}
          placeholder="Shared by (Alice, Bob)"
        />
        <button type="submit">Add item</button>
      </form>
      {people.length > 0 && (
        <p>People so far: {people.map(p => p.name).join(', ')}</p>
      )}

      <h3>Payments</h3>
      <ul>
        {bill.payments.map(payment => (
          <li key={payment.id}>
            {payment.person} paid ${payment.amount.toFixed(2)}
          </li>
        ))}
      </ul>
      <form onSubmit={addPayment}>
        <input
          value={payPerson}
          onChange={event => setPayPerson(event.target.value)}
          placeholder="Who paid"
          list="people-list"
        />
        <datalist id="people-list">
          {people.map(p => (
            <option key={p.id} value={p.name} />
          ))}
        </datalist>
        <input
          value={payAmount}
          onChange={event => setPayAmount(event.target.value)}
          placeholder="Amount"
        />
        <button type="submit">Add payment</button>
      </form>

      <h3>Tip</h3>
      <p className="muted">Food total before tax: ${subtotal.toFixed(2)}</p>
      <div className="tip-presets">
        {[15, 18, 20].map(percent => (
          <button
            key={percent}
            onClick={() => setTipInput((subtotal * percent / 100).toFixed(2))}
          >
            <span className="tip-amount">${(subtotal * percent / 100).toFixed(2)}</span>
            <span className="tip-percent">{percent}%</span>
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
        <p className="warning">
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