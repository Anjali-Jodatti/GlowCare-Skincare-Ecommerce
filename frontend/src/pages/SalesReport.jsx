import { useEffect, useState } from "react";
import "./SalesReport.css";

function SalesReport() {
  const [report, setReport] = useState([]);
  const [totalProductsSold, setTotalProductsSold] = useState(0);
  const [totalSalesRevenue, setTotalSalesRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSalesReport = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "http://localhost:5000/api/admin/sales-report",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch sales report");
        }

        setReport(data.salesReport || []);
        setTotalProductsSold(data.totalProductsSold || 0);
        setTotalSalesRevenue(data.totalSalesRevenue || 0);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSalesReport();
  }, []);

  if (loading) {
    return <div className="sales-report-page">Loading sales report...</div>;
  }

  return (
    <div className="sales-report-page">
      <h1>Product Sales Report</h1>
      <p>Track your best-selling skincare products</p>

      {error && <p className="sales-report-error">{error}</p>}

      {!error && (
        <>
          <div className="sales-report-summary">
            <div className="sales-summary-card">
              <h3>Total Products Sold</h3>
              <h2>{totalProductsSold}</h2>
            </div>

            <div className="sales-summary-card">
              <h3>Total Sales Revenue</h3>
              <h2>₹{totalSalesRevenue.toLocaleString("en-IN")}</h2>
            </div>
          </div>

          <div className="sales-report-table-section">
            <h2>Product-wise Performance</h2>

            {report.length === 0 ? (
              <p>No successful product sales available yet.</p>
            ) : (
              <div className="sales-report-table-wrapper">
                <table className="sales-report-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Product Name</th>
                      <th>Quantity Sold</th>
                      <th>Total Revenue</th>
                    </tr>
                  </thead>

                  <tbody>
                    {report.map((item, index) => (
                      <tr key={item._id || index}>
                        <td>{index + 1}</td>
                        <td>{item.productName}</td>
                        <td>{item.totalQuantitySold}</td>
                        <td>
                          ₹{item.totalRevenue.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default SalesReport;