import { useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from './config';

async function getCsrf() {
  const response = await fetch(`${API_BASE_URL}/api/auth/csrf`, { credentials: 'include' });
  if (!response.ok) throw new Error('Could not start a secure session.');
  return (await response.json()).token;
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) headers['X-XSRF-TOKEN'] = await getCsrf();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options, method, headers, credentials: 'include',
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || body.message || `Request failed (${response.status})`);
  return body;
}

const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value || 0);

function BrandLogo() {
  return <span className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 36 36" focusable="false">
      <path d="M16 23c2-5 5-7 9-6 4 1 7 5 6 10-1 5-6 7-11 5-4-1-6-5-4-9Z" fill="#f7f5ff" />
      <path d="M3 36c.5-8 3.5-12 9.5-12 5.7 0 8.7 4 9.2 12" fill="#fff" />
      <path d="M12.5 22c3.5 4.5 8.5 6.5 13.5 4.5" fill="none" stroke="#f0b18c" strokeLinecap="round" strokeWidth="3" />
      <circle cx="12" cy="12" r="6.5" fill="#f3bc98" />
      <path d="M5.5 12c.2-5 3.2-8 7.5-8 3.5 0 6 2 6.7 5.5-2.1-.9-3.8-2.1-5-3.7-1.6 2.2-4.3 3.8-9.2 4.1Z" fill="#38316f" />
      <path d="m19 19 .5-5 4 3m1 1 4-4 1 6" fill="#f7f5ff" />
      <path d="M19 19c0-3 2.1-5 5-5s5 2 5 5-2.1 5-5 5-5-2-5-5Z" fill="#fff" />
      <circle cx="22.5" cy="19" r=".65" fill="#38316f" /><circle cx="26" cy="19" r=".65" fill="#38316f" />
      <path d="m23.7 21 1 .6 1-.6m-2.5 1.4-2 .4m5.5-.4 2 .4" fill="none" stroke="#b48bce" strokeLinecap="round" strokeWidth=".7" />
    </svg>
  </span>;
}

function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ displayName: '', username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (mode === 'register') {
        await request('/api/auth/register', { method: 'POST', body: JSON.stringify(form) });
      }
      const user = await request('/api/auth/login', {
        method: 'POST', body: JSON.stringify({ username: form.username, password: form.password }),
      });
      onLogin(user);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell">
    <section className="auth-story">
      <div className="brand brand-light"><BrandLogo /><span>putu</span></div>
      <div className="story-copy">
        <span className="eyebrow light-eyebrow">YOUR WORKSPACE, IN FOCUS</span>
        <h1>Make room for<br /><em>your best work.</em></h1>
        <p>A calm space to keep projects moving, stay on top of your work, and get a hand from AI when you need it.</p>
        <div className="story-note"><span className="spark">✳</span><span>One clear view of everything that matters.</span></div>
      </div>
      <div className="story-orbit orbit-one"/><div className="story-orbit orbit-two"/>
      <span className="story-footer">BUILT FOR THE WAY YOU WORK</span>
    </section>
    <section className="auth-panel">
      <div className="mobile-brand brand"><BrandLogo /><span>putu</span></div>
      <div className="auth-card">
        <span className="eyebrow">WELCOME TO PUTU</span>
        <h2>{mode === 'login' ? 'Good to see you.' : 'Let’s get you started.'}</h2>
        <p className="muted">{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create your account and set up your workspace.'}</p>
        <form onSubmit={submit} className="form-stack">
          {mode === 'register' && <label>Your name<input name="displayName" value={form.displayName} onChange={update} placeholder="Alex Morgan" minLength="2" maxLength="100" required /></label>}
          <label>Username<input name="username" value={form.username} onChange={update} placeholder="alex.morgan" autoComplete="username" minLength="3" maxLength="80" required /></label>
          <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'register' ? '8' : undefined} required /></label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<span>→</span></button>
        </form>
        <p className="switch-auth">{mode === 'login' ? 'New to putu?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}> {mode === 'login' ? 'Create account' : 'Sign in'}</button></p>
        <div className="secure-note"><span>◈</span> Your password is protected with secure hashing.</div>
      </div>
      <div className="auth-bottom">© 2026 putu Workspace <span>Privacy&nbsp;&nbsp; · &nbsp;&nbsp;Help</span></div>
    </section>
  </main>;
}

