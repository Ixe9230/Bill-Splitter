from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from settlement import calculate_balances, settle_up

app = Flask(__name__)
CORS(app)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///billsplitter.db"
db = SQLAlchemy(app)

class Person(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False, unique=True)
    items = db.relationship('Item', secondary='item_shares', backref='people')
    payments = db.relationship('Payment', backref='person')

class Bill(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    tax_rate = db.Column(db.Float, default=0.13)
    tip_amount = db.Column(db.Float, default=0)
    items = db.relationship('Item', backref='bill', cascade='all, delete-orphan')
    payments = db.relationship('Payment', backref='bill', cascade='all, delete-orphan')
    people = db.relationship('Person', secondary='bill_people', backref='bills')

class Item(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    price = db.Column(db.Float, nullable=False)
    bill_id = db.Column(db.Integer, db.ForeignKey('bill.id'), nullable=False)

class Payment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    amount_paid = db.Column(db.Float, nullable=False)
    person_id = db.Column(db.Integer, db.ForeignKey('person.id'), nullable=False)
    bill_id = db.Column(db.Integer, db.ForeignKey('bill.id'), nullable=False)

item_shares = db.Table('item_shares',
                       db.Column('person_id', db.Integer, db.ForeignKey('person.id'), primary_key=True),
                       db.Column('item_id', db.Integer, db.ForeignKey('item.id'), primary_key=True)
                       )

bill_people = db.Table('bill_people',
                       db.Column('bill_id', db.Integer, db.ForeignKey('bill.id'), primary_key=True),
                       db.Column('person_id', db.Integer, db.ForeignKey('person.id'), primary_key=True)
                       )

with app.app_context():
    db.create_all()

def people_on_bill(bill):
    people = list(bill.people)
    for item in bill.items:
        people.extend(item.people)
    for pay in bill.payments:
        people.append(pay.person)
    unique = {}
    for p in people:
        unique[p.id] = p
    return list(unique.values())

def is_valid_rate(value):
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and 0 <= value <= 1
    )

@app.route("/bills", methods=["POST"])
def create_bill():
    data = request.get_json(silent=True) or {}
    title = data.get("title")

    if not isinstance(title, str) or not title.strip(): 
        return jsonify({"error": "title is required"}), 400
    if len(title) > 100:
        return jsonify({"error": "title must be 100 characters or less"}), 400

    tax_rate = data.get("tax_rate", 0.13)
    if not is_valid_rate(tax_rate):
        return jsonify({"error": "tax_rate must be a number between 0 and 1"}), 400

    bill = Bill(title=title.strip(), tax_rate=tax_rate) 
    db.session.add(bill)
    db.session.commit()

    return jsonify({
        "id": bill.id,
        "title": bill.title,
        "tax_rate": bill.tax_rate,
        "tip_amount": bill.tip_amount
    }), 201

@app.route("/bills")
def get_bills():
    bills = Bill.query.all()
    return jsonify([
        {
            "id": b.id,
            "title": b.title,
            "tax_rate": b.tax_rate,
            "tip_amount": b.tip_amount,
            "people": len(people_on_bill(b)),
            "items": len(b.items),
            "total": round(sum(i.price for i in b.items) * (1 + b.tax_rate) + b.tip_amount, 2)
        }
        for b in bills
    ])

@app.route("/people", methods=["POST"])
def create_person():
    data = request.get_json(silent=True) or {}
    name = data.get("name")

    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "name is required"}), 400
    name = name.strip()
    if len(name) > 50:
        return jsonify({"error": "name must be 50 characters or less"}), 400
    if Person.query.filter_by(name=name).first():
        return jsonify({"error": "that name already exists"}), 409

    person = Person(name=name)
    db.session.add(person)
    db.session.commit()

    return jsonify({"id": person.id, "name": person.name}), 201


@app.route("/people")
def get_people():
    people = Person.query.all()
    return jsonify([{"id": p.id, "name": p.name} for p in people])

@app.route("/bills/<int:bill_id>/items", methods=["POST"])
def add_item(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    data = request.get_json(silent=True) or {}
    name = data.get("name")
    price = data.get("price")

    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "name is required"}), 400
    name = name.strip()
    if len(name) > 100:
        return jsonify({"error": "name must be 100 characters or less"}), 400

    if isinstance(price, bool) or not isinstance(price, (int, float)) or price <= 0:
        return jsonify({"error": "price must be a positive number"}), 400

    names = data.get("people")
    if not isinstance(names, list) or not names or not all(isinstance(n, str) for n in names):
        return jsonify({"error": "people must be a non-empty list of names"}), 400

    people = []
    for n in dict.fromkeys(n.strip() for n in names):
        if not n or len(n) > 50:
            return jsonify({"error": "each name must be 1 to 50 characters"}), 400
        person = Person.query.filter_by(name=n).first()
        if person is None:
            person = Person(name=n)
            db.session.add(person)
        people.append(person)
        if person not in bill.people:
            bill.people.append(person)

    item = Item(name=name, price=price, bill=bill)
    item.people.extend(people)
    db.session.add(item)
    db.session.commit()

    return jsonify({
        "id": item.id,
        "name": item.name,
        "price": item.price,
        "bill_id": bill.id,
        "people": [p.name for p in item.people]
    }), 201

