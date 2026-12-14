import { useEffect, useState } from "react";
import "./LowStock.css";

function LowStock() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLowStock = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:5000/api/admin/low-stock",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch low stock products");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLowStock();
  }, []);

  if (loading) {
    return <div className="low-stock-page">Loading low stock products...</div>;
  }

  return (
    <div className="low-stock-page">
      <h1>Low Stock Alerts</h1>
      <p>Products with 10 or fewer items remaining</p>

      {error && <p className="low-stock-error">{error}</p>}

      {!error && products.length === 0 && (
        <div className="no-low-stock">
          <h3>All products are sufficiently stocked!</h3>
          <p>No low-stock alerts at the moment.</p>
        </div>
      )}

      {products.length > 0 && (
        <div className="low-stock-grid">
          {products.map((product) => (
            <div className="low-stock-card" key={product._id}>
              <img
                src={product.image || "https://placehold.co/300x200?text=No+Image"}
                alt={product.name}
              />

              <div className="low-stock-info">
                <h3>{product.name}</h3>
                <p>Category: {product.category}</p>
                <p>Price: ₹{product.price}</p>

                <div className="stock-warning">
                  Only {product.stock} left in stock!
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default LowStock;