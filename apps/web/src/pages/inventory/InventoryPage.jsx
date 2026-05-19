import { useState, useEffect, useCallback } from 'react';
import { booksService } from '../../services/books.service';
import { authorsService } from '../../services/authors.service';
import { categoriesService } from '../../services/categories.service';
import Modal from '../../components/ui/Modal';

const emptyBook = {
  isbn: '', title: '', description: '', authorId: '',
  categoryId: '', editorial: '', anioPublicacion: '', price: '', stock: '', code: '',
};

export default function InventoryPage() {
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ q: '', author: '', category: '', availability: '' });

  // Modal libro
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyBook);
  const [saving, setSaving] = useState(false);

  // Inline crear categoría (dentro del form de libro)
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  // Inline crear autor (dentro del form de libro)
  const [newAuthorName, setNewAuthorName] = useState('');
  const [creatingAuthor, setCreatingAuthor] = useState(false);

  // Modal gestión categorías
  const [catMgmtOpen, setCatMgmtOpen] = useState(false);
  const [newCatMgmtName, setNewCatMgmtName] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Modal gestión autores
  const [authorMgmtOpen, setAuthorMgmtOpen] = useState(false);
  const [newAuthorMgmtName, setNewAuthorMgmtName] = useState('');
  const [savingAuthor, setSavingAuthor] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [booksRes, authorsRes, categoriesRes] = await Promise.all([
        booksService.list(filters),
        authorsService.list(),
        categoriesService.list(),
      ]);
      setBooks(booksRes.items || booksRes);
      setAuthors(authorsRes.items || authorsRes);
      setCategories(categoriesRes.items || categoriesRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadData(); }, [loadData]);

  function handleFilterChange(e) {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyBook);
    setError('');
    setNewCategoryName('');
    setNewAuthorName('');
    setModalOpen(true);
  }

  function openEdit(book) {
    setEditingId(book.id);
    setError('');
    setNewCategoryName('');
    setNewAuthorName('');
    setForm({
      code: book.code || '',
      isbn: book.isbn || '',
      title: book.title || '',
      description: book.description || '',
      authorId: book.authorId || '',
      categoryId: book.categoryId || '',
      editorial: book.editorial || '',
      anioPublicacion: book.anioPublicacion || '',
      price: book.price || '',
      stock: book.stock || '',
    });
    setModalOpen(true);
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        anioPublicacion: form.anioPublicacion ? Number(form.anioPublicacion) : undefined,
      };
      if (editingId) {
        await booksService.update(editingId, payload);
      } else {
        await booksService.create(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book) {
    if (!window.confirm(`¿Eliminar "${book.title}"?`)) return;
    try {
      setError('');
      await booksService.remove(book.id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  // ── Inline crear categoría (desde el form de libro) ──
  async function handleCreateCategory() {
    const name = newCategoryName.trim();
    if (!name) return;
    setCreatingCategory(true);
    try {
      const created = await categoriesService.create({ name });
      setCategories((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, categoryId: String(created.id) }));
      setNewCategoryName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingCategory(false);
    }
  }

  // ── Inline crear autor (desde el form de libro) ──
  async function handleCreateAuthor() {
    const name = newAuthorName.trim();
    if (!name) return;
    setCreatingAuthor(true);
    try {
      const created = await authorsService.create({ name });
      setAuthors((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, authorId: String(created.id) }));
      setNewAuthorName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingAuthor(false);
    }
  }

  // ── Gestión categorías (modal independiente) ──
  async function handleAddCategoryMgmt() {
    const name = newCatMgmtName.trim();
    if (!name) return;
    setSavingCat(true);
    try {
      const created = await categoriesService.create({ name });
      setCategories((prev) => [...prev, created]);
      setNewCatMgmtName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingCat(false);
    }
  }

  async function handleDeleteCategory(cat) {
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}"?\nSolo se puede eliminar si ningún libro la usa.`)) return;
    try {
      await categoriesService.remove(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      setError(err.message);
    }
  }

  // ── Gestión autores (modal independiente) ──
  async function handleAddAuthorMgmt() {
    const name = newAuthorMgmtName.trim();
    if (!name) return;
    setSavingAuthor(true);
    try {
      const created = await authorsService.create({ name });
      setAuthors((prev) => [...prev, created]);
      setNewAuthorMgmtName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingAuthor(false);
    }
  }

  async function handleDeleteAuthor(author) {
    if (!window.confirm(`¿Eliminar al autor "${author.name}"?\nSolo se puede eliminar si ningún libro lo tiene asignado.`)) return;
    try {
      await authorsService.remove(author.id);
      setAuthors((prev) => prev.filter((a) => a.id !== author.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Inventario</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Nuevo libro</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="filters-bar">
        <input className="filter-input" name="q" placeholder="Buscar..." value={filters.q} onChange={handleFilterChange} />
        <select className="filter-select" name="author" value={filters.author} onChange={handleFilterChange}>
          <option value="">Todos los autores</option>
          {authors.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}
        </select>
        <button className="btn btn-sm btn-outline" onClick={() => { setError(''); setAuthorMgmtOpen(true); }}>
          Gestionar autores
        </button>
        <select className="filter-select" name="category" value={filters.category} onChange={handleFilterChange}>
          <option value="">Todas las categorías</option>
          {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
        <button className="btn btn-sm btn-outline" onClick={() => { setError(''); setCatMgmtOpen(true); }}>
          Gestionar categorías
        </button>
        <select className="filter-select" name="availability" value={filters.availability} onChange={handleFilterChange}>
          <option value="">Todos los estados</option>
          <option value="available">Disponible</option>
          <option value="reserved">Reservado</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Cargando inventario...</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Título</th>
                <th>Autor</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {books.length === 0 ? (
                <tr><td colSpan={8} className="empty-row">No hay libros registrados</td></tr>
              ) : books.map((book) => (
                <tr key={book.id}>
                  <td><span className="code-badge">{book.code}</span></td>
                  <td className="cell-title">{book.title}</td>
                  <td>{book.authors?.join(', ')}</td>
                  <td>{book.category}</td>
                  <td><span className={`stock-badge ${book.stock > 0 ? 'stock-ok' : 'stock-low'}`}>{book.stock}</span></td>
                  <td>${Number(book.price).toLocaleString()}</td>
                  <td><span className={`status-badge ${book.stock > 0 ? 'status-available' : 'status-reserved'}`}>{book.stock > 0 ? 'Disponible' : 'Reservado'}</span></td>
                  <td>
                    <button className="btn btn-sm btn-outline" onClick={() => openEdit(book)}>Editar</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(book)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: crear / editar libro */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Editar libro' : 'Nuevo libro'}>
        <form onSubmit={handleSave} className="crud-form">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="title">Título *</label>
              <input id="title" name="title" value={form.title} onChange={handleFormChange} required />
            </div>
            <div className="field">
              <label htmlFor="isbn">ISBN *</label>
              <input id="isbn" name="isbn" value={form.isbn} onChange={handleFormChange} required />
            </div>
            <div className="field">
              <label htmlFor="code">Código interno</label>
              <input id="code" name="code" value={form.code} onChange={handleFormChange} placeholder="BL-XXX" />
            </div>

            <div className="field">
              <label htmlFor="authorId">Autor *</label>
              <select id="authorId" name="authorId" value={form.authorId} onChange={handleFormChange} required>
                <option value="">Seleccionar autor</option>
                {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <div className="new-category-row">
                <input
                  className="new-category-input"
                  placeholder="Nuevo autor..."
                  value={newAuthorName}
                  onChange={(e) => setNewAuthorName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCreateAuthor(); } }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={handleCreateAuthor}
                  disabled={!newAuthorName.trim() || creatingAuthor}
                >
                  {creatingAuthor ? '...' : '+ Crear'}
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="categoryId">Categoría *</label>
              <select id="categoryId" name="categoryId" value={form.categoryId} onChange={handleFormChange} required>
                <option value="">Seleccionar categoría</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="new-category-row">
                <input
                  className="new-category-input"
                  placeholder="Nueva categoría..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCreateCategory(); } }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={handleCreateCategory}
                  disabled={!newCategoryName.trim() || creatingCategory}
                >
                  {creatingCategory ? '...' : '+ Crear'}
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="editorial">Editorial</label>
              <input id="editorial" name="editorial" value={form.editorial} onChange={handleFormChange} />
            </div>
            <div className="field">
              <label htmlFor="anioPublicacion">Año publicación</label>
              <input id="anioPublicacion" name="anioPublicacion" type="number" value={form.anioPublicacion} onChange={handleFormChange} />
            </div>
            <div className="field">
              <label htmlFor="price">Precio *</label>
              <input id="price" name="price" type="number" step="0.01" value={form.price} onChange={handleFormChange} required />
            </div>
            <div className="field">
              <label htmlFor="stock">Stock *</label>
              <input id="stock" name="stock" type="number" value={form.stock} onChange={handleFormChange} required />
            </div>
            <div className="field field-full">
              <label htmlFor="description">Descripción</label>
              <textarea id="description" name="description" rows={3} value={form.description} onChange={handleFormChange} />
            </div>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </form>
      </Modal>

      {/* Modal: gestión de categorías */}
      <Modal open={catMgmtOpen} onClose={() => setCatMgmtOpen(false)} title="Gestionar categorías">
        <div className="mgmt-modal">
          <div className="new-category-row" style={{ marginBottom: '16px' }}>
            <input
              className="new-category-input"
              placeholder="Nombre de nueva categoría..."
              value={newCatMgmtName}
              onChange={(e) => setNewCatMgmtName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCategoryMgmt(); } }}
            />
            <button
              className="btn btn-sm btn-primary"
              onClick={handleAddCategoryMgmt}
              disabled={!newCatMgmtName.trim() || savingCat}
            >
              {savingCat ? '...' : '+ Agregar'}
            </button>
          </div>
          {error && <div className="alert alert-error" style={{ marginBottom: '12px' }}>{error}</div>}
          <ul className="mgmt-list">
            {categories.length === 0 && <li className="mgmt-empty">No hay categorías</li>}
            {categories.map((cat) => (
              <li key={cat.id} className="mgmt-item">
                <span className="mgmt-name">{cat.name}</span>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => handleDeleteCategory(cat)}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Modal>

      {/* Modal: gestión de autores */}
      <Modal open={authorMgmtOpen} onClose={() => setAuthorMgmtOpen(false)} title="Gestionar autores">
        <div className="mgmt-modal">
          <div className="new-category-row" style={{ marginBottom: '16px' }}>
            <input
              className="new-category-input"
              placeholder="Nombre de nuevo autor..."
              value={newAuthorMgmtName}
              onChange={(e) => setNewAuthorMgmtName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddAuthorMgmt(); } }}
            />
            <button
              className="btn btn-sm btn-primary"
              onClick={handleAddAuthorMgmt}
              disabled={!newAuthorMgmtName.trim() || savingAuthor}
            >
              {savingAuthor ? '...' : '+ Agregar'}
            </button>
          </div>
          {error && <div className="alert alert-error" style={{ marginBottom: '12px' }}>{error}</div>}
          <ul className="mgmt-list">
            {authors.length === 0 && <li className="mgmt-empty">No hay autores</li>}
            {authors.map((author) => (
              <li key={author.id} className="mgmt-item">
                <span className="mgmt-name">{author.name}</span>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => handleDeleteAuthor(author)}
                >
                  Eliminar
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </div>
  );
}
