import { useState, useEffect } from 'react'

import { API } from './config'

function BillDetail({ billId, onChange }) {
  const [bill, setBill] = useState(null)
  const [settlement, setSettlement] = useState(null)
  const [tipInput, setTipInput] = useState('')
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')

  const [newPerson, setNewPerson] = useState('')

  const [itemName, setItemName] = useState('')
  const [itemPrice, setItemPrice] = useState('')
  const [itemPeople, setItemPeople] = useState([])

  const [payPerson, setPayPerson] = useState('')
  const [payAmount, setPayAmount] = useState('')

  const [changePerson, setChangePerson] = useState('')
  const [changeAmount, setChangeAmount] = useState('')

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
          onChange()
        } else {
          setError(result.data.error)
        }
      })
  }

  function saveTip() {
    send(`${API}/bills/${billId}/tip`, 'PUT', { tip_amount: Number(tipInput) }, () => {})
  }

  function addPerson(event) {
    event.preventDefault()
    send(`${API}/bills/${billId}/people`, 'POST', { name: newPerson }, () => {
      setNewPerson('')
    })
  }

  function removePerson(person) {
    send(`${API}/bills/${billId}/people/${person.id}`, 'DELETE', null, () => {})
  }

  function removePayment(payment) {
    send(`${API}/bills/${billId}/payments/${payment.id}`, 'DELETE', null, () => {})
  }

  function togglePerson(name) {
    setItemPeople(current =>
      current.includes(name) ? current.filter(n => n !== name) : [...current, name]
    )
  }

  function addItem(event) {
    event.preventDefault()
    const names = bill.people.map(p => p.name).filter(name => itemPeople.includes(name))
    if (names.length === 0) {
      setError('Pick who shared this item')
      return
    }
    send(
      `${API}/bills/${billId}/items`,
      'POST',
      { name: itemName, price: Number(itemPrice), people: names },
      () => {
        setItemName('')
        setItemPrice('')
        setItemPeople([])
      }
    )
  }

  function addPayment(event) {
    event.preventDefault()
    if (payPerson === '') {
      setError('Pick who paid')
      return
    }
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
  const overAmount = -gap
  const changeValue = changeAmount !== '' ? changeAmount : overAmount.toFixed(2)

  function recordChange(event) {
    event.preventDefault()
    if (changePerson === '') {
      setError('Pick who took the change back')
      return
    }
    send(
      `${API}/bills/${billId}/change`,
      'POST',
      { person: changePerson, amount: Number(changeValue) },
      () => {
        setChangePerson('')
        setChangeAmount('')
      }
    )
  }

  return (
    <div>
      {error !== '' && <p className="error">Error: {error}</p>}

      <h3>People</h3>
      {bill.people.length === 0 ? (
        <p className="muted">Nobody yet. Add everyone who's at the table.</p>
      ) : (
        <div className="chips">
          {bill.people.map(person => (
            <span key={person.id} className="chip">
              {person.name}
              <button
                type="button"
                onClick={() => removePerson(person)}
                aria-label={`Remove ${person.name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <form onSubmit={addPerson}>
        <input
          value={newPerson}
          onChange={event => setNewPerson(event.target.value)}
          placeholder="Add a person"
        />
        <button type="submit" className="primary">Add</button>
      </form>

      <h3>Items</h3>
      <ul>
        {bill.items.map(item => (
          <li key={item.id}>
            {item.name} - ${item.price.toFixed(2)} (shared by {item.people.join(', ')})
          </li>
        ))}
      </ul>
      {bill.people.length === 0 ? (
        <p className="muted">Add the people above before adding items.</p>
      ) : (
        <form onSubmit={addItem}>
          <div className="pick">
            <span className="muted">Shared by:</span>
            {bill.people.map(person => (
              <button
                type="button"
                key={person.id}
                className={itemPeople.includes(person.name) ? 'on' : ''}
                onClick={() => togglePerson(person.name)}
              >
                {person.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setItemPeople(bill.people.map(p => p.name))}
            >
              Everyone
            </button>
          </div>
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
          <button type="submit" className="primary">Add item</button>
        </form>
      )}

      <h3>Payments</h3>
      <ul>
        {bill.payments.map(payment => (
          <li key={payment.id} className="split">
            <span>
              {payment.amount >= 0
                ? `${payment.person} paid $${payment.amount.toFixed(2)}`
                : `${payment.person} took $${Math.abs(payment.amount).toFixed(2)} back as change`}
            </span>
            <button
              type="button"
              className="remove-btn"
              onClick={() => removePayment(payment)}
              aria-label="Remove this payment"
              title="Remove"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {bill.people.length === 0 ? (
        <p className="muted">Add the people above before adding payments.</p>
      ) : (
        <form onSubmit={addPayment}>
          <select
            value={payPerson}
            onChange={event => setPayPerson(event.target.value)}
          >
            <option value="">Who paid</option>
            {bill.people.map(person => (
              <option key={person.id} value={person.name}>
                {person.name}
              </option>
            ))}
          </select>
          <input
            value={payAmount}
            onChange={event => setPayAmount(event.target.value)}
            placeholder="Amount"
          />
          <button type="submit" className="primary">Add payment</button>
        </form>
      )}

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
      <div className="tip-row">
        $
        <input
          value={tipInput}
          onChange={event => setTipInput(event.target.value)}
        />
        <button className="primary" onClick={saveTip}>Save tip</button>
      </div>

      <h3>Who owes who</h3>
      {gap > 0.01 && (
        <p className="warning">
          Heads up: payments are ${gap.toFixed(2)} short of the bill total.
          Add the missing payment above.
        </p>
      )}
      {gap < -0.01 && (
        <div className="change-box">
          <p>
            Payments are ${overAmount.toFixed(2)} more than the bill total (tax and
            tip included). If part of that was a tip, raise the tip above. Anything
            else came back as change. Who took it?
          </p>
          <form onSubmit={recordChange}>
            <select
              value={changePerson}
              onChange={event => setChangePerson(event.target.value)}
            >
              <option value="">Who took it back</option>
              {bill.people.map(person => (
                <option key={person.id} value={person.name}>
                  {person.name}
                </option>
              ))}
            </select>
            <input
              value={changeValue}
              onChange={event => setChangeAmount(event.target.value)}
              placeholder="Amount"
            />
            <button type="submit" className="primary">Record change</button>
          </form>
        </div>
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