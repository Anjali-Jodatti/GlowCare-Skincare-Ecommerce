import { useEffect, useState } from "react";
import "./Products.css";
import ProductDetails from "./ProductDetails";
import { getCartItems, saveCartItems } from "../utils/cartStorage";
import {
  getWishlistItems,
  saveWishlistItems,
} from "../utils/cartStorage";

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("default");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [wishlist, setWishlist] = useState(() =>
    getWishlistItems()
  );

  // Product comparison
  const [compareProducts, setCompareProducts] = useState([]);
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonRatings, setComparisonRatings] = useState({});

// Recently viewed products
const [recentlyViewed, setRecentlyViewed] = useState(() => {
  try {
    return JSON.parse(
      localStorage.getItem("recentlyViewedProducts")
    ) || [];
  } catch {
    return [];
  }
});

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load products");
        }

        setProducts(data.products || []);
      } catch (err) {
        setError(err.message || "Unable to connect to server");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Fetch ratings for comparison
  useEffect(() => {
    if (!showComparison) return;

    const fetchComparisonRatings = async () => {
      const ratings = {};

      await Promise.all(
        compareProducts.map(async (product) => {
          try {
            const response = await fetch(
              `http://localhost:5000/api/reviews/product/${product._id}`
            );

            const data = await response.json();

            if (response.ok) {
              ratings[product._id] = {
                averageRating: data.averageRating || 0,
                totalReviews: data.totalReviews || 0,
              };
            }
          } catch (error) {
            console.error("Unable to fetch product rating:", error);
          }
        })
      );

      setComparisonRatings(ratings);
    };

    fetchComparisonRatings();
  }, [showComparison, compareProducts]);

  // Add to Cart
  const handleAddToCart = (product) => {
    const cartItems = getCartItems();

    const existingItem = cartItems.find(
      (item) => item._id === product._id
    );

    if (product.stock <= 0) {
      setMessage("This product is currently out of stock.");
      return;
    }

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        setMessage("You cannot add more than the available stock.");
        return;
      }

      existingItem.quantity += 1;
    } else {
      cartItems.push({
        ...product,
        quantity: 1,
      });
    }

    saveCartItems(cartItems);
    setMessage(`${product.name} added to your cart successfully!`);
  };

  // Wishlist
  const handleWishlist = (product) => {
    const alreadySaved = wishlist.some(
      (item) => item._id === product._id
    );

    let updatedWishlist;

    if (alreadySaved) {
      updatedWishlist = wishlist.filter(
        (item) => item._id !== product._id
      );

      setMessage("Product removed from your wishlist.");
    } else {
      updatedWishlist = [...wishlist, product];
      setMessage("Product added to your wishlist!");
    }

    setWishlist(updatedWishlist);
    saveWishlistItems(updatedWishlist);
  };

  // Track recently viewed products
