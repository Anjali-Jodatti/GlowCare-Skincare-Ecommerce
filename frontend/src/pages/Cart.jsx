import { useState } from "react";
import "./Cart.css";
import {
  getCartItems,
  saveCartItems,
} from "../utils/cartStorage";

function Cart({ onCheckout }) {
  const [cartItems, setCartItems] = useState(() => getCartItems());
  const [message, setMessage] = useState("");

  const updateCart = (items) => {
    setCartItems(items);
    saveCartItems(items);
  };

  const increaseQuantity = (id) => {
    const selectedItem = cartItems.find(
      (item) => item._id === id
    );

    if (!selectedItem) return;

    if (selectedItem.quantity >= selectedItem.stock) {
      setMessage(
        `Maximum available stock reached for ${selectedItem.name}.`
      );
      return;
    }

    setMessage("");

    const updatedItems = cartItems.map((item) =>
      item._id === id
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );

    updateCart(updatedItems);
  };

  const decreaseQuantity = (id) => {
    setMessage("");

    const updatedItems = cartItems
      .map((item) =>
        item._id === id
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
      .filter((item) => item.quantity > 0);

    updateCart(updatedItems);
  };

  const removeItem = (id) => {
    setMessage("");

    const updatedItems = cartItems.filter(
      (item) => item._id !== id
    );

    updateCart(updatedItems);
  };

  const totalAmount = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <section className="cart-page">
      <h1>My Shopping Cart</h1>

      {message && (
        <p style={{ color: "red", fontWeight: "bold" }}>
          {message}
        </p>
      )}

      {cartItems.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>
            Explore our skincare collection and add your favourite products.
          </p>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cartItems.map((item) => (
              <div className="cart-item" key={item._id}>
                {item.image && (
                  <img src={item.image} alt={item.name} />
                )}

                <div className="cart-item-details">
                  <h3>{item.name}</h3>
                  <p>₹{item.price}</p>
                  <p>Available Stock: {item.stock}</p>

                  <div className="quantity-controls">
                    <button
                      onClick={() => decreaseQuantity(item._id)}
                    >
                      -
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() => increaseQuantity(item._id)}
                      disabled={item.quantity >= item.stock}
                    >
                      +
                    </button>
                  </div>

                  <button
                    className="remove-cart-btn"
                    onClick={() => removeItem(item._id)}
                  >
                    Remove
                  </button>
                </div>

                <strong>
                  ₹{(item.price * item.quantity).toFixed(2)}
                </strong>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h2>Order Summary</h2>

            <p>
              Total Amount:
              <strong> ₹{totalAmount.toFixed(2)}</strong>
            </p>

            <button
              className="checkout-btn"
              onClick={onCheckout}
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default Cart;