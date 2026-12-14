import { useEffect, useState } from "react";
import "./ManageProducts.css";

function ManageProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [updatingStockId, setUpdatingStockId] = useState(null);

  const token = localStorage.getItem("token");

  // Fetch products
  const fetchProducts = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/products");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch products");
      }

      setProducts(data.products || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Update form values
  const handleChange = (e) => {
    const { name, value } = e.target;

    setEditingProduct((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Quick stock update
  const handleStockChange = async (product, change) => {
    const currentStock = Number(product.stock || 0);
    const newStock = currentStock + change;

    if (newStock < 0) {
      setMessage("Stock cannot be less than zero.");
      return;
    }

    try {
      setUpdatingStockId(product._id);
      setMessage("");

      const response = await fetch(
        `http://localhost:5000/api/products/${product._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: product.name,
            description: product.description,
            price: Number(product.price),
            category: product.category,
            skinType: product.skinType || [],
            image: product.image || "",
            stock: newStock,
            isActive: product.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update stock");
      }

      setProducts((previous) =>
        previous.map((item) =>
          item._id === product._id
            ? { ...item, stock: newStock }
            : item
        )
      );

      setMessage(`${product.name} stock updated successfully!`);
    } catch (error) {
      setMessage(error.message || "Unable to connect to server");
    } finally {
      setUpdatingStockId(null);
    }
  };

  // Update product
  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${editingProduct._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...editingProduct,
            price: Number(editingProduct.price),
            stock: Number(editingProduct.stock),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to update product");
        return;
      }

      setMessage("Product updated successfully!");
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      setMessage("Unable to connect to server");
    }
  };

  // Delete product
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to delete product");
        return;
      }

      setMessage("Product deleted successfully!");
      fetchProducts();
    } catch (error) {
      setMessage("Unable to connect to server");
    }
  };

  if (loading) {
    return <p>Loading products...</p>;
  }

  return (
    <section className="manage-products-page">
      <h1>Manage Products</h1>

      {message && (
        <p className="manage-message">{message}</p>
      )}

      {editingProduct && (
        <form className="edit-product-form" onSubmit={handleUpdate}>
          <h2>Edit Product</h2>

          <label>Product Name</label>
          <input
            name="name"
            value={editingProduct.name}
            onChange={handleChange}
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            value={editingProduct.description}
            onChange={handleChange}
            required
          />

          <label>Price</label>
          <input
            type="number"
            name="price"
            min="0"
            step="0.01"
            value={editingProduct.price}
            onChange={handleChange}
            required
          />

          <label>Category</label>
          <input
            name="category"
            value={editingProduct.category}
            onChange={handleChange}
            required
          />

          <label>Image URL</label>
          <input
            type="url"
            name="image"
            value={editingProduct.image || ""}
            onChange={handleChange}
          />

          <label>Stock</label>
          <input
            type="number"
            name="stock"
            min="0"
            step="1"
            value={editingProduct.stock}
            onChange={handleChange}
            required
          />

          <button type="submit">Save Changes</button>

          <button
            type="button"
            onClick={() => setEditingProduct(null)}
          >
            Cancel
          </button>
        </form>
      )}

      <div className="manage-products-list">
        {products.length === 0 ? (
          <p>No products available.</p>
        ) : (
          products.map((product) => (
            <div className="manage-product-card" key={product._id}>
              {product.image && (
                <img src={product.image} alt={product.name} />
              )}

              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <p>Category: {product.category}</p>
              <p>Price: ₹{product.price}</p>

              {/* Quick Inventory Controls */}
              <div className="quick-stock-controls">
                <p>
                  Stock Quantity: <strong>{product.stock}</strong>
                </p>

                <div className="stock-buttons">
                  <button
                    type="button"
                    onClick={() => handleStockChange(product, -1)}
                    disabled={
                      product.stock <= 0 ||
                      updatingStockId === product._id
                    }
                  >
                    −
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStockChange(product, 1)}
                    disabled={updatingStockId === product._id}
                  >
                    +
                  </button>
                </div>
              </div>

              <span
                className={`inventory-status ${
                  product.stock === 0
                    ? "out-of-stock"
                    : product.stock <= 10
                    ? "low-stock"
                    : "in-stock"
                }`}
              >
                {product.stock === 0
                  ? "Out of Stock"
                  : product.stock <= 10
                  ? "Low Stock"
                  : "In Stock"}
              </span>

              <button
                onClick={() => {
                  setMessage("");
                  setEditingProduct({
                    ...product,
                    skinType: product.skinType || [],
                  });
                }}
              >
                Edit
              </button>

              <button onClick={() => handleDelete(product._id)}>
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ManageProducts;