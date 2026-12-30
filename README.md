# Bill Splitter

A web app that splits a restaurant bill among a group. It handles shared items, tax, tip, and unequal upfront payments, and works out who owes whom.

Built with a Flask REST API, a SQLite database, and a React frontend.

<p align="center">
  <img src="screenshots/bill-detail.png" alt="A bill open in Bill Splitter, showing people, items, payments, tip, and who owes who" width="800">
</p>

## Features

- Create bills, search them, and delete them (with an on-page confirmation)
- Every bill has its own list of people, so nothing is shared between bills
- Add items and pick who shared each one, or tap "Everyone"
- Record who paid what upfront, including several payments from the same person, and remove a payment if it was a mistake
- Enter the tip as a dollar amount, with one-click buttons for 15%, 18%, and 20%
- See each person's balance and the payments that settle the bill
- A warning when the payments are short of the bill total
- When the payments add up to more than the bill, record who took the leftover cash back as change
- A "Show calculations" section that explains each person's total step by step
- Dark and light mode, and a layout that works on a phone
- JSON input validation with clear error messages and HTTP status codes

## Screenshots

<p align="center">
  <img src="screenshots/bills-list.png" alt="The list of bills" width="800">
</p>

<p align="center">
  <img src="screenshots/calculations.png" alt="The step-by-step calculations for each person" width="800">
</p>

<p align="center">
  <img src="screenshots/light-mode.png" alt="Light mode" width="400">
  &nbsp;&nbsp;
  <img src="screenshots/mobile.png" alt="Phone layout" width="200">
</p>

## Tech stack

- Python 3, Flask, Flask-SQLAlchemy, Flask-CORS
- SQLite
- React (Vite), plain CSS
- pytest

## How it works

1. Each item's price is split evenly among the people who shared it.
2. Tax is applied to each person's own subtotal.
3. The tip is a dollar amount, split in proportion to what each person ordered.
4. What each person already paid is subtracted from what they owe. A positive balance means the person still owes money, and a negative balance means they are owed money.
5. A matching step pairs people who owe with people who are owed and produces the payments that settle the bill.

If the payments add up to more than the bill, the extra money has to have gone somewhere. Recording "who took the change back" saves it as a negative payment, so the balances add up to $0 again.

The settlement math lives in `settlement.py` and has no Flask or database code in it, so it can be tested on its own.

## Running it

Backend:

```bash
git clone https://github.com/Ixe9230/Bill-Splitter.git
cd Bill-Splitter
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

flask run --debug --port 5001  # starts the API (the database is created automatically)
```

Frontend (in a second terminal):

```bash
cd frontend
npm install
npm run dev
```

The API runs at `http://127.0.0.1:5001` and the app at `http://localhost:5173`. To point the frontend at a different API, set the `VITE_API_URL` environment variable.

## Running the tests

```bash
python -m pytest tests
```

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/bills` | Create a bill |
| GET | `/bills` | List all bills with their people count, item count, and total |
| GET | `/bills/<id>` | One bill with its people, items, who shares each, and its payments |
| DELETE | `/bills/<id>` | Delete a bill and everything on it |
| PUT | `/bills/<id>/tip` | Set the tip amount for a bill |
| POST | `/bills/<id>/people` | Add a person to a bill |
| DELETE | `/bills/<id>/people/<person_id>` | Remove a person from a bill |
| POST | `/bills/<id>/items` | Add an item to a bill |
| POST | `/bills/<id>/payments` | Record a payment |
| DELETE | `/bills/<id>/payments/<payment_id>` | Remove a payment |
| POST | `/bills/<id>/change` | Record change that someone took back |
| GET | `/bills/<id>/settlement` | Balances and the payments that settle the bill |
| POST | `/people` | Create a person |
| GET | `/people` | List all people |

Errors come back as JSON, like `{"error": "bill not found"}`, with one of these status codes:

| Code | Meaning |
|---|---|
| 201 | Created |
| 400 | Invalid input |
| 404 | Bill or payment not found |
| 409 | Name already exists, already on the bill, or the person is still on an item or payment |

### Request bodies

Create a bill (`tax_rate` is optional and defaults to 0.13, as a number between 0 and 1):

```json
{"title": "Dinner Out", "tax_rate": 0.13}
```

Set the tip in dollars (0 or more):

```json
{"tip_amount": 9}
```

Add a person to a bill:

```json
{"name": "Alice"}
```

Add an item (people who do not exist yet are created automatically and added to the bill):

```json
{"name": "Pizza", "price": 24, "people": ["Alice", "Bob"]}
```

Record a payment:

```json
{"person": "Alice", "amount": 40}
```

Record change that someone took back (the person must already be on the bill):

```json
{"person": "Alice", "amount": 10}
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

Four tables plus two junction tables:

- `person`: id, name (unique)
- `bill`: id, title, tax_rate, tip_amount
- `item`: id, name, price, bill_id (foreign key to `bill`)
- `payment`: id, amount_paid, person_id and bill_id (foreign keys). A negative amount means change that the person took back.
- `item_shares`: person_id and item_id, a many-to-many link between people and items
- `bill_people`: bill_id and person_id, a many-to-many link between bills and the people on them

A bill has many items and many payments (one-to-many). An item can be shared by many people, and a person can share many items (many-to-many). The same goes for bills and people.

Balances are not stored. They are calculated from the saved items, payments, and tip each time, so they cannot get out of sync with the data.

<img width="2400" height="1440" alt="image" src="https://github.com/user-attachments/assets/192da2ef-43d7-467f-8517-58144c464ade" />
<img width="2400" height="3000" alt="image" src="https://github.com/user-attachments/assets/b4d123f5-4a27-4040-9039-087fc9bbf13d" />
<img width="1740" height="1269" alt="image" src="https://github.com/user-attachments/assets/e180967d-6f03-4ae0-9d6e-428494377c2c" />
<img width="1170" height="2532" alt="image" src="https://github.com/user-attachments/assets/3aa0dd9f-c409-47a1-b8ca-8185c925e4d0" />
