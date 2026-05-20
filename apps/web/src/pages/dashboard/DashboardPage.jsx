import { useState, useEffect, useCallback } from 'react';
import { reportsService } from '../../services/reports.service';
import './DashboardPage.css';

const MEDALS = ['🥇', '🥈', '🥉'];
const BAR_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await reportsService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="loading">Cargando dashboard...</div>;
  if (error) return (
    <div className="page-container">
      <div className="alert alert-error">{error} <button className="btn btn-sm btn-outline" onClick={load}>Reintentar</button></div>
    </div>
  );

  const { topBooks = [], dailySales = [], salesByCategory = [] } = data || {};
  const maxCat = Math.max(...salesByCategory.map(c => c.total_sold), 1);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Dashboard</h1>
        <button className="btn btn-sm btn-outline" onClick={load}>↻ Actualizar</button>
      </div>

      {/* Top 3 Libros más vendidos */}
      <section className="dash-section">
        <h2 className="dash-section-title">🏆 Top 3 Libros más vendidos</h2>
        {topBooks.length === 0 ? (
          <p className="empty-text">Sin ventas enviadas aún</p>
        ) : (
          <div className="top-books-grid">
            {topBooks.map((book, i) => (
              <div key={i} className={`top-book-card rank-${i + 1}`}>
                <span className="rank-medal">{MEDALS[i]}</span>
                <div className="rank-info">
                  <p className="rank-title">{book.title}</p>
                  <p className="rank-code">{book.code}</p>
                </div>
                <div className="rank-stats">
                  <span className="rank-sold">{book.total_sold} uds.</span>
                  <span className="rank-revenue">${Number(book.total_revenue).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ventas diarias */}
      <section className="dash-section">
        <h2 className="dash-section-title">📅 Ventas diarias (pedidos enviados)</h2>
        {dailySales.length === 0 ? (
          <p className="empty-text">Sin ventas enviadas aún</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Pedidos enviados</th>
                  <th>Libros vendidos</th>
                  <th>Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {dailySales.map((row, i) => (
                  <tr key={i}>
                    <td className="cell-date">{new Date(row.date + 'T12:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td><span className="code-badge">{row.orders}</span></td>
                    <td><strong>{row.books_sold}</strong></td>
                    <td>${Number(row.revenue).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Gráfica de barras por categoría */}
      <section className="dash-section">
        <h2 className="dash-section-title">📊 Libros vendidos por categoría</h2>
        {salesByCategory.length === 0 ? (
          <p className="empty-text">Sin ventas enviadas aún</p>
        ) : (
          <div className="bar-chart">
            {salesByCategory.map((row, i) => (
              <div key={i} className="bar-row">
                <span className="bar-label">{row.category}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.round((row.total_sold / maxCat) * 100)}%`,
                      background: BAR_COLORS[i % BAR_COLORS.length],
                    }}
                  />
                </div>
                <span className="bar-value">{row.total_sold}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
