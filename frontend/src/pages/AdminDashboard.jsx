import { useEffect, useState } from "react";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [statistics, setStatistics] = useState({
    totalProducts: 0,
    activeProducts: 0,
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [salesOverview, setSalesOverview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "http://localhost:5000/api/admin/dashboard",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load dashboard");
        }

        setStatistics(data.statistics);
        setRecentOrders(data.recentOrders || []);
        setSalesOverview(data.salesOverview || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="admin-dashboard">
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard">
        <p className="dashboard-error">{error}</p>
      </div>
    );
  }

  const cards = [
    { title: "Total Products", value: statistics.totalProducts, icon: "🧴" },
    { title: "Active Products", value: statistics.activeProducts, icon: "✨" },
    { title: "Total Users", value: statistics.totalUsers, icon: "👥" },
    { title: "Total Orders", value: statistics.totalOrders, icon: "📦" },
    {
      title: "Total Revenue",
      value: `₹${Number(statistics.totalRevenue).toLocaleString("en-IN")}`,
      icon: "💰",
    },
  ];

  // Prepare all 12 months, including months with no sales
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const monthlyData = months.map((month, index) => {
    const monthData = salesOverview.find(
      (item) => Number(item._id) === index + 1
    );

    return {
      month,
      revenue: Number(monthData?.revenue || 0),
      orders: Number(monthData?.orders || 0),
    };
  });

  const maxRevenue = Math.max(
    1,
    ...monthlyData.map((item) => item.revenue)
  );

  // SVG chart dimensions
  const chartWidth = 720;
  const chartHeight = 260;
  const leftPadding = 55;
  const rightPadding = 20;
  const topPadding = 25;
  const bottomPadding = 45;

  const plotWidth = chartWidth - leftPadding - rightPadding;
  const plotHeight = chartHeight - topPadding - bottomPadding;

  const chartPoints = monthlyData.map((item, index) => {
    const x = leftPadding + (index / 11) * plotWidth;
    const y =
      topPadding + plotHeight -
      (item.revenue / maxRevenue) * plotHeight;

    return { ...item, x, y };
  });

  const linePoints = chartPoints
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const gridLines = [0, 1, 2, 3, 4];

  return (
    <div className="admin-dashboard">
      <div className="dashboard-heading">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to your GlowCare store overview.</p>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="dashboard-cards">
        {cards.map((card) => (
          <div className="dashboard-card" key={card.title}>
            <span className="dashboard-icon">{card.icon}</span>
            <div>
              <h3>{card.title}</h3>
              <h2>{card.value}</h2>
            </div>
          </div>
        ))}
      </div>

      {/* Monthly Sales Line Chart */}
      <div className="sales-overview-section">
        <h2>Monthly Sales Progress</h2>
        <p>Monthly revenue for {new Date().getFullYear()}</p>

        <div className="sales-line-chart">
          <div className="sales-chart-summary">
            <span>Total Revenue</span>
            <strong>
              ₹{Number(statistics.totalRevenue).toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="line-chart-scroll">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="sales-line-svg"
              role="img"
              aria-label="Monthly revenue line chart"
            >
              {/* Horizontal grid lines */}
              {gridLines.map((value) => {
                const y = topPadding + (value / 4) * plotHeight;
                const revenueValue = maxRevenue * (1 - value / 4);

                return (
                  <g key={value}>
                    <line
                      x1={leftPadding}
                      y1={y}
                      x2={chartWidth - rightPadding}
                      y2={y}
                      stroke="#e5e9e5"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={leftPadding - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#777"
                    >
                      {revenueValue >= 1000
                        ? `₹${(revenueValue / 1000).toFixed(0)}k`
                        : `₹${Math.round(revenueValue)}`}
                    </text>
                  </g>
                );
              })}

              {/* Revenue line */}
              <polyline
                points={linePoints}
                fill="none"
                stroke="#43845b"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Monthly points and labels */}
              {chartPoints.map((point) => (
                <g key={point.month}>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="5"
                    fill="#43845b"
                    stroke="#ffffff"
                    strokeWidth="2"
                  >
                    <title>
                      {point.month}: ₹
                      {point.revenue.toLocaleString("en-IN")} |{" "}
                      {point.orders} orders
                    </title>
                  </circle>

                  <text
                    x={point.x}
                    y={chartHeight - 15}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#555"
                  >
                    {point.month}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <p className="chart-note">
            Move your cursor over a point to see monthly revenue and orders.
          </p>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="recent-orders-section">
        <h2>Recent Orders</h2>

        {recentOrders.length === 0 ? (
          <p>No orders have been placed yet.</p>
        ) : (
          <div className="recent-orders-table">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Order Date</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      {order.user?.name || "Unknown Customer"}
                      <small>{order.user?.email || ""}</small>
                    </td>

                    <td>
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </td>

                    <td>
                      ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                    </td>

                    <td>{order.paymentStatus}</td>

                    <td>
                      <span
                        className={`order-status ${order.orderStatus?.toLowerCase()}`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;