const handleViewDetails = (product) => {
  const updatedProducts = [
    product,
    ...recentlyViewed.filter(
      (item) => item._id !== product._id
    ),
  ].slice(0, 4);

  setRecentlyViewed(updatedProducts);

  localStorage.setItem(
    "recentlyViewedProducts",
    JSON.stringify(updatedProducts)
  );

  setSelectedProduct(product);
};

  // Add or remove product from comparison
  const handleCompare = (product) => {
    const alreadySelected = compareProducts.some(
      (item) => item._id === product._id
    );

    if (alreadySelected) {
      setCompareProducts(
        compareProducts.filter((item) => item._id !== product._id)
      );
      setComparisonRatings({});
      return;
    }

    if (compareProducts.length >= 3) {
      setMessage("You can compare a maximum of 3 products.");
      return;
    }

    setCompareProducts([...compareProducts, product]);
    setComparisonRatings({});
  };

  // Loading and error
  if (loading) {
    return <p>Loading skincare products...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  // Show full product details
  if (selectedProduct) {
    return (
      <ProductDetails
        product={selectedProduct}
        onBack={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />
    );
  }

  // Search, category filter and sorting
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch = `${product.name} ${product.category} ${product.description}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" ||
        product.category.toLowerCase() ===
          selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortOrder === "low-high") return a.price - b.price;
      if (sortOrder === "high-low") return b.price - a.price;
      if (sortOrder === "name") {
        return a.name.localeCompare(b.name);
      }

      return 0;
    });

  return (
    <section className="products-page">
      <h1>Our Skincare Products</h1>

      <p>Discover products for your skincare routine.</p>

      {message && (
        <div className="cart-success-message">
          {message}
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {/* Comparison controls */}
      <div className="comparison-toolbar">
        <p>
          Selected for comparison: {compareProducts.length}/3
        </p>

        <button
          className="compare-products-btn"
          disabled={compareProducts.length < 2}
          onClick={() => setShowComparison(true)}
        >
          Compare Products
        </button>

        {compareProducts.length > 0 && (
          <button
            className="clear-comparison-btn"
            onClick={() => {
              setCompareProducts([]);
              setComparisonRatings({});
              setShowComparison(false);
            }}
          >
            Clear Selection
          </button>
        )}
      </div>

      {/* Comparison table */}
      {showComparison && (
        <div className="comparison-section">
          <div className="comparison-heading">
            <h2>Compare Skincare Products</h2>

            <button onClick={() => setShowComparison(false)}>
              Close Comparison ×
            </button>
          </div>

          <div className="comparison-table-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Product Details</th>

                  {compareProducts.map((product) => (
                    <th key={product._id}>
                      {product.name}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>Image</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      <img
                        src={product.image || "/placeholder.png"}
                        alt={product.name}
                        className="comparison-image"
                      />
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Price</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>₹{product.price}</td>
                  ))}
                </tr>

                <tr>
                  <td>Category</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      {product.category}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Skin Type</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      {product.skinType?.join(", ") || "All skin types"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Available Stock</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      {product.stock > 0
                        ? `${product.stock} available`
                        : "Out of Stock"}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Customer Rating</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      {comparisonRatings[product._id]
                        ? (
                            <>
                              ⭐{" "}
                              {comparisonRatings[product._id].averageRating.toFixed(1)}
                              /5
                              <br />
                              ({comparisonRatings[product._id].totalReviews} reviews)
                            </>
                          )
                        : "Loading rating..."}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Description</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      {product.description}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td>Action</td>

                  {compareProducts.map((product) => (
                    <td key={product._id}>
                      <button
                        className="comparison-cart-btn"
                        onClick={() => handleAddToCart(product)}
                        disabled={product.stock <= 0}
                      >
                        {product.stock > 0
                          ? "Add to Cart"
                          : "Out of Stock"}
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="product-search">
        <input
          type="text"
          placeholder="Search products by name or category..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Category filter */}
      <div className="category-filter">
        <label>Filter by Category: </label>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="All">All Products</option>
          <option value="Cleanser">Cleanser</option>
          <option value="Serum">Serum</option>
          <option value="Moisturizer">Moisturizer</option>
          <option value="Sunscreen">Sunscreen</option>
          <option value="Gel">Gel</option>
          <option value="Lip Care">Lip Care</option>
        </select>
      </div>

      {/* Sort */}
      <div className="sort-filter">
        <label>Sort By: </label>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="default">Default</option>
          <option value="low-high">Price: Low to High</option>
          <option value="high-low">Price: High to Low</option>
          <option value="name">Name: A to Z</option>
        </select>
      </div>

      {/* Products */}
      {products.length === 0 ? (
        <p>No products available yet. Please check back soon!</p>
      ) : filteredProducts.length === 0 ? (
        <p className="no-products">No products found.</p>
      ) : (
        <div className="products-grid">
          {filteredProducts.map((product) => {
            const isWishlisted = wishlist.some(
              (item) => item._id === product._id
            );

            const isCompared = compareProducts.some(
              (item) => item._id === product._id
            );

            return (
              <div className="product-card" key={product._id}>
                {product.image && (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="product-image"
                    loading="lazy"
                  />
                )}

                <h3>{product.name}</h3>

                <h4>₹{product.price}</h4>

                <button
                  className="add-to-cart-btn"
                  onClick={() => handleAddToCart(product)}
                  disabled={product.stock <= 0}
                >
                  {product.stock <= 0
                    ? "Out of Stock"
                    : "Add to Cart"}
                </button>

                <button
                  className="view-details-btn"
onClick={() => handleViewDetails(product)}
                >
                  View Details
                </button>

                <button
                  className="wishlist-btn"
                  onClick={() => handleWishlist(product)}
                >
                  {isWishlisted
                    ? "❤️ Remove from Wishlist"
                    : "♡ Add to Wishlist"}
                </button>

                <button
                  className="compare-select-btn"
                  onClick={() => handleCompare(product)}
                >
                  {isCompared
                    ? "✓ Remove from Compare"
                    : "＋ Compare Product"}
                </button>
              </div>
            );
          })}
        </div>
      )}
      {/* Recently Viewed Products */}
      {recentlyViewed.length > 0 && (
        <div className="recently-viewed-section">
          <h2>Recently Viewed Products</h2>

          <div className="recently-viewed-grid">
            {recentlyViewed.map((item) => (
              <div
                className="recently-viewed-card"
                key={item._id}
              >
                <img
                  src={item.image || "/placeholder.png"}
                  alt={item.name}
                />

                <h3>{item.name}</h3>

                <p>₹{item.price}</p>

                <button
                  onClick={() => handleViewDetails(item)}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default Products;