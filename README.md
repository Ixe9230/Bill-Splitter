# Bill Splitter

A web app that splits a restaurant bill among a group. It handles shared items, tax, tip, and unequal upfront payments, and works out who owes whom.

Built with a Flask REST API, a SQLite database, and a React frontend.

## Features

- Create bills and add items, recording who shared each one
- Record who paid what upfront, including several payments from the same person
- Enter the tip as a dollar amount, with one-click buttons for 15%, 18%, and 20%
- See each person's balance and the payments that settle the bill
- A warning when the payments don't match the bill total
- JSON input validation with clear error messages and HTTP status codes

## Tech stack

- Python 3, Flask, Flask-SQLAlchemy, Flask-CORS
- SQLite
- React (Vite)
- pytest

## How it works

1. Each item's price is split evenly among the people who shared it.
2. Tax is applied to each person's own subtotal.
3. The tip is a dollar amount, split in proportion to what each person ordered.
4. What each person already paid is subtracted from what they owe. A positive balance means the person still owes money, and a negative balance means they are owed money.
5. A matching step pairs people who owe with people who are owed and produces the payments that settle the bill.

The settlement math lives in `settlement.py` and has no Flask or database code in it, so it can be tested on its own.

## Running it

Backend:

```bash
git clone https://github.com/Ixe9230/Bill-Splitter.git
cd Bill-Splitter
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

python app.py                  # creates the database (run once)
flask run --debug --port 5001  # starts the API
```

Frontend (in a second terminal):

```bash
cd frontend
npm install
npm run dev
```

The API runs at `http://127.0.0.1:5001` and the app at `http://localhost:5173`.

## Running the tests

```bash
python -m pytest tests
```

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/bills` | Create a bill |
| GET | `/bills` | List all bills |
| GET | `/bills/<id>` | One bill with its items, who shares each, and its payments |
| PUT | `/bills/<id>/tip` | Set the tip amount for a bill |
| POST | `/bills/<id>/items` | Add an item to a bill |
| POST | `/bills/<id>/payments` | Record a payment |
| GET | `/bills/<id>/settlement` | Balances and the payments that settle the bill |
| POST | `/people` | Create a person |
| GET | `/people` | List all people |

Errors come back as JSON, like `{"error": "bill not found"}`, with one of these status codes:

| Code | Meaning |
|---|---|
| 201 | Created |
| 400 | Invalid input |
| 404 | Bill not found |
| 409 | That name already exists |

### Request bodies

Create a bill (`tax_rate` is optional and defaults to 0.13, as a number between 0 and 1):

```json
{"title": "Dinner Out", "tax_rate": 0.13}
```

Set the tip in dollars (0 or more):

```json
{"tip_amount": 9}
```

Add an item (people who do not exist yet are created automatically):

```json
{"name": "Pizza", "price": 24, "people": ["Alice", "Bob"]}
```

Record a payment:

```json
{"person": "Alice", "amount": 40}
```

### Example: a full dinner

A dinner with a $24 pizza shared by Alice and Bob, a $15 burger for Alice, and a $12 salad for Charlie, with 13% tax and a $9 tip. The total is $66.63. Alice paid $40 and Bob paid $26.63.

`GET /bills/1/settlement` returns:

```json
{
  "balances": {"Alice": -4.73, "Bob": -10.95, "Charlie": 15.68},
  "bill_id": 1,
  "transfers": [
    {"amount": 4.73, "from": "Charlie", "to": "Alice"},
    {"amount": 10.95, "from": "Charlie", "to": "Bob"}
  ]
}
```

Alice and Bob overpaid, so they are owed money, and Charlie owes the rest.

## Database

Four tables plus a junction table:

- `person`: id, name (unique)
- `bill`: id, title, tax_rate, tip_amount
- `item`: id, name, price, bill_id (foreign key to `bill`)
- `payment`: id, amount_paid, person_id and bill_id (foreign keys)
- `item_shares`: person_id and item_id, a many-to-many link between people and items

A bill has many items and many payments (one-to-many). An item can be shared by many people, and a person can share many items (many-to-many).

Balances are not stored. They are calculated from the saved items, payments, and tip each time, so they cannot get out of sync with the data.

## Known limitations

- Money is stored as floats and rounded to cents. Splitting an amount that does not divide evenly can leave a difference of a cent. Storing integer cents or using `Decimal` would fix this.
- Items, payments, and bills cannot be edited or deleted yet.
- Names are unique across the whole database, so two different people with the same name count as one.
- There are no user accounts.
- There is no migration tool, so changing a table means altering the existing database by hand.

## Future work

- A name picker that suggests existing people and offers to create a new one
- Saved groups of people who eat together often
- One-time guests who are not saved
- Edit and delete endpoints
- Integer cents for money
- Deployment
