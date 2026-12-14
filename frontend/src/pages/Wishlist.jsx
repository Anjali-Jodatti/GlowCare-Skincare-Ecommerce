import { useState } from "react";
import "./Wishlist.css";
import {
  getWishlistItems,
  saveWishlistItems,
} from "../utils/cartStorage";

function Wishlist({ onAddToCart }) {
  const [sharedWishlist] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedData = params.get("sharedWishlist");

      return sharedData
        ? JSON.parse(decodeURIComponent(atob(sharedData)))
        : null;
    } catch {
      return null;
    }
  });

  const [wishlist, setWishlist] = useState(() =>
    sharedWishlist || getWishlistItems()
  );

  const [shareMessage, setShareMessage] = useState("");

  const isSharedView = sharedWishlist !== null;

  const removeFromWishlist = (productId) => {
    const updatedWishlist = wishlist.filter(
      (item) => item._id !== productId
    );

    setWishlist(updatedWishlist);
    saveWishlistItems(updatedWishlist);
  };

  const shareWishlist = async () => {
    try {
      const encodedWishlist = btoa(
        encodeURIComponent(JSON.stringify(wishlist))
      );

      const shareUrl = new URL(window.location.href);
      shareUrl.search = "";
      shareUrl.searchParams.set(
        "sharedWishlist",
        encodedWishlist
      );

      await navigator.clipboard.writeText(shareUrl.toString());

      setShareMessage("Wishlist link copied successfully!");
    } catch (error) {
      setShareMessage(
        "Unable to copy link. Please try again."
      );
    }
  };

  return (
    <div className="wishlist-page">
      <h1>
        {isSharedView ? "Shared Wishlist ❤️" : "My Wishlist ❤️"}
      </h1>

      <p>
        {isSharedView
          ? "Check out these favourite skincare products!"
          : "Your favourite skincare products."}
      </p>

      {!isSharedView && wishlist.length > 0 && (
        <div className="wishlist-share-section">
          <button
            className="share-wishlist-btn"
            onClick={shareWishlist}
          >
            Share My Wishlist
          </button>

          {shareMessage && (
            <p className="share-message">{shareMessage}</p>
          )}
        </div>
      )}

      {wishlist.length === 0 ? (
        <p className="empty-wishlist">
          Your wishlist is empty. Add your favourite products!
        </p>
      ) : (
        <div className="wishlist-grid">
          {wishlist.map((product) => (
            <div className="wishlist-card" key={product._id}>
              {product.image && (
                <img
                  src={product.image}
                  alt={product.name}
                />
              )}

              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <h4>₹{product.price}</h4>

              <button
                onClick={() => onAddToCart(product)}
              >
                Add to Cart
              </button>

              {!isSharedView && (
                <button
                  className="remove-wishlist-btn"
                  onClick={() => removeFromWishlist(product._id)}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Wishlist;