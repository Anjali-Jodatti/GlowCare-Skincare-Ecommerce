import { useEffect, useState } from "react";
import "./Offers.css";

function Offers() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "http://localhost:5000/api/coupons/available",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load offers.");
        }

        setCoupons(data.coupons || []);
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCoupons();
  }, []);

  const copyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage(`${code} copied successfully!`);
    } catch {
      setMessage(`Your coupon code is: ${code}`);
    }
  };

  return (
    <div className="offers-page">
      <div className="offers-header">
        <p>GLOWCARE SPECIAL OFFERS</p>
        <h1>Offers & Coupons</h1>
        <span>Save more on your favourite skincare products!</span>
      </div>

      {message && (
        <div className="offers-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {loading ? (
        <p className="offers-status">Loading available offers...</p>
      ) : coupons.length === 0 ? (
        <div className="no-offers">
          <h2>No Offers Available</h2>
          <p>Please check again later for exciting discounts.</p>
        </div>
      ) : (
        <div className="offers-grid">
          {coupons.map((coupon) => (
            <div className="offer-card" key={coupon._id}>
              <div className="offer-icon">🎁</div>

              <h2>{coupon.code}</h2>

              <h3>
                {coupon.discountType === "Percentage"
                  ? `${coupon.discountValue}% OFF`
                  : `₹${coupon.discountValue} OFF`}
              </h3>

              <p>{coupon.description}</p>

              <p>
                Minimum order: ₹{coupon.minimumOrderAmount}
              </p>

              {coupon.maximumDiscount !== null && (
                <p>
                  Maximum discount: ₹{coupon.maximumDiscount}
                </p>
              )}

              <p>
                Valid until:{" "}
                {new Date(coupon.expiryDate).toLocaleDateString("en-IN")}
              </p>

              <button onClick={() => copyCoupon(coupon.code)}>
                Copy Coupon Code
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Offers;