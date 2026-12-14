export const getCartStorageKey = (user = null) => {
  const currentUser =
    user || JSON.parse(localStorage.getItem("user") || "null");

  const userId = currentUser?.id || currentUser?._id || "guest";

  return `cartItems_${userId}`;
};

export const getCartItems = (user = null) => {
  try {
    return JSON.parse(
      localStorage.getItem(getCartStorageKey(user)) || "[]"
    );
  } catch {
    return [];
  }
};

export const saveCartItems = (items, user = null) => {
  localStorage.setItem(
    getCartStorageKey(user),
    JSON.stringify(items)
  );

  window.dispatchEvent(new Event("cartUpdated"));
};

export const getWishlistStorageKey = (user = null) => {
  const currentUser =
    user || JSON.parse(localStorage.getItem("user") || "null");

  const userId = currentUser?.id || currentUser?._id || "guest";

  return `wishlistItems_${userId}`;
};

export const getWishlistItems = (user = null) => {
  try {
    return JSON.parse(
      localStorage.getItem(getWishlistStorageKey(user)) || "[]"
    );
  } catch {
    return [];
  }
};

export const saveWishlistItems = (items, user = null) => {
  localStorage.setItem(
    getWishlistStorageKey(user),
    JSON.stringify(items)
  );

  window.dispatchEvent(new Event("wishlistUpdated"));
};