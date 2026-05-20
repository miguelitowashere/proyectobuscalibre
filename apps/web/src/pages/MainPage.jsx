import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ordersService } from '../services/orders.service';
import './MainPage.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const COLORS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
];

function getInitials(title) {
  return title.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

function getColor(id) {
  return COLORS[Number(id) % COLORS.length];
}

export default function MainPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [books, setBooks] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('buscalibro_cart') || '[]'); }
    catch { return []; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  useEffect(() => {
    localStorage.setItem('buscalibro_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (location.state?.openCart) {
      setCartOpen(true);
      navigate('.', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  useEffect(() => {
    fetch(`${API_URL}/books`)
      .then((r) => r.json())
      .then((data) => {
        const items = data.items || [];
        const cats = [...new Set(items.map((b) => b.category).filter(Boolean))].sort();
        setAllCategories(cats);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory.toLowerCase());
    const query = params.toString();

    fetch(`${API_URL}/books${query ? '?' + query : ''}`)
      .then((r) => r.json())
      .then((data) => { if (!cancelled) { setBooks(data.items || []); setLoading(false); } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false); } });

    return () => { cancelled = true; };
  }, [searchQuery, selectedCategory]);

  function addToCart(book) {
    setCart((prev) => {
      const existing = prev.find((i) => i.bookId === book.id);
      if (existing) {
        if (existing.quantity >= book.stock) return prev;
        return prev.map((i) => i.bookId === book.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { bookId: book.id, title: book.title, price: book.price, stock: book.stock, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function removeFromCart(bookId) {
    setCart((prev) => prev.filter((i) => i.bookId !== bookId));
  }

  function updateQty(bookId, qty, maxStock) {
    if (qty < 1) { removeFromCart(bookId); return; }
    const capped = maxStock ? Math.min(qty, maxStock) : qty;
    setCart((prev) => prev.map((i) => i.bookId === bookId ? { ...i, quantity: capped } : i));
  }

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  async function handleCheckout() {
    if (!user) {
      navigate('/login', { state: { returnTo: '/', openCart: true } });
      return;
    }
    setCheckingOut(true);
    try {
      await ordersService.create({
        userId: user.id,
        items: cart.map((i) => ({ bookId: i.bookId, quantity: i.quantity })),
      });
      setCart([]);
      setOrderSuccess(true);
    } catch (err) {
      alert('Error al crear pedido: ' + err.message);
    } finally {
      setCheckingOut(false);
    }
  }

  return (
    <div className="main-page">
      <header className="main-header">
        <div className="header-container">
          <div className="header-top">
            <div className="logo">BuscaLibro</div>

            <div className="search-wrapper">
              <input
                className="search-bar"
                type="text"
                placeholder="Buscar libros por título, autor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="search-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </div>
            </div>

            <div className="user-actions">
              <button className="cart-btn" onClick={() => { setCartOpen(true); setOrderSuccess(false); }}>
                🛒 Carrito
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </button>
              {user ? (
                <a href="/orders" className="login-link">Mis pedidos</a>
              ) : (
                <a href="/login" className="login-link">Iniciar sesión</a>
              )}
            </div>
          </div>
        </div>
      </header>

      <section className="hero-section">
        <h1 className="hero-title">
          Descubre Nuevos Libros<br />
          y Descuentos Exclusivos<br />
          ¡Sumérgete en la lectura!
        </h1>
      </section>

      <main className="main-content">
        <aside className="sidebar">
          <p className="sidebar-heading">CATEGORÍA</p>
          <ul className="sidebar-list">
            <li className="sidebar-item">
              {!selectedCategory && <span className="sidebar-indicator"></span>}
              <button className={`sidebar-link${!selectedCategory ? ' active' : ''}`} onClick={() => setSelectedCategory('')}>
                Todos los libros
              </button>
            </li>
            {allCategories.map((cat) => (
              <li key={cat} className="sidebar-item">
                {selectedCategory === cat && <span className="sidebar-indicator"></span>}
                <button className={`sidebar-link${selectedCategory === cat ? ' active' : ''}`} onClick={() => setSelectedCategory(cat)}>
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="book-gallery">
          <h2 className="gallery-title">
            {searchQuery ? `Resultados para: "${searchQuery}"` : selectedCategory || '¿Qué quieres leer hoy?'}
          </h2>

          {loading ? (
            <div className="loading">Cargando libros...</div>
          ) : error ? (
            <div className="alert alert-error">Error al cargar: {error}</div>
          ) : books.length === 0 ? (
            <p className="empty-text">No se encontraron libros</p>
          ) : (
            <div className="book-grid">
              {books.map((book) => {
                const inCart = cart.find((i) => i.bookId === book.id);
                return (
                  <article key={book.id} className="book-card">
                    <div className="book-cover" style={{ background: getColor(book.id) }}>
                      <span className="book-initials">{getInitials(book.title)}</span>
                    </div>
                    <div className="book-info">
                      <div>
                        <h3 className="book-title">{book.title}</h3>
                        <p className="book-author">{book.authors?.join(', ')}</p>
                        <div className="book-meta">
                          {book.availability === 'Available' ? (
                            <span className="availability-badge">Disponible</span>
                          ) : (
                            <span className="availability-badge out-of-stock">Sin stock</span>
                          )}
                          <span className="stock-label">Stock: {book.stock}</span>
                        </div>
                      </div>
                      <div className="price-container">
                        <p className="current-price">${Number(book.price).toLocaleString()}</p>
                        {book.availability === 'Available' ? (
                          inCart ? (
                            <div className="cart-qty-row">
                              <button className="qty-btn" onClick={() => updateQty(book.id, inCart.quantity - 1, book.stock)}>−</button>
                              <span className="qty-num">{inCart.quantity}</span>
                              <button className="qty-btn" onClick={() => updateQty(book.id, inCart.quantity + 1, book.stock)} disabled={inCart.quantity >= book.stock}>+</button>
                            </div>
                          ) : (
                            <button className="add-btn" onClick={() => addToCart(book)}>Agregar al carrito</button>
                          )
                        ) : (
                          <button className="add-btn add-btn-disabled" disabled>Sin stock</button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Panel del carrito */}
      {cartOpen && (
        <div className="cart-overlay" onClick={() => setCartOpen(false)}>
          <div className="cart-panel" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header">
              <h2 className="cart-title">🛒 Tu carrito</h2>
              <button className="cart-close" onClick={() => setCartOpen(false)}>✕</button>
            </div>

            {orderSuccess ? (
              <div className="cart-success">
                <p className="cart-success-icon">✅</p>
                <p className="cart-success-text">¡Pedido creado exitosamente!</p>
                <button className="add-btn" onClick={() => { setCartOpen(false); navigate('/orders'); }}>
                  Ver mis pedidos
                </button>
              </div>
            ) : cart.length === 0 ? (
              <p className="cart-empty">Tu carrito está vacío</p>
            ) : (
              <>
                <ul className="cart-items">
                  {cart.map((item) => (
                    <li key={item.bookId} className="cart-item">
                      <div className="cart-item-info">
                        <span className="cart-item-title">{item.title}</span>
                        <span className="cart-item-price">${Number(item.price).toLocaleString()}</span>
                      </div>
                      <div className="cart-item-actions">
                        <button className="qty-btn" onClick={() => updateQty(item.bookId, item.quantity - 1, item.stock)}>−</button>
                        <span className="qty-num">{item.quantity}</span>
                        <button className="qty-btn" onClick={() => updateQty(item.bookId, item.quantity + 1, item.stock)} disabled={item.quantity >= item.stock}>+</button>
                        <button className="cart-remove" onClick={() => removeFromCart(item.bookId)}>🗑</button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="cart-footer">
                  <div className="cart-total">
                    <span>Total:</span>
                    <strong>${cartTotal.toLocaleString()}</strong>
                  </div>
                  <button
                    className="add-btn checkout-btn"
                    onClick={handleCheckout}
                    disabled={checkingOut}
                  >
                    {checkingOut ? 'Procesando...' : user ? 'Finalizar compra' : 'Iniciar sesión para comprar'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
