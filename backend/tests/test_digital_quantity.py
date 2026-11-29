"""A digital file is one licence per buyer: adding it again must never charge twice.

Offline, on the same SQLite fixture the payment tests use.
"""
from test_payments import payment, payment_db, payments, seed_cart  # noqa: F401 (fixtures)


def lines(db):
    from app.models.cart import CartItem
    return sorted((row.selected_config["purchase_type"], row.quantity) for row in db.query(CartItem).all())


def add(db, user, product_id, kind, quantity=1):
    from app.api.routers.cart import add_cart_item
    from app.schemas.cart import CartItemCreate
    return add_cart_item(CartItemCreate(product_id=product_id, quantity=quantity,
                                        selected_config={"purchase_type": kind}), db, user)


def test_adding_a_digital_file_again_keeps_one_copy_while_prints_add_up(payment_db):
    user, product = seed_cart(payment_db)
    product.is_mode_3_active = True
    product.base_print_price = 200
    from app.models.cart import CartItem
    payment_db.query(CartItem).delete()
    payment_db.commit()
    add(payment_db, user, product.id, "digital", quantity=3)
    add(payment_db, user, product.id, "digital")
    add(payment_db, user, product.id, "physical")
    add(payment_db, user, product.id, "physical", quantity=2)
    assert lines(payment_db) == [("digital", 1), ("physical", 3)]


def test_changing_the_quantity_of_a_digital_line_leaves_it_at_one(payment_db):
    from app.api.routers.cart import update_cart_item
    from app.models.cart import CartItem
    from app.schemas.cart import CartItemUpdate
    user, _ = seed_cart(payment_db)  # holds a digital line of 2, as older carts can
    item = payment_db.query(CartItem).one()
    update_cart_item(item.id, CartItemUpdate(quantity=5), payment_db, user)
    assert lines(payment_db) == [("digital", 1)]
    update_cart_item(item.id, CartItemUpdate(quantity=0), payment_db, user)
    assert lines(payment_db) == []


def test_an_older_cart_with_two_copies_is_charged_once_and_emptied_when_paid(payment_db):
    from app.api.routers.checkout import CheckoutRequest
    service = payments()
    user, product = seed_cart(payment_db)
    order = service.prepare_order(payment_db, user, CheckoutRequest(idempotency_key="one-licence-attempt"))
    assert [(i.product_id, i.quantity) for i in order.items] == [(product.id, 1)]
    assert order.amount_minor == service.minor_units(product.price)
    order.razorpay_order_id = "order_x"
    payment_db.commit()
    assert service.apply_payment(payment_db, order, payment(order_id="order_x", amount=order.amount_minor)) is True
    payment_db.commit()
    assert lines(payment_db) == []


def test_paying_for_some_prints_leaves_the_rest_in_the_cart(payment_db):
    from types import SimpleNamespace as NS
    from app.models.cart import CartItem
    user, product = seed_cart(payment_db)
    item = payment_db.query(CartItem).one()
    item.selected_config = {"purchase_type": "physical"}
    item.quantity = 3
    payment_db.commit()
    paid = NS(customer_id=user.id, items=[NS(product_id=product.id, quantity=2, selected_config={"purchase_type": "physical"})])
    payments().consume_cart(payment_db, paid)
    payment_db.commit()
    assert lines(payment_db) == [("physical", 1)]
