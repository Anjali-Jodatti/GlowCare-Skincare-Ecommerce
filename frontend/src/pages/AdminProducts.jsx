import { useState } from "react";
import "./AdminProducts.css";
function AdminProducts() {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    skinType: [],
    image: "",
    stock: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSkinTypeChange = (e) => {
    const { value, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      skinType: checked
        ? [...previous.skinType, value]
        : previous.skinType.filter((type) => type !== value),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (Number(formData.price) < 0 || Number(formData.stock) < 0) {
      setMessage("Price and stock cannot be negative.");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      const response = await fetch("http://localhost:5000/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          stock: Number(formData.stock),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Unable to add product.");
        return;
      }

      setMessage("Product added successfully!");

      setFormData({
        name: "",
        description: "",
        price: "",
        category: "",
        skinType: [],
        image: "",
        stock: "",
      });
    } catch (error) {
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-products-page">
      <div className="admin-products-card">
        <h1>Add New Product</h1>
        <p>Enter the skincare product details below.</p>

        <form onSubmit={handleSubmit}>
          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter product name"
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Enter product description"
            required
          />

          <label>Price (₹)</label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            placeholder="Enter price"
            min="0"
            step="0.01"
            required
          />

          <label>Category</label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          >
            <option value="">Select category</option>
            <option value="Cleanser">Cleanser</option>
            <option value="Moisturizer">Moisturizer</option>
            <option value="Serum">Serum</option>
            <option value="Sunscreen">Sunscreen</option>
            <option value="Face Mask">Face Mask</option>
            <option value="Toner">Toner</option>
            <option value="Gel">Gel</option>
<option value="Lip Care">Lip Care</option>
          </select>

          <label>Suitable Skin Types</label>

          <div className="skin-type-options">
            {["Normal", "Dry", "Oily", "Combination", "Sensitive"].map(
              (type) => (
                <label key={type}>
                  <input
                    type="checkbox"
                    value={type}
                    checked={formData.skinType.includes(type)}
                    onChange={handleSkinTypeChange}
                  />
                  {type}
                </label>
              )
            )}
          </div>

          <label>Product Image URL</label>
          <input
            type="url"
            name="image"
            value={formData.image}
            onChange={handleChange}
            placeholder="Paste product image URL"
          />

          <label>Available Stock</label>
          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleChange}
            placeholder="Enter stock quantity"
            min="0"
            step="1"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Adding Product..." : "Add Product"}
          </button>
        </form>

        {message && <p className="admin-product-message">{message}</p>}
      </div>
    </div>
  );
}

export default AdminProducts;