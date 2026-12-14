import { useEffect, useState } from "react";
import "./App.css";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Products from "./pages/Products";
import AdminProducts from "./pages/AdminProducts";
import ManageProducts from "./pages/ManageProducts";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import Wishlist from "./pages/Wishlist";
import Wallet from "./pages/Wallet";
import AdminDashboard from "./pages/AdminDashboard";
import AdminOrders from "./pages/AdminOrders";
import AdminUsers from "./pages/AdminUsers";
import LowStock from "./pages/LowStock";
import SalesReport from "./pages/SalesReport";
import Offers from "./pages/Offers";
import AdminCoupons from "./pages/AdminCoupons";

import {
  getCartItems,
  saveCartItems,
  getWishlistItems,
} from "./utils/cartStorage";

function App() {
  const [page, setPage] = useState("home");

  const [loggedInUser, setLoggedInUser] = useState(() => {
    return JSON.parse(localStorage.getItem("user") || "null");
  });

  const [cartCount, setCartCount] = useState(() => {
    const items = getCartItems();
    return items.reduce((total, item) => total + item.quantity, 0);
  });

  const [wishlistCount, setWishlistCount] = useState(() => {
    return getWishlistItems().length;
  });

  const [message, setMessage] = useState("");

  useEffect(() => {
    const updateCartCount = () => {
      const items = getCartItems();

      const count = items.reduce(
        (total, item) => total + item.quantity,
        0
      );

      setCartCount(count);
    };

    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  useEffect(() => {
    const updateWishlistCount = () => {
      const items = getWishlistItems();
      setWishlistCount(items.length);
    };

    window.addEventListener("wishlistUpdated", updateWishlistCount);

    return () => {
      window.removeEventListener("wishlistUpdated", updateWishlistCount);
    };
  }, []);

  const handleAuthSuccess = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    setLoggedInUser(data.user);

    const items = getCartItems(data.user);

    setCartCount(
      items.reduce((total, item) => total + item.quantity, 0)
    );

    setWishlistCount(getWishlistItems(data.user).length);

    setMessage(data.message);
    setPage("home");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setLoggedInUser(null);
    setCartCount(0);
    setWishlistCount(0);

    setMessage("You have logged out successfully.");
    setPage("home");
  };

  const handleWishlistAddToCart = (product) => {
    const cartItems = getCartItems(loggedInUser);

    const existingItem = cartItems.find(
      (item) => item._id === product._id
    );

    if (product.stock <= 0) {
      alert("This product is out of stock.");
      return;
    }

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        alert("Available stock limit reached.");
        return;
      }

      existingItem.quantity += 1;
    } else {
      cartItems.push({
        ...product,
        quantity: 1,
      });
    }

    saveCartItems(cartItems, loggedInUser);

    alert(`${product.name} added to your cart!`);
  };

  // Home section navigation
  const openHomeSection = (sectionId) => {
    setPage("home");

    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
        });
      }, 100);
    }
  };

  const handleCheckout = () => {
    if (!loggedInUser) {
      setMessage("Please log in before checkout.");
      setPage("login");
      return;
    }

    setPage("checkout");
  };

  return (
    <div className="app">

      {/* Navigation */}
      <nav className="navbar">

        <div
          className="logo"
          onClick={() => setPage("home")}
          style={{ cursor: "pointer" }}
        >
          GlowCare<span>.</span>
        </div>

        <div className="nav-links">

  <a href="#home" onClick={() => setPage("home")}>
    Home
  </a>

  {/* Customer Navigation */}
  {loggedInUser?.role !== "admin" && (
    <>
      <button onClick={() => setPage("products")}>
        Products
      </button>

      <button onClick={() => setPage("cart")}>
        Cart ({cartCount})
      </button>

      {loggedInUser && (
        <>
          <button onClick={() => setPage("wishlist")}>
            ❤️ Wishlist ({wishlistCount})
          </button>

          <button onClick={() => setPage("wallet")}>
            🎁 My Wallet
          </button>

          <button onClick={() => setPage("myOrders")}>
            My Orders
          </button>

          <button onClick={() => setPage("offers")}>
            🎉 Offers & Coupons
          </button>
        </>
      )}
    </>
  )}

  {/* Admin Navigation */}
  {loggedInUser?.role === "admin" && (
    <>
      <button className="login-btn" onClick={() => setPage("adminDashboard")}>Dashboard</button>
      <button className="login-btn" onClick={() => setPage("adminProducts")}>Add Products</button>
      <button className="login-btn" onClick={() => setPage("manageProducts")}>Manage Products</button>
      <button className="login-btn" onClick={() => setPage("adminOrders")}>Manage Orders</button>
      <button className="login-btn" onClick={() => setPage("adminUsers")}>Manage Users</button>
      <button className="login-btn" onClick={() => setPage("lowStock")}>Low Stock Alerts</button>
      <button className="login-btn" onClick={() => setPage("salesReport")}>Sales Report</button>
      <button className="login-btn" onClick={() => setPage("adminCoupons")}>Manage Coupons</button>
    </>
  )}

  <a href="#about" onClick={(e) => {
    e.preventDefault();
    openHomeSection("about");
  }}>
    About
  </a>

  <a href="#contact" onClick={(e) => {
    e.preventDefault();
    openHomeSection("contact");
  }}>
    Contact
  </a>

</div>
        <div className="nav-actions">

          {loggedInUser ? (
            <>
              <span className="welcome-user">
                Hi, {loggedInUser.name}
              </span>

              <button
                className="signup-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="login-btn"
                onClick={() => {
                  setMessage("");
                  setPage("login");
                }}
              >
                Login
              </button>

              <button
                className="signup-btn"
                onClick={() => {
                  setMessage("");
                  setPage("signup");
                }}
              >
                Sign Up
              </button>
            </>
          )}

        </div>
      </nav>

      {/* Homepage */}
      {page === "home" && (
        <>
          {message && (
            <div className="success-notification">
              {message}
              <button onClick={() => setMessage("")}>×</button>
            </div>
          )}

          <section className="hero" id="home">
            <div className="hero-content">
              <p className="eyebrow">YOUR SKIN, YOUR GLOW</p>

              <h1>
                Healthy Skin Starts With the Right Care.
              </h1>

              <p>
                Discover skincare essentials made to nourish,
                protect, and bring out your natural glow.
              </p>

              <button
                className="shop-btn"
                onClick={() => setPage("products")}
              >
                Explore Products
              </button>
            </div>

            <div className="hero-image">
              <div className="hero-circle">
                <span>Glow naturally.</span>
              </div>
            </div>
          </section>

          <section className="features">
            <div>🌿 Natural Ingredients</div>
            <div>💧 Everyday Skin Care</div>
            <div>✨ Find Your Glow</div>
          </section>

          <section className="products" id="products">
            <p className="eyebrow">OUR COLLECTION</p>

            <h2>Explore Our Skincare Range</h2>

            <div className="product-grid">

              <div className="product-card">
                <div className="product-placeholder">🌸</div>
                <h3>Face Cleanser</h3>
                <p>Gentle daily cleansing</p>
                <strong>Coming Soon</strong>
              </div>

              <div className="product-card">
                <div className="product-placeholder">💧</div>
                <h3>Hydrating Serum</h3>
                <p>Daily hydration care</p>
                <strong>Coming Soon</strong>
              </div>

              <div className="product-card">
                <div className="product-placeholder">☀️</div>
                <h3>Sunscreen</h3>
                <p>Everyday sun protection</p>
                <strong>Coming Soon</strong>
              </div>

            </div>

            <button
              className="shop-btn"
              onClick={() => setPage("products")}
            >
              View All Products
            </button>
          </section>

          <section className="about-section" id="about">
            <h2>Care for Your Natural Glow</h2>

            <p>
              Discover skincare, rewards, and personalized
              recommendations in one place.
            </p>
          </section>

          <footer id="contact">
            <h2>GlowCare</h2>
            <p>Your skincare journey starts here.</p>
            <p>© 2026 GlowCare. All rights reserved.</p>
          </footer>
        </>
      )}

      {/* Customer Pages */}

      {page === "offers" &&
  loggedInUser &&
  loggedInUser.role !== "admin" && (
    <Offers />
  )}
      {page === "products" && loggedInUser?.role !== "admin" && (
        <Products />
      )}

      {page === "myOrders" && loggedInUser?.role !== "admin" && (
        <MyOrders />
      )}

      {page === "wallet" &&
        loggedInUser &&
        loggedInUser.role !== "admin" && (
          <Wallet />
        )}

      {page === "wishlist" &&
        loggedInUser &&
        loggedInUser.role !== "admin" && (
          <Wishlist onAddToCart={handleWishlistAddToCart} />
        )}

      {page === "cart" && loggedInUser?.role !== "admin" && (
        <Cart onCheckout={handleCheckout} />
      )}

      {page === "checkout" &&
        loggedInUser &&
        loggedInUser.role !== "admin" && (
          <Checkout
            onOrderSuccess={() => setPage("products")}
            onBackToCart={() => setPage("cart")}
          />
        )}

      {/* Admin Pages */}
      {page === "adminDashboard" &&
        loggedInUser?.role === "admin" && (
          <AdminDashboard />
        )}

      {page === "adminProducts" &&
        loggedInUser?.role === "admin" && (
          <AdminProducts />
        )}

      {page === "manageProducts" &&
        loggedInUser?.role === "admin" && (
          <ManageProducts />
        )}

      {page === "adminOrders" &&
        loggedInUser?.role === "admin" && (
          <AdminOrders />
        )}

      {page === "adminUsers" &&
        loggedInUser?.role === "admin" && (
          <AdminUsers />
        )}

      {page === "lowStock" &&
        loggedInUser?.role === "admin" && (
          <LowStock />
        )}

      {page === "salesReport" &&
        loggedInUser?.role === "admin" && (
          <SalesReport />
        )}

        {page === "adminCoupons" &&
  loggedInUser?.role === "admin" && (
    <AdminCoupons />
  )}

      {/* Signup */}
      {page === "signup" && (
        <Signup
          onSuccess={handleAuthSuccess}
          onLogin={() => {
            setMessage("");
            setPage("login");
          }}
        />
      )}

      {/* Login */}
      {page === "login" && (
        <Login
          onSuccess={handleAuthSuccess}
          onSignup={() => {
            setMessage("");
            setPage("signup");
          }}
        />
      )}

    </div>
  );
}

export default App;