@app.route("/bills/<int:bill_id>/payments", methods=["POST"])
def add_payment(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    data = request.get_json(silent=True) or {}
    person_name = data.get("person")
    amount = data.get("amount")

    if not isinstance(person_name, str) or not person_name.strip():
        return jsonify({"error": "person is required"}), 400
    person_name = person_name.strip()
    if len(person_name) > 50:
        return jsonify({"error": "person must be 50 characters or less"}), 400

    if isinstance(amount, bool) or not isinstance(amount, (int, float)) or amount <= 0:
        return jsonify({"error": "amount must be a positive number"}), 400

    person = Person.query.filter_by(name=person_name).first()
    if person is None:
        person = Person(name=person_name)
        db.session.add(person)

    if person not in bill.people:
        bill.people.append(person)

    payment = Payment(amount_paid=amount, person=person, bill=bill)
    db.session.add(payment)
    db.session.commit()

    return jsonify({
        "id": payment.id,
        "bill_id": bill.id,
        "person": person.name,
        "amount": payment.amount_paid
    }), 201

@app.route("/bills/<int:bill_id>/change", methods=["POST"])
def add_change(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    data = request.get_json(silent=True) or {}
    person_name = data.get("person")
    amount = data.get("amount")

    if not isinstance(person_name, str) or not person_name.strip():
        return jsonify({"error": "person is required"}), 400
    person_name = person_name.strip()

    if isinstance(amount, bool) or not isinstance(amount, (int, float)) or amount <= 0:
        return jsonify({"error": "amount must be a positive number"}), 400

    person = next((p for p in people_on_bill(bill) if p.name == person_name), None)
    if person is None:
        return jsonify({"error": "that person is not on this bill"}), 400

    payment = Payment(amount_paid=-amount, person=person, bill=bill)
    db.session.add(payment)
    db.session.commit()

    return jsonify({
        "id": payment.id,
        "bill_id": bill.id,
        "person": person.name,
        "amount": payment.amount_paid
    }), 201

@app.route("/bills/<int:bill_id>/payments/<int:payment_id>", methods=["DELETE"])
def delete_payment(bill_id, payment_id):
    payment = db.session.get(Payment, payment_id)
    if payment is None or payment.bill_id != bill_id:
        return jsonify({"error": "payment not found"}), 404

    db.session.delete(payment)
    db.session.commit()

    return jsonify({"deleted": payment_id})

@app.route("/bills/<int:bill_id>")
def get_bill(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    return jsonify({
        "id": bill.id,
        "title": bill.title,
        "tax_rate": bill.tax_rate,
        "tip_amount": bill.tip_amount,
        "people": [{"id": p.id, "name": p.name} for p in people_on_bill(bill)],
        "items": [
            {
                "id": i.id,
                "name": i.name,
                "price": i.price,
                "people": [p.name for p in i.people]
            }
            for i in bill.items
        ],
        "payments": [
            {
                "id": pay.id,
                "person": pay.person.name,
                "amount": pay.amount_paid
            }
            for pay in bill.payments
        ]
    })

@app.route("/bills/<int:bill_id>/people", methods=["POST"])
def add_person_to_bill(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    data = request.get_json(silent=True) or {}
    name = data.get("name")

    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "name is required"}), 400
    name = name.strip()
    if len(name) > 50:
        return jsonify({"error": "name must be 50 characters or less"}), 400

    person = Person.query.filter_by(name=name).first()
    if person is None:
        person = Person(name=name)
        db.session.add(person)
        db.session.flush()

    if person.id in [p.id for p in people_on_bill(bill)]:
        return jsonify({"error": f"{name} is already on this bill"}), 409

    bill.people.append(person)
    db.session.commit()

    return jsonify({"id": person.id, "name": person.name}), 201

@app.route("/bills/<int:bill_id>/people/<int:person_id>", methods=["DELETE"])
def remove_person_from_bill(bill_id, person_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    person = db.session.get(Person, person_id)
    if person is None or person.id not in [p.id for p in people_on_bill(bill)]:
        return jsonify({"error": "that person is not on this bill"}), 404

    on_item = any(person in item.people for item in bill.items)
    has_payment = any(pay.person_id == person.id for pay in bill.payments)
    if on_item or has_payment:
        return jsonify({"error": f"{person.name} is already on an item or payment"}), 409

    if person in bill.people:
        bill.people.remove(person)
    db.session.commit()

    return jsonify({"removed": person_id})

@app.route("/bills/<int:bill_id>", methods=["DELETE"])
def delete_bill(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    db.session.delete(bill)
    db.session.commit()

    return jsonify({"deleted": bill_id})

@app.route("/bills/<int:bill_id>/tip", methods=["PUT"])
def set_tip(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    data = request.get_json(silent=True) or {}
    tip = data.get("tip_amount")

    if isinstance(tip, bool) or not isinstance(tip, (int, float)) or tip < 0:
        return jsonify({"error": "tip_amount must be a number that is 0 or more"}), 400

    bill.tip_amount = tip
    db.session.commit()

    return jsonify({"id": bill.id, "tip_amount": bill.tip_amount})

@app.route("/bills/<int:bill_id>/settlement")
def get_settlement(bill_id):
    bill = db.session.get(Bill, bill_id)
    if bill is None:
        return jsonify({"error": "bill not found"}), 404

    items = []
    for item in bill.items:
        names = [p.name for p in item.people]
        if names:
            items.append((item.price, names))

    payments = {}
    for pay in bill.payments:
        name = pay.person.name
        payments[name] = payments.get(name, 0) + pay.amount_paid

    balances = calculate_balances(items, bill.tax_rate, bill.tip_amount, payments)
    transfers = settle_up(balances)

    return jsonify({
        "bill_id": bill.id,
        "balances": balances,
        "transfers": transfers
    })