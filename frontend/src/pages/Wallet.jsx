import { useEffect, useState } from "react";
import "./Wallet.css";

function Wallet() {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "http://localhost:5000/api/users/wallet",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load wallet");
        }

        setWallet(data.wallet);
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchWallet();
  }, []);

  if (loading) {
    return <div className="wallet-message">Loading your wallet...</div>;
  }

  if (message) {
    return <div className="wallet-message wallet-error">{message}</div>;
  }

  if (!wallet) {
    return <div className="wallet-message">Wallet information unavailable.</div>;
  }

  return (
    <div className="wallet-page">
      <div className="wallet-heading">
        <p className="wallet-eyebrow">GLOWCARE REWARDS</p>
        <h1>My Rewards & Wallet</h1>
        <p>Welcome, {wallet.customerName}! Track your skincare rewards here.</p>
      </div>

      <div className="wallet-summary">
        <div className="wallet-card wallet-main-card">
          <p>Available Wallet Balance</p>
          <h2>₹{wallet.balance}</h2>
          <span>{wallet.points} reward points</span>
        </div>

        <div className="wallet-card">
          <p>Total Points Earned</p>
          <h2>{wallet.totalEarned}</h2>
          <span>Purchase and referral rewards</span>
        </div>

        <div className="wallet-card">
          <p>Total Points Redeemed</p>
          <h2>{wallet.totalRedeemed}</h2>
          <span>Points used during checkout</span>
        </div>
      </div>

      <div className="wallet-history">
        <h2>Transaction History</h2>
        <p className="wallet-history-subtitle">
          Your purchase rewards and referral bonuses.
        </p>

        {wallet.transactions.length === 0 ? (
          <div className="wallet-empty">
            <span>🎁</span>
            <h3>No transactions yet</h3>
            <p>
              Start shopping and earn reward points on eligible purchases.
            </p>
          </div>
        ) : (
          <div className="wallet-table-wrapper">
            <table className="wallet-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Points</th>
                </tr>
              </thead>

              <tbody>
                {wallet.transactions.map((transaction, index) => (
                  <tr key={transaction._id || index}>
                    <td>
                      <span
                        className={`wallet-type ${transaction.type.toLowerCase()}`}
                      >
                        {transaction.type}
                      </span>
                    </td>

                    <td>{transaction.description}</td>

                    <td>
                      {new Date(transaction.createdAt).toLocaleDateString(
                        "en-IN"
                      )}
                    </td>

                    <td
                      className={
                        transaction.type === "Redeemed"
                          ? "points-negative"
                          : "points-positive"
                      }
                    >
                      {transaction.type === "Redeemed" ? "-" : "+"}
                      {transaction.points}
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

export default Wallet;