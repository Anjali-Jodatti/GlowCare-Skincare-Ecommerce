import { useEffect, useState } from "react";
import "./Checkout.css";
import {
  getCartItems,
  saveCartItems,
} from "../utils/cartStorage";

function Checkout({ onOrderSuccess, onBackToCart }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [order, setOrder] = useState(null);

  const [walletPoints, setWalletPoints] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(0);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const cartItems = getCartItems();

  const totalAmount = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const maximumRedeemable = Math.min(
    walletPoints,
    Math.floor(totalAmount)
  );

  const validRedeemPoints = Math.min(
    Math.max(0, Number(redeemPoints) || 0),
    maximumRedeemable
  );

  const amountAfterWallet = Math.max(
    0,
    totalAmount - validRedeemPoints
  );

  const finalAmount = Math.max(
    0,
    amountAfterWallet - couponDiscount
  );

  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/users/wallet",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        const data = await response.json();

        if (response.ok) {
          setWalletPoints(data.wallet?.points || 0);
        }
      } catch (error) {
        console.error("Unable to fetch wallet:", error);
      }
    };

    fetchWallet();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRedeemChange = (e) => {
    setRedeemPoints(e.target.value);

    // Remove previously applied coupon when wallet points change
    setAppliedCoupon("");
    setCouponDiscount(0);
    setCouponMessage("");
  };

  const handleApplyCoupon = async () => {
    setCouponMessage("");

    const enteredCode = couponCode.trim().toUpperCase();

    if (!enteredCode) {
      setCouponMessage("Please enter a coupon code.");
      return;
    }

    if (amountAfterWallet <= 0) {
      setCouponMessage("No remaining amount available for a coupon.");
      return;
    }

    try {
      setCouponLoading(true);

      const response = await fetch(
        "http://localhost:5000/api/coupons/validate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            code: enteredCode,
            orderAmount: amountAfterWallet,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to apply coupon.");
      }

      setAppliedCoupon(data.coupon.code);
      setCouponDiscount(data.discount);
      setCouponCode(data.coupon.code);
      setCouponMessage("Coupon applied successfully!");
    } catch (error) {
      setAppliedCoupon("");
      setCouponDiscount(0);
      setCouponMessage(error.message);
    } finally {
      setCouponLoading(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setMessage("");

    if (cartItems.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            productId: item._id,
            quantity: item.quantity,
          })),
          shippingAddress: formData,
          redeemPoints: validRedeemPoints,
          couponCode: appliedCoupon,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to place order.");
      }

      setOrder(data.order);
      saveCartItems([]);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (order) {
    return (
      <section className="checkout-page">
        <div className="order-success">
          <div className="success-icon">✓</div>
          <h1>Order Placed Successfully!</h1>
          <p>Thank you for shopping with GlowCare.</p>

          <h3>Order Summary</h3>
          <p>Order ID: {order._id}</p>
          <p>Total Amount: ₹{order.totalAmount}</p>
          <p>Wallet Points Used: {order.redeemedPoints || 0}</p>
          <p>Coupon: {order.couponCode || "Not applied"}</p>
          <p>Coupon Discount: ₹{order.couponDiscount || 0}</p>
          <p>Payment: Simulated Payment</p>
          <p>Status: {order.orderStatus}</p>

          <button onClick={onOrderSuccess}>
            Continue Shopping
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <h1>Checkout</h1>
      <p>Complete your delivery details to place your order.</p>

      <div className="checkout-container">
        <form onSubmit={handlePlaceOrder} className="checkout-form">
          <h2>Delivery Information</h2>

          <input
            type="text"
            name="fullName"
            placeholder="Full Name"
            value={formData.fullName}
            onChange={handleChange}
            required
          />

          <input
            type="tel"
            name="phone"
            placeholder="Phone Number"
            value={formData.phone}
            onChange={handleChange}
            required
          />

          <textarea
            name="address"
            placeholder="Full Delivery Address"
            value={formData.address}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="city"
            placeholder="City"
            value={formData.city}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="state"
            placeholder="State"
            value={formData.state}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="pincode"
            placeholder="PIN Code"
            value={formData.pincode}
            onChange={handleChange}
            required
          />

          {message && (
            <p className="checkout-error">{message}</p>
          )}

          <button type="submit" disabled={loading || cartItems.length === 0}>
            {loading ? "Placing Order..." : "Place Order"}
          </button>

          <p className="payment-note">
            This is a simulated payment. No real money will be charged.
          </p>

          <button
            type="button"
            className="back-cart-btn"
            onClick={onBackToCart}
          >
            Back to Cart
          </button>
        </form>

        <div className="checkout-summary">
          <h2>Order Summary</h2>

          {cartItems.map((item) => (
            <div className="checkout-item" key={item._id}>
              <span>{item.name} × {item.quantity}</span>
              <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
            </div>
          ))}

          <hr />

          <div className="wallet-redemption">
            <h3>🎁 Redeem Wallet Points</h3>
            <p>Available points: {walletPoints}</p>
            <p>1 point = ₹1</p>

            <input
              type="number"
              min="0"
              max={maximumRedeemable}
              step="1"
              value={redeemPoints}
              onChange={handleRedeemChange}
              placeholder="Enter points to redeem"
            />

            <small>
              You can redeem up to {maximumRedeemable} points.
            </small>
          </div>

          <hr />

          <div className="coupon-section">
            <h3>🎟️ Apply Coupon</h3>

            <input
              type="text"
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value);
                setAppliedCoupon("");
                setCouponDiscount(0);
                setCouponMessage("");
              }}
              placeholder="Enter coupon code"
            />

            <button
              type="button"
              onClick={handleApplyCoupon}
              disabled={couponLoading || !couponCode.trim()}
            >
              {couponLoading ? "Applying..." : "Apply Coupon"}
            </button>

            {couponMessage && (
              <p className="coupon-message">
                {couponMessage}
              </p>
            )}

            {appliedCoupon && (
              <p className="coupon-success">
                Applied: {appliedCoupon}
              </p>
            )}
          </div>

          <hr />

          <div className="checkout-item">
            <span>Subtotal</span>
            <strong>₹{totalAmount.toFixed(2)}</strong>
          </div>

          <div className="checkout-item">
            <span>Wallet Discount</span>
            <strong>- ₹{validRedeemPoints.toFixed(2)}</strong>
          </div>

          <div className="checkout-item">
            <span>Coupon Discount</span>
            <strong>- ₹{couponDiscount.toFixed(2)}</strong>
          </div>

          <hr />

          <h3>Total: ₹{finalAmount.toFixed(2)}</h3>
        </div>
      </div>
    </section>
  );
}

export default Checkout;