import { useEffect, useState } from "react";
import "./AdminOrders.css";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const statuses = [
    "Placed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch("http://localhost:5000/api/admin/orders", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch orders");
      }

      setOrders(data.orders || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId, orderStatus) => {
    try {
      setMessage("");
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ orderStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order");
      }

      setMessage(data.message);
      await fetchOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="admin-orders"><p>Loading orders...</p></div>;
  }

  return (
    <div className="admin-orders">
      <h1>Manage Orders</h1>
      <p className="orders-subtitle">View and manage customer orders.</p>

      {message && <p className="orders-success">{message}</p>}
      {error && <p className="orders-error">{error}</p>}

      {orders.length === 0 ? (
        <p className="no-orders">No customer orders found.</p>
      ) : (
        <div className="admin-orders-list">
          {orders.map((order) => (
            <div className="admin-order-card" key={order._id}>
              <div className="admin-order-header">
                <div>
                  <h3>Order #{order._id.slice(-8).toUpperCase()}</h3>
                  <p>
                    {new Date(order.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>

                <strong>
                  ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="admin-order-customer">
                <h4>Customer Details</h4>
                <p>{order.user?.name || "Unknown Customer"}</p>
                <p>{order.user?.email || "Email unavailable"}</p>
                <p>
                  {order.shippingAddress?.phone}
                </p>
              </div>

              <div className="admin-order-items">
                <h4>Ordered Products</h4>

                {order.items.map((item, index) => (
                  <div className="admin-order-item" key={index}>
                    <span>{item.name}</span>
                    <span>
                      {item.quantity} × ₹{item.price}
                    </span>
                    <strong>
                      ₹{item.quantity * item.price}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="admin-order-footer">
                <div>
                  <p>
                    Payment: <strong>{order.paymentStatus}</strong>
                  </p>
                  <p>
                    Method: {order.paymentMethod}
                  </p>
                </div>

                <div className="order-status-control">
                  <label>Order Status</label>

                  <select
                    value={order.orderStatus}
                    disabled={
                      order.orderStatus === "Cancelled" ||
                      order.orderStatus === "Delivered"
                    }
                    onChange={(e) =>
                      updateStatus(order._id, e.target.value)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminOrders;