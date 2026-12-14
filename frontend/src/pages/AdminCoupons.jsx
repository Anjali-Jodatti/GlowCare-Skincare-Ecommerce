import { useEffect, useState } from "react";
import "./AdminCoupons.css";

function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discountType: "Fixed",
    discountValue: "",
    minimumOrderAmount: 0,
    maximumDiscount: "",
    expiryDate: "",
    usageLimit: 100,
  });

  const token = localStorage.getItem("token");

  const fetchCoupons = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/coupons",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch coupons.");
      }

      setCoupons(data.coupons || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/coupons",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create coupon.");
      }

      setMessage("Coupon created successfully!");

      setFormData({
        code: "",
        description: "",
        discountType: "Fixed",
        discountValue: "",
        minimumOrderAmount: 0,
        maximumDiscount: "",
        expiryDate: "",
        usageLimit: 100,
      });

      await fetchCoupons();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleStatusChange = async (coupon) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/coupons/${coupon._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !coupon.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update coupon.");
      }

      setMessage("Coupon status updated successfully!");
      await fetchCoupons();
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="admin-coupons-page">
      <div className="admin-coupons-header">
        <h1>Coupon Management</h1>
        <p>Create and manage GlowCare customer offers.</p>
      </div>

      {message && (
        <div className="coupon-admin-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      <div className="coupon-form-card">
        <h2>Create New Coupon</h2>

        <form onSubmit={handleCreateCoupon}>
          <div className="coupon-form-grid">
            <div>
              <label>Coupon Code</label>
              <input
                name="code"
                value={formData.code}
                onChange={handleChange}
                placeholder="Example: GLOW100"
                required
              />
            </div>

            <div>
              <label>Description</label>
              <input
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Example: Special skincare discount"
                required
              />
            </div>

            <div>
              <label>Discount Type</label>
              <select
                name="discountType"
                value={formData.discountType}
                onChange={handleChange}
              >
                <option value="Fixed">Fixed Amount (₹)</option>
                <option value="Percentage">Percentage (%)</option>
              </select>
            </div>

            <div>
              <label>Discount Value</label>
              <input
                type="number"
                name="discountValue"
                value={formData.discountValue}
                onChange={handleChange}
                min="1"
                max={
                  formData.discountType === "Percentage"
                    ? "100"
                    : undefined
                }
                required
              />
            </div>

            <div>
              <label>Minimum Order Amount (₹)</label>
              <input
                type="number"
                name="minimumOrderAmount"
                value={formData.minimumOrderAmount}
                onChange={handleChange}
                min="0"
              />
            </div>

            <div>
              <label>Maximum Discount (₹) - Optional</label>
              <input
                type="number"
                name="maximumDiscount"
                value={formData.maximumDiscount}
                onChange={handleChange}
                min="0"
                placeholder="Leave empty for no limit"
                disabled={formData.discountType === "Fixed"}
              />
            </div>

            <div>
              <label>Expiry Date</label>
              <input
                type="date"
                name="expiryDate"
                value={formData.expiryDate}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                required
              />
            </div>

            <div>
              <label>Usage Limit</label>
              <input
                type="number"
                name="usageLimit"
                value={formData.usageLimit}
                onChange={handleChange}
                min="1"
                required
              />
            </div>
          </div>

          <button type="submit" className="create-coupon-btn">
            Create Coupon
          </button>
        </form>
      </div>

      <div className="coupon-list-card">
        <h2>All Coupons</h2>

        {loading ? (
          <p>Loading coupons...</p>
        ) : coupons.length === 0 ? (
          <p>No coupons created yet.</p>
        ) : (
          <div className="coupon-table-wrapper">
            <table className="coupon-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Minimum Order</th>
                  <th>Expiry Date</th>
                  <th>Usage</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon._id}>
                    <td><strong>{coupon.code}</strong></td>

                    <td>
                      {coupon.discountType === "Percentage"
                        ? `${coupon.discountValue}%`
                        : `₹${coupon.discountValue}`}
                    </td>

                    <td>₹{coupon.minimumOrderAmount}</td>

                    <td>
                      {new Date(coupon.expiryDate).toLocaleDateString("en-IN")}
                    </td>

                    <td>
                      {coupon.usedCount} / {coupon.usageLimit}
                    </td>

                    <td>
                      <span className={coupon.isActive ? "coupon-active" : "coupon-inactive"}>
                        {coupon.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="coupon-status-btn"
                        onClick={() => handleStatusChange(coupon)}
                      >
                        {coupon.isActive ? "Deactivate" : "Activate"}
                      </button>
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

export default AdminCoupons;