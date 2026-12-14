import { useEffect, useState } from "react";
import "./AdminUsers.css";

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch("http://localhost:5000/api/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch users");
      }

      setUsers(data.users || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const updateUserStatus = async (userId, isActive) => {
    try {
      setMessage("");
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/admin/users/${userId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update account");
      }

      setMessage(data.message);
      await fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="admin-users"><p>Loading customers...</p></div>;
  }

  return (
    <div className="admin-users">
      <h1>Manage Users</h1>
      <p className="users-subtitle">
        View and manage registered GlowCare customers.
      </p>

      {message && <p className="users-success">{message}</p>}
      {error && <p className="users-error">{error}</p>}

      <div className="users-summary">
        <h3>Total Registered Customers: {users.length}</h3>
      </div>

      {users.length === 0 ? (
        <p className="no-users">No registered customers found.</p>
      ) : (
        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Referral Code</th>
                <th>Points</th>
                <th>Joined Date</th>
                <th>Account Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.referralCode || "N/A"}</td>
                  <td>{user.points ?? 0}</td>
                  <td>
                    {new Date(user.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td>
                    <span
                      className={`user-status ${
                        user.isActive ? "active" : "inactive"
                      }`}
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      className={`user-action-btn ${
                        user.isActive ? "deactivate" : "activate"
                      }`}
                      onClick={() =>
                        updateUserStatus(user._id, !user.isActive)
                      }
                    >
                      {user.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;