function AgentWorkspace({ activeTab, onTabChange, assistantEnabled }) {
  const [refinedData, setRefinedData] = useState('');
  const [refinementStatus, setRefinementStatus] = useState('Ready');
  const [refining, setRefining] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userError, setUserError] = useState('');
  const [query, setQuery] = useState('');
  const [attribute, setAttribute] = useState('');
  const [results, setResults] = useState([]);
  const [resultQuery, setResultQuery] = useState('');
  const [resultAttribute, setResultAttribute] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [catalogStatus, setCatalogStatus] = useState('Search the mobile product catalog.');
  const [searching, setSearching] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  const [catalogError, setCatalogError] = useState('');

  async function loadUsers() {
    setLoadingUsers(true);
    setUserError('');
    try {
      setUsers(await request('/api/agents/users'));
    } catch (e) {
      setUserError(e.message);
    } finally {
      setLoadingUsers(false);
    }
  }

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
  }, [activeTab]);

  async function refineProducts() {
    setRefining(true);
    setRefinementStatus('Reading your product data and refining it…');
    setRefinedData('');
    try {
      const data = await request('/api/assistant/refine-products', { method: 'POST' });
      setRefinedData(data.refinedData);
      setRefinementStatus('Refinement complete');
    } catch (e) {
      setRefinementStatus(e.message);
    } finally {
      setRefining(false);
    }
  }

  async function loadCatalogPage(searchTerm, searchAttribute, page) {
    if (!searchTerm) return;

    setSearching(true);
    setCatalogError('');
    setCatalogStatus(page === 0 ? 'Searching catalog…' : 'Loading results…');
    try {
      const params = new URLSearchParams({
        q: searchTerm,
        attribute: searchAttribute,
        page: String(page),
        limit: '8',
      });
      const data = await request(`/api/catalog/search?${params}`);
      setResults(data.content);
      setResultQuery(searchTerm);
      setResultAttribute(searchAttribute);
      setCurrentPage(data.page);
      setTotalPages(data.totalPages);
      setTotalResults(data.totalElements);
      setCatalogStatus(data.totalPages
        ? `${data.totalElements} result${data.totalElements === 1 ? '' : 's'} · Page ${data.page + 1} of ${data.totalPages}`
        : '0 results');
    } catch (e) {
      setResults([]);
      setTotalPages(0);
      setTotalResults(0);
      setCatalogError(e.message);
      setCatalogStatus('Catalog search failed');
    } finally {
      setSearching(false);
    }
  }

  async function searchCatalog(event) {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) return;
    await loadCatalogPage(searchTerm, attribute, 0);
  }

  async function askCatalog(event) {
    event.preventDefault();
    const currentQuestion = question.trim();
    if (!currentQuestion || !assistantEnabled) return;

    setAsking(true);
    setCatalogError('');
    setAnswer('');
    try {
      const data = await request('/api/catalog/chat', {
        method: 'POST',
        body: JSON.stringify({ question: currentQuestion }),
      });
      setAnswer(data.answer);
    } catch (e) {
      setCatalogError(e.message);
    } finally {
      setAsking(false);
    }
  }

  return <section className="agent-workspace">
    <nav className="agent-tabs" aria-label="AI tools">
      <button className={activeTab === 'refinement' ? 'active' : ''} aria-current={activeTab === 'refinement' ? 'page' : undefined} onClick={() => onTabChange('refinement')}>AI Data Refinement</button>
      <button className={activeTab === 'users' ? 'active' : ''} aria-current={activeTab === 'users' ? 'page' : undefined} onClick={() => onTabChange('users')}>User List Agent</button>
      <button className={activeTab === 'catalog' ? 'active' : ''} aria-current={activeTab === 'catalog' ? 'page' : undefined} onClick={() => onTabChange('catalog')}>Mobile Catalog RAG</button>
    </nav>

    {activeTab === 'refinement' && <section className="panel agent-panel">
      <div className="panel-heading">
        <div><span className="eyebrow">YOUR PRODUCT CATALOG</span><h2>AI Data Refinement</h2><p>Uses only your signed-in account’s product records.</p></div>
        <button className="button button-primary" disabled={refining || !assistantEnabled} onClick={refineProducts}>{refining ? 'Refining…' : 'Refine local data'}</button>
      </div>
      {!assistantEnabled && <div className="agent-disabled">AI refinement requires the backend OpenRouter profile to be enabled.</div>}
      <div className="agent-status" role="status">{refinementStatus}</div>
      <pre className="agent-output">{refinedData || 'Your refined product data will appear here.'}</pre>
    </section>}

    {activeTab === 'users' && <section className="panel agent-panel">
      <div className="panel-heading">
        <div><span className="eyebrow">WORKSPACE DIRECTORY</span><h2>User List Agent</h2><p>Users and their product records.</p></div>
        <button className="button button-quiet" disabled={loadingUsers} onClick={loadUsers}>{loadingUsers ? 'Loading…' : 'Refresh users'}</button>
      </div>
      {userError && <div className="agent-error">{userError}</div>}
      {loadingUsers ? <div className="empty-state">Loading users…</div> : users.length ? <div className="agent-table-wrap">
        <table className="agent-table">
          <thead><tr><th>User</th><th>Username</th><th>Joined</th><th>Products</th></tr></thead>
          <tbody>{users.map((item) => <tr key={item.id}>
            <td>{item.displayName}</td>
            <td>@{item.username}</td>
            <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</td>
            <td>{item.products?.length ? <div className="agent-user-products">{item.products.map((product) => <div className="agent-user-product" key={product.id}>
              <strong>{product.name}</strong><span>{product.description || 'No description'}</span><small>{money(product.price)}</small>
            </div>)}</div> : 'No products'}</td>
          </tr>)}</tbody>
        </table>
      </div> : !userError && <div className="empty-state">No users found.</div>}
    </section>}

    {activeTab === 'catalog' && <section className="panel agent-panel">
      <div className="panel-heading"><div><span className="eyebrow">GROUNDED IN CATALOG DATA</span><h2>Mobile Catalog RAG</h2><p>Search indexed mobile catalog documents or ask a question grounded in them.</p></div></div>
      <form className="catalog-search-form" onSubmit={searchCatalog}>
        <input aria-label="Search catalog" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search models, specs, features…" required />
        <select aria-label="Catalog attribute" value={attribute} onChange={(event) => setAttribute(event.target.value)}>
          <option value="">All attributes</option><option value="camera">Camera</option><option value="battery">Battery</option><option value="gaming">Gaming</option><option value="performance">Performance</option><option value="foldable">Foldable</option><option value="premium">Premium</option><option value="rugged">Rugged</option><option value="everyday">Everyday</option>
        </select>
        <button className="button button-primary" disabled={searching || !query.trim()}>{searching ? 'Searching…' : 'Search catalog'}</button>
      </form>
      <div className="agent-status" role="status">{catalogStatus}</div>
      {results.length > 0 && <div className="catalog-result-list">{results.map((result, index) => {
        const fields = result.fields ? Object.entries(result.fields).filter(([, value]) => value) : [];
        return <article className="catalog-agent-result" key={`${result.source}-${index}`}>
          <strong>{result.fields?.modelName || result.source}</strong>
          <small>{result.source}</small>
          {fields.length ? <dl>{fields.map(([name, value]) => <div key={name}><dt>{name.replace(/([A-Z])/g, ' $1')}</dt><dd>{value}</dd></div>)}</dl> : <p>{result.excerpt}</p>}
        </article>;
      })}</div>}
      {totalPages > 1 && <nav className="catalog-pagination" aria-label="Catalog search pages">
        <button className="button button-quiet" disabled={searching || currentPage === 0} onClick={() => loadCatalogPage(resultQuery, resultAttribute, currentPage - 1)}>Previous</button>
        <span>Page {currentPage + 1} of {totalPages} <small>({totalResults} results)</small></span>
        <button className="button button-quiet" disabled={searching || currentPage + 1 >= totalPages} onClick={() => loadCatalogPage(resultQuery, resultAttribute, currentPage + 1)}>Next</button>
      </nav>}
      <form className="catalog-question-form" onSubmit={askCatalog}>
        <input aria-label="Ask the catalog agent" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about the catalog…" required />
        <button className="button button-primary" disabled={asking || !question.trim() || !assistantEnabled}>{asking ? 'Thinking…' : 'Ask catalog agent'}</button>
      </form>
      {!assistantEnabled && <div className="agent-disabled">Catalog search is available; AI answers require the backend OpenRouter profile.</div>}
      {catalogError && <div className="agent-error">{catalogError}</div>}
      {(answer || asking) && <div className="catalog-agent-answer" aria-live="polite">{asking ? 'Retrieving catalog context and generating an answer…' : answer}</div>}
    </section>}
  </section>;
}

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState('overview');
  const [agentTab, setAgentTab] = useState('refinement');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState('');
  const [productForm, setProductForm] = useState({ name: '', description: '', price: '' });
  const [showProductForm, setShowProductForm] = useState(false);
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState([]);
  const [assistantEnabled, setAssistantEnabled] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [asking, setAsking] = useState(false);

  async function loadProducts() {
    setLoadingProducts(true);
    try { setProducts(await request('/api/products')); setError(''); }
    catch (e) { setError(e.message); }
    finally { setLoadingProducts(false); }
  }

  useEffect(() => {
    request('/api/auth/me').then(setUser).catch(() => setUser(null)).finally(() => setChecking(false));
  }, []);
  useEffect(() => {
    if (user) {
      loadProducts();
      request('/api/meta/features').then(features => setAssistantEnabled(features.assistantEnabled)).catch(() => setAssistantEnabled(false));
    }
  }, [user]);

  const totalValue = useMemo(() => products.reduce((sum, product) => sum + Number(product.price || 0), 0), [products]);

  async function logout() {
    try { await request('/api/auth/logout', { method: 'POST' }); } catch { /* Clear the local view even if the session already expired. */ }
    setUser(null); setProducts([]); setChat([]); setPage('overview');
  }

  async function saveProduct(event) {
    event.preventDefault(); setMessage('');
    try {
      await request('/api/products', { method: 'POST', body: JSON.stringify({ ...productForm, price: Number(productForm.price) }) });
      setProductForm({ name: '', description: '', price: '' }); setShowProductForm(false); setMessage('Product added to your workspace.'); await loadProducts();
    } catch (e) { setError(e.message); }
  }

  async function deleteProduct(id) {
    try { await request(`/api/products/${id}`, { method: 'DELETE' }); await loadProducts(); }
    catch (e) { setError(e.message); }
  }

  async function askAssistant(event) {
    event.preventDefault(); if (!prompt.trim() || !assistantEnabled) return;
    const question = prompt.trim(); setChat((items) => [...items, { role: 'user', text: question }]); setPrompt(''); setAsking(true); setError('');
    try {
      const answer = await request('/api/assistant/chat', { method: 'POST', body: JSON.stringify({ message: question }) });
      setChat((items) => [...items, { role: 'assistant', text: answer.reply }]);
    } catch (e) { setError(e.message); }
    finally { setAsking(false); }
  }

  if (checking) return <div className="loading-screen"><BrandLogo /><span>Loading your workspace</span></div>;
  if (!user) return <Login onLogin={setUser} />;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><BrandLogo /><span>putu</span></div>
      <div className="workspace-label">WORKSPACE <span className="workspace-dot"/></div>
      <nav className="side-nav">
        <button className={page === 'overview' ? 'active' : ''} onClick={() => setPage('overview')}><span className="nav-icon">◫</span> Overview</button>
        <button className={page === 'products' ? 'active' : ''} onClick={() => setPage('products')}><span className="nav-icon">▤</span> Products <span className="nav-count">{products.length}</span></button>
        <button className={page === 'assistant' ? 'active' : ''} onClick={() => setPage('assistant')}><span className="nav-icon ai-icon">✳</span> AI assistant <span className="nav-new">NEW</span></button>
        <button className={page === 'agents' ? 'active' : ''} onClick={() => setPage('agents')}><span className="nav-icon ai-icon">✧</span> AI tools</button>
        <button className="logout-nav" aria-label="Log out" title="Log out" onClick={logout}><span className="nav-icon">↪</span> Log out</button>
      </nav>
      <div className="sidebar-bottom">
        <div className="profile-row"><span className="avatar">{user.displayName?.slice(0, 1).toUpperCase()}</span><span className="profile-copy"><strong>{user.displayName}</strong><small>@{user.username}</small></span></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{page === 'overview' ? 'Overview' : page === 'products' ? 'Products' : page === 'agents' ? 'AI tools' : 'AI assistant'}</strong></div><div className="top-actions"><span className="today-label">YOUR PERSONAL WORKSPACE</span><button className="icon-button" aria-label="Notifications">♧<i/></button><span className="top-avatar" title={user.displayName}>{user.displayName?.slice(0, 1).toUpperCase()}</span></div></header>
      <div className="content-area">
        {error && <div className="notice notice-error"><span>{error}</span><button onClick={() => setError('')}>×</button></div>}
        {message && <div className="notice notice-success"><span>{message}</span><button onClick={() => setMessage('')}>×</button></div>}

        {page === 'agents' ? <AgentWorkspace activeTab={agentTab} onTabChange={setAgentTab} assistantEnabled={assistantEnabled} /> : page !== 'assistant' ? <>
          <section className="welcome-row"><div><span className="eyebrow">{page === 'overview' ? 'MONDAY, NOVEMBER 30' : 'YOUR CATALOG'}</span><h1>{page === 'overview' ? <>Good morning, {user.displayName.split(' ')[0]} <span className="wave">✳</span></> : 'Your products'}</h1><p>{page === 'overview' ? 'Here’s what’s happening in your workspace today.' : 'Keep your product information organized in one place.'}</p></div><button className="button button-primary" onClick={() => { setShowProductForm(true); setPage('products'); }}><span>＋</span> Add a product</button></section>
          <section className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span className="stat-icon icon-violet">▤</span><span className="stat-context">IN YOUR CATALOG</span></div><strong>{products.length.toString().padStart(2, '0')}</strong><span className="stat-caption">Total products</span><div className="stat-foot"><span className="stat-line violet-line"/>All products in one view</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon icon-green">◈</span><span className="stat-context">CURRENT CATALOG VALUE</span></div><strong>{money(totalValue)}</strong><span className="stat-caption">Combined product value</span><div className="stat-foot"><span className="stat-line green-line"/>Based on listed prices</div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-icon icon-amber">✳</span><span className="stat-context">YOUR WORKSPACE</span></div><strong className="stat-word">All set</strong><span className="stat-caption">Your account is active</span><div className="stat-foot"><span className="status-pip"/>Signed in as @{user.username}</div></article>
          </section>
          <section className="panel products-panel"><div className="panel-heading"><div><span className="eyebrow">KEEP THINGS MOVING</span><h2>{page === 'overview' ? 'Recently added' : 'All products'}</h2></div><button className="text-button" onClick={() => setPage('products')}>View all <span>→</span></button></div>
            {showProductForm && <form className="product-form" onSubmit={saveProduct}><label>Product name<input required maxLength="160" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} placeholder="e.g. Focus planner" /></label><label>Description<input maxLength="2000" value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} placeholder="A short description" /></label><label>Price<input required min="0" step="0.01" type="number" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: e.target.value })} placeholder="0.00" /></label><button className="button button-primary">Save product</button><button type="button" className="button button-quiet" onClick={() => setShowProductForm(false)}>Cancel</button></form>}
            {loadingProducts ? <div className="empty-state">Loading products…</div> : products.length ? <div className="product-list">{(page === 'overview' ? products.slice(0, 5) : products).map((product, index) => <div className="product-row" key={product.id}><span className={`product-thumb thumb-${index % 4}`}>{product.name?.slice(0, 1).toUpperCase()}</span><span className="product-info"><strong>{product.name}</strong><small>{product.description || 'No description added'}</small></span><span className="product-status"><i/> Active</span><strong className="product-price">{money(product.price)}</strong><button className="delete-button" title="Delete product" onClick={() => deleteProduct(product.id)}>×</button></div>)}</div> : <div className="empty-state"><span className="empty-art">▤</span><strong>Your catalog starts here</strong><span>Add your first product to keep your workspace up to date.</span><button className="text-button" onClick={() => setShowProductForm(true)}>Add your first product →</button></div>}
          </section>
        </> : <section className="assistant-page"><div className="assistant-intro"><span className="assistant-large-icon">✳</span><span className="eyebrow">YOUR AI WORKMATE</span><h1>A little help goes a long way.</h1><p>Ask a question, brainstorm an idea, or get a fresh perspective on your work.</p></div><div className="chat-card"><div className="chat-head"><span className="assistant-small-icon">✳</span><span><strong>putu assistant</strong><small>Powered by OpenRouter</small></span><span className="online-pill"><i/> READY</span></div>{!assistantEnabled && <div className="assistant-disabled">AI chat is turned off. Start the backend with the <code>openrouter</code> profile and set <code>OPENROUTER_API_KEY</code> to enable it.</div>}<div className="chat-messages">{chat.length === 0 ? <div className="chat-empty"><span>✳</span><strong>What can I help you with?</strong><p>Start with a question or choose a prompt below.</p><div className="suggestions"><button onClick={() => setPrompt('Help me prioritize my work today.')}>Help me prioritize my work</button><button onClick={() => setPrompt('Give me ideas for organizing this catalog.')}>Ideas for my catalog</button></div></div> : chat.map((item, index) => <div className={`chat-bubble ${item.role}`} key={index}><span>{item.role === 'assistant' ? '✳' : user.displayName.slice(0, 1).toUpperCase()}</span><p>{item.text}</p></div>)}{asking && <div className="chat-bubble assistant"><span>✳</span><p className="typing">Thinking<span>.</span><span>.</span><span>.</span></p></div>}</div><form className="chat-form" onSubmit={askAssistant}><textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Ask anything…" rows="1" onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form.requestSubmit(); } }} /><button className="send-button" disabled={asking || !prompt.trim() || !assistantEnabled} aria-label="Send message">↑</button><small>AI can make mistakes. Check important details.</small></form></div></section>}
      </div>
    </main>
  </div>;
}

export default App;
