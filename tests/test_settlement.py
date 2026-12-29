from settlement import calculate_shares, calculate_balances, settle_up

ITEMS = [(24.00, ["Alice", "Bob"]), (15.00, ["Alice"]), (12.00, ["Charlie"])]


def test_no_tax_no_tip_split():
    items = [(10.00, ["Alice", "Bob"]), (6.00, ["Alice"])]
    assert calculate_shares(items, 0, 0) == {"Alice": 11.00, "Bob": 5.00}


def test_shared_items_with_tax_and_tip():
    shares = calculate_shares(ITEMS, 0.13, 9.00)
    assert shares == {"Alice": 35.27, "Bob": 15.68, "Charlie": 15.68}


def test_tip_is_split_by_what_each_person_ordered():
    # Same food, bigger tip: Alice (27 of 51) should cover more of it than Bob (12 of 51)
    no_tip = calculate_shares(ITEMS, 0.13, 0)
    with_tip = calculate_shares(ITEMS, 0.13, 10.00)
    assert with_tip["Alice"] - no_tip["Alice"] > with_tip["Bob"] - no_tip["Bob"]


def test_no_items_gives_no_shares():
    assert calculate_shares([], 0.13, 5.00) == {}


def test_balances_one_payer():
    balances = calculate_balances(ITEMS, 0.13, 9.00, {"Alice": 66.63})
    assert balances == {"Alice": -31.36, "Bob": 15.68, "Charlie": 15.68}


def test_balances_two_payers():
    balances = calculate_balances(ITEMS, 0.13, 9.00, {"Alice": 40, "Bob": 26.63})
    assert balances == {"Alice": -4.73, "Bob": -10.95, "Charlie": 15.68}
    assert round(sum(balances.values()), 2) == 0


def test_settle_up_transfers():
    balances = {"Alice": -31.36, "Bob": 15.68, "Charlie": 15.68}
    assert settle_up(balances) == [
        {"from": "Bob", "to": "Alice", "amount": 15.68},
        {"from": "Charlie", "to": "Alice", "amount": 15.68},
    ]


def test_settle_up_when_everyone_is_even():
    assert settle_up({"Alice": 0, "Bob": 0}) == []