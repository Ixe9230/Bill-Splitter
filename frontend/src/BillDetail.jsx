import { useState, useEffect, useRef } from 'react'

import { API } from './config'

function Dropdown({ value, onChange, options, placeholder }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [pos, setPos] = useState({})
  const wrapRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!open) {
      return
    }
    function onPointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function onScrollOrResize(event) {
      if (
        event.target instanceof Node &&
        wrapRef.current &&
        wrapRef.current.contains(event.target)
      ) {
        return
      }
      setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [open])

  function openMenu() {
    const rect = triggerRef.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom - 12
    const above = rect.top - 12
    const wanted = Math.min(options.length * 38 + 12, 260)
    const goUp = below < wanted && above > below
    if (goUp) {
      setPos({
        left: rect.left,
        minWidth: rect.width,
        bottom: window.innerHeight - rect.top + 6,
        maxHeight: Math.min(260, above)
      })
    } else {
      setPos({
        left: rect.left,
        minWidth: rect.width,
        top: rect.bottom + 6,
        maxHeight: Math.min(260, below)
      })
    }
    setActive(Math.max(options.indexOf(value), 0))
    setOpen(true)
  }

  function choose(option) {
    onChange(option)
    setOpen(false)
    triggerRef.current.focus()
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        openMenu()
        return
      }
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive(i => (i + step + options.length) % options.length)
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault()
      if (active >= 0) {
        choose(options[active])
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className="dropdown" ref={wrapRef}>
      <button
        type="button"
        ref={triggerRef}
        className={open ? 'dropdown-trigger open' : 'dropdown-trigger'}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={value === '' ? 'placeholder' : ''}>
          {value === '' ? placeholder : value}
        </span>
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <ul className="dropdown-menu" role="listbox" style={pos}>
          {options.map((option, index) => (
            <li
              key={option}
              role="option"
              aria-selected={option === value}
              className={
                (index === active ? 'active ' : '') + (option === value ? 'selected' : '')
              }
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option)}
            >
              {option}
              {option === value && (
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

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

  const [showCalc, setShowCalc] = useState(false)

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

  const round2 = n => Math.round(n * 100) / 100
  const money = n => '$' + Math.abs(n).toFixed(2)
  const taxPercent = Math.round(bill.tax_rate * 1000) / 10

  const calc = Object.keys(settlement.balances).map(name => {
    const lines = bill.items
      .filter(item => item.people.includes(name))
      .map(item => ({
        name: item.name,
        price: item.price,
        count: item.people.length,
        share: item.price / item.people.length
      }))
    const food = lines.reduce((sum, line) => sum + line.share, 0)
    const paidIn = bill.payments
      .filter(p => p.person === name && p.amount > 0)
      .reduce((sum, p) => sum + p.amount, 0)
    const changeBack = bill.payments
      .filter(p => p.person === name && p.amount < 0)
      .reduce((sum, p) => sum - p.amount, 0)
    const paid = paidIn - changeBack
    const balance = settlement.balances[name]
    const owed = round2(balance + paid)

    const foodShown = round2(food)
    let taxShown = round2(food * bill.tax_rate)
    let tipShown = 0
    if (bill.tip_amount > 0) {
      tipShown = round2(owed - foodShown - taxShown)
      if (tipShown < 0) {
        taxShown = round2(taxShown + tipShown)
        tipShown = 0
      }
    } else {
      taxShown = round2(owed - foodShown)
    }

    return { name, lines, foodShown, taxShown, tipShown, paidIn, changeBack, paid, balance, owed }
  })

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
          <Dropdown
            value={payPerson}
            onChange={setPayPerson}
            options={bill.people.map(person => person.name)}
            placeholder="Who paid"
          />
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
            <Dropdown
              value={changePerson}
              onChange={setChangePerson}
              options={bill.people.map(person => person.name)}
              placeholder="Who took it back"
            />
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

      {bill.items.length > 0 && (
        <div className="calc-wrap">
          <button
            type="button"
            className={showCalc ? 'calc-toggle open' : 'calc-toggle'}
            onClick={() => setShowCalc(!showCalc)}
            aria-expanded={showCalc}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
            {showCalc ? 'Hide calculations' : 'Show calculations'}
          </button>

          <div className={showCalc ? 'calc open' : 'calc'} aria-hidden={!showCalc}>
            <div className="calc-inner">
              <div className="calc-body">
                <div>
                  Each item is split evenly between the people who shared it.
                  {bill.tax_rate > 0 && ` Tax (${taxPercent}%) is added to each person's food.`}
                  {bill.tip_amount > 0
                    ? ` The ${money(bill.tip_amount)} tip is split by how much food each person had.`
                    : ' No tip.'}
                </div>

                {calc.map(person => (
                  <div key={person.name} className="calc-person">
                    <strong>{person.name}</strong>
                    {person.lines.length === 0 && <div>Didn't share any items.</div>}
                    {person.lines.map((line, index) => (
                      <div key={index}>
                        {line.name}: {money(line.price)}
                        {line.count > 1 && ` ÷ ${line.count} = ${money(line.share)}`}
                      </div>
                    ))}
                    {person.lines.length > 0 && (
                      <div>
                        Food {money(person.foodShown)}
                        {person.taxShown > 0 && ` + tax ${money(person.taxShown)}`}
                        {person.tipShown > 0 && ` + tip ${money(person.tipShown)}`}
                        {' = '}
                        {money(person.owed)} owed
                      </div>
                    )}
                    <div>
                      {person.changeBack > 0
                        ? `Paid ${money(person.paidIn)}, took back ${money(person.changeBack)} as change = ${money(person.paid)} paid`
                        : `Paid ${money(person.paid)}`}
                    </div>
                    <div>
                      {money(person.owed)} owed − {money(person.paid)} paid →{' '}
                      {person.balance > 0.005
                        ? `owes ${money(person.balance)}`
                        : person.balance < -0.005
                          ? `is owed ${money(person.balance)}`
                          : 'all settled'}
                    </div>
                  </div>
                ))}

                <div className="calc-person">
                  {Math.abs(gap) <= 0.01
                    ? "Then the people who owe pay the people who are owed until everyone is at $0.00. All the balances add up to $0.00, so these payments settle the whole bill."
                    : "The balances don't add up to $0.00 yet because the payments don't match the bill total (see the note above), so these payments don't settle everything yet."}
                </div>
                <div>Amounts are rounded to the nearest cent, so they can be a cent off.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BillDetail