import { useEffect, useState } from "react";
import "./MyOrders.css";

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  const fetchOrders = async () => {
    try {
      setError("");

      const response = await fetch(
        "http://localhost:5000/api/orders/my-orders",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(orderId);
      setMessage("");
      setError("");

      const response = await fetch(
        `http://localhost:5000/api/orders/${orderId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel order.");
      }

      setMessage(data.message || "Order cancelled successfully.");
      await fetchOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId("");
    }
  };

  if (loading) {
    return <p className="orders-message">Loading your orders...</p>;
  }

  return (
    <section className="my-orders-page">
      <h1>My Orders</h1>
      <p>Track and view your GlowCare purchases.</p>

      {message && <p className="orders-message">{message}</p>}
      {error && <p className="orders-error">{error}</p>}

      {orders.length === 0 ? (
        <div className="no-orders">
          <h2>No orders yet</h2>
          <p>Your purchases will appear here after checkout.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div className="order-card" key={order._id}>
              <div className="order-header">
                <div>
                  <h3>
                    Order #{order._id.slice(-8).toUpperCase()}
                  </h3>
                  <p>
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <span className="order-status">
                  {order.orderStatus}
                </span>
              </div>

              <div className="order-products">
                {order.items.map((item, index) => (
                  <div className="order-product" key={index}>
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <strong>
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="order-footer">
                <span>Payment: {order.paymentStatus}</span>
                <strong>
                  Total: ₹{order.totalAmount.toFixed(2)}
                </strong>
              </div>

              {order.orderStatus === "Placed" && (
                <button
                  className="cancel-order-btn"
                  onClick={() => handleCancelOrder(order._id)}
                  disabled={cancellingId === order._id}
                >
                  {cancellingId === order._id
                    ? "Cancelling..."
                    : "Cancel Order"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default MyOrders;