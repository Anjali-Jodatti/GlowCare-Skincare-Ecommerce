import { useEffect, useState } from "react";
import "./ProductDetails.css";

function ProductDetails({ product, onBack, onAddToCart }) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recommendedProducts, setRecommendedProducts] = useState([]);

  const productId = product?._id;

  // Fetch product reviews
  useEffect(() => {
    if (!productId) return;

    const fetchReviews = async () => {
      setLoadingReviews(true);

      try {
        const response = await fetch(
          `http://localhost:5000/api/reviews/product/${productId}`
        );

        const data = await response.json();

        if (response.ok) {
          setReviews(data.reviews || []);
          setAverageRating(data.averageRating || 0);
          setTotalReviews(data.totalReviews || 0);
        }
      } catch (error) {
        console.error("Error fetching reviews:", error);
      } finally {
        setLoadingReviews(false);
      }
    };

    fetchReviews();
  }, [productId]);

  // Fetch similar skincare products
useEffect(() => {
  if (!product) return;

  const fetchRecommendations = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/products"
      );

      const data = await response.json();

      if (response.ok) {
        const products = Array.isArray(data)
          ? data
          : data.products || [];

        const recommendations = products
          .filter((item) => {
            if (item._id === product._id) return false;

            const sameCategory =
              item.category?.toLowerCase() ===
              product.category?.toLowerCase();

            const sameSkinType = item.skinType?.some((type) =>
              product.skinType?.includes(type)
            );

            return sameCategory || sameSkinType;
          })
          .slice(0, 4);

        setRecommendedProducts(recommendations);
      }
    } catch (error) {
      console.error("Error fetching recommendations:", error);
    }
  };

  fetchRecommendations();
}, [product]);

  // Submit review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewMessage("");

    const token = localStorage.getItem("token");

    if (!token) {
      setReviewMessage("Please login to submit a review.");
      return;
    }

    if (!comment.trim()) {
      setReviewMessage("Please write your review.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/reviews",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            productId,
            rating,
            comment,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit review.");
      }

      setReviewMessage("Your review was submitted successfully!");
      setComment("");
      setRating(5);

      // Refresh reviews after submission
      const reviewsResponse = await fetch(
        `http://localhost:5000/api/reviews/product/${productId}`
      );

      const reviewsData = await reviewsResponse.json();

      if (reviewsResponse.ok) {
        setReviews(reviewsData.reviews || []);
        setAverageRating(reviewsData.averageRating || 0);
        setTotalReviews(reviewsData.totalReviews || 0);
      }
    } catch (error) {
      setReviewMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!product) {
    return <p>Product not found.</p>;
  }

  return (
    <div className="product-details-container">
      <button className="back-btn" onClick={onBack}>
        ← Back to Products
      </button>

      <div className="product-details-card">
        <div className="product-details-image">
          <img
            src={product.image || "/placeholder.png"}
            alt={product.name}
          />
        </div>

        <div className="product-details-info">
          <h2>{product.name}</h2>

          <p className="details-description">
            {product.description}
          </p>

          <h2 className="details-price">₹{product.price}</h2>

          <p>
            <strong>Category:</strong> {product.category}
          </p>

          <p>
            <strong>Skin Type:</strong>{" "}
            {product.skinType?.join(", ") || "All skin types"}
          </p>

          <p>
            <strong>Available Stock:</strong> {product.stock}
          </p>

          <button
            className="details-cart-btn"
            onClick={() => onAddToCart(product)}
            disabled={product.stock <= 0}
          >
            {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
          </button>
        </div>
      </div>

      {/* Product Reviews */}
      <div className="product-reviews-section">
        <h2>Customer Reviews</h2>

        <div className="reviews-summary">
          <h3>
            {averageRating.toFixed(1)} / 5 ⭐
          </h3>
          <p>{totalReviews} customer reviews</p>
        </div>

        {/* Review Form */}
        <div className="write-review">
          <h3>Write Your Review</h3>

          <form onSubmit={handleSubmitReview}>
            <label>Choose Your Rating</label>

            <div className="rating-selection">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={
                    star <= rating ? "star active" : "star"
                  }
                  onClick={() => setRating(star)}
                >
                  ★
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your experience with this product..."
              rows="4"
              maxLength="1000"
              required
            />

            <button
              type="submit"
              className="review-submit-btn"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>

            {reviewMessage && (
              <p className="review-message">
                {reviewMessage}
              </p>
            )}
          </form>
        </div>

        {/* Existing Reviews */}
        <div className="reviews-list">
          <h3>Customer Feedback</h3>

          {loadingReviews ? (
            <p>Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p>No reviews yet. Be the first to review this product!</p>
          ) : (
            reviews.map((review) => (
              <div className="review-card" key={review._id}>
                <h4>{review.user?.name || "Customer"}</h4>

                <p className="review-stars">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </p>

                <p>{review.comment}</p>

                <small>
                  {new Date(review.createdAt).toLocaleDateString()}
                </small>
              </div>
            ))
          )}
        </div>
     </div>

      {/* You May Also Like */}
      {recommendedProducts.length > 0 && (
        <div className="recommended-products-section">
          <h2>You May Also Like</h2>

          <div className="recommended-products-grid">
            {recommendedProducts.map((item) => (
              <div className="recommended-product-card" key={item._id}>
                <div className="recommended-product-image">
                  <img
                    src={item.image || "/placeholder.png"}
                    alt={item.name}
                  />
                </div>

                <h3>{item.name}</h3>

                <p className="recommended-product-price">
                  ₹{item.price}
                </p>

                <button
                  onClick={() => onAddToCart(item)}
                  disabled={item.stock <= 0}
                >
                  {item.stock > 0 ? "Add to Cart" : "Out of Stock"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductDetails;



