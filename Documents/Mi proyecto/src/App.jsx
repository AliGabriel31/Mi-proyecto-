import { useEffect, useState } from 'react'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4001/api'

function App() {
  const [products, setProducts] = useState([])
  const [notifications, setNotifications] = useState([])
  const [vendors, setVendors] = useState([])
  const [user, setUser] = useState(null)
  const [authToken, setAuthToken] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [activeTab, setActiveTab] = useState('explorar')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [message, setMessage] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [vendorMessage, setVendorMessage] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [registerName, setRegisterName] = useState('')
  const [registerEmail, setRegisterEmail] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [registerRole, setRegisterRole] = useState('buyer')
  const [registerVendorName, setRegisterVendorName] = useState('')
  const [vendorForms, setVendorForms] = useState({})
  const [newProductName, setNewProductName] = useState('')
  const [newProductPrice, setNewProductPrice] = useState('')
  const [newProductImage, setNewProductImage] = useState('')
  const [newProductDescription, setNewProductDescription] = useState('')
  const [isPublishing, setIsPublishing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const storedToken = localStorage.getItem('market_token')
    const storedUser = localStorage.getItem('market_user')
    if (storedToken && storedUser) {
      setAuthToken(storedToken)
      setUser(JSON.parse(storedUser))
    }
  }, [])

  useEffect(() => {
    fetch(`${apiUrl}/products`).then((res) => res.json()).then(setProducts)
    fetch(`${apiUrl}/notifications`).then((res) => res.json()).then(setNotifications)
    // detect country via a simple IP lookup service
    fetch('https://ipapi.co/json/').then((r) => r.json()).then((data) => {
      const country = data.country || 'US'
      setSelectedCountry(country)
      // fetch trending for country
      fetch(`${apiUrl}/trending/${country}`).then((res) => res.json()).then(setTrending)
    }).catch(() => {
      setSelectedCountry('US')
      fetch(`${apiUrl}/trending/US`).then((res) => res.json()).then(setTrending)
    })
    fetch(`${apiUrl}/vendors`).then((res) => res.json()).then(setVendors)
    fetch(`${apiUrl}/vendors`).then((res) => res.json()).then((data) => {
      setVendors(data)
      const map = {}
      data.forEach((v) => {
        map[v.id] = { ...v }
      })
      setVendorForms(map)
    })
  }, [])

  const [selectedCountry, setSelectedCountry] = useState('US')
  const [trending, setTrending] = useState([])

  const authHeaders = authToken ? { Authorization: `Bearer ${authToken}` } : {}

  const handleLogin = async () => {
    setAuthMessage('')
    const response = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: loginEmail, password: loginPassword })
    })
    const data = await response.json()
    if (!data.success) {
      setAuthMessage(data.error || 'Error en el inicio de sesión')
      return
    }

    setUser(data.user)
    setAuthToken(data.token)
    localStorage.setItem('market_token', data.token)
    localStorage.setItem('market_user', JSON.stringify(data.user))
    setAuthMessage(`Bienvenido ${data.user.name}`)
    setMessage('Sesión iniciada correctamente.')
  }

  const handleRegister = async () => {
    setAuthMessage('')
    const response = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: registerName,
        email: registerEmail,
        password: registerPassword,
        role: registerRole,
        vendorName: registerRole === 'vendor' ? registerVendorName : undefined
      })
    })
    const data = await response.json()
    if (!data.success) {
      setAuthMessage(data.error || 'Error en el registro')
      return
    }

    setAuthMessage('Registro completo. Ya puedes iniciar sesión.')
    setAuthMode('login')
    setRegisterName('')
    setRegisterEmail('')
    setRegisterPassword('')
    setRegisterVendorName('')
  }

  const handleLogout = () => {
    setUser(null)
    setAuthToken('')
    localStorage.removeItem('market_token')
    localStorage.removeItem('market_user')
    setMessage('Sesión cerrada.')
  }

  const handleContact = async (productId) => {
    if (!user || user.role !== 'buyer') {
      setMessage('Debes iniciar sesión como comprador para contactar a una tienda.')
      return
    }

    const response = await fetch(`${apiUrl}/contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders
      },
      body: JSON.stringify({ productId })
    })
    const data = await response.json()
    if (data.success) {
      setMessage('Ya contactaste a la tienda. Recibirás una notificación luego para calificar.')
      setProducts((current) =>
        current.map((product) =>
          product.id === productId ? { ...product, contacts: product.contacts + 1 } : product
        )
      )
      setNotifications((current) => [data.notification, ...current])
    } else {
      setMessage(data.error || 'No se pudo enviar la solicitud de contacto.')
    }
  }

  const handleCountryChange = (countryCode) => {
    setSelectedCountry(countryCode)
    fetch(`${apiUrl}/trending/${countryCode}`).then((res) => res.json()).then(setTrending)
  }

  const handleShareStory = (product) => {
    const storyText = `Producto: ${product.name}%0APrecio: $${product.price}%0ACompra en: ${product.storeLink}`
    window.open(`https://www.instagram.com/stories/create?text=${storyText}`, '_blank')
  }

  const handleVendorChange = (field, value) => {
    if (!user || user.role !== 'vendor') return
    const formId = user.vendorId || 'new-vendor'
    setVendorForms((current) => ({
      ...current,
      [formId]: {
        ...(current[formId] || { socials: {} }),
        socials: { ...(current[formId]?.socials || {}), [field]: value }
      }
    }))
  }

  const handleVendorFieldChange = (vendorId, field, value) => {
    setVendorForms((current) => ({
      ...current,
      [vendorId]: {
        ...(current[vendorId] || { socials: {} }),
        socials: { ...(current[vendorId]?.socials || {}), [field]: value }
      }
    }))
  }

  const handleVendorSave = async () => {
    if (!user || user.role !== 'vendor') {
      setVendorMessage('Debes iniciar sesión como vendedor para actualizar tus redes.')
      return
    }

    const formId = user.vendorId || 'new-vendor'
    const form = vendorForms[formId] || { socials: {} }
    setIsSaving(true)
    setVendorMessage('Guardando...')
    try {
      console.log('Guardando redes del vendedor', formId, form.socials)
      const response = await fetch(`${apiUrl}/vendor/socials`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({ socials: form.socials })
      })

      let data
      try {
        data = await response.json()
      } catch (err) {
        const text = await response.text().catch(() => '')
        console.error('Non-JSON response saving socials', response.status, text)
        setVendorMessage(`Error servidor: ${response.status} ${text}`)
        return
      }

      if (!response.ok || !data.success) {
        console.error('Save socials failed', response.status, data)
        setVendorMessage(data.error || `Error al guardar (status ${response.status})`)
        return
      }

      setVendors((current) => {
        const existing = current.find((item) => item.id === data.vendor.id)
        if (existing) {
          return current.map((item) => (item.id === data.vendor.id ? data.vendor : item))
        }
        return [...current, data.vendor]
      })

      if (!user.vendorId && data.user?.vendorId) {
        const updatedUser = { ...user, vendorId: data.user.vendorId }
        setUser(updatedUser)
        localStorage.setItem('market_user', JSON.stringify(updatedUser))
      }

      setProducts((current) =>
        current.map((product) =>
          product.vendor === data.vendor.name
            ? { ...product, vendorVerified: data.vendor.verified }
            : product
        )
      )
      if (!user.vendorId && data.user?.vendorId) {
        const updatedUser = { ...user, vendorId: data.user.vendorId }
        setUser(updatedUser)
        localStorage.setItem('market_user', JSON.stringify(updatedUser))
        setVendorForms((current) => {
          if (!current['new-vendor']) return current
          return {
            ...current,
            [data.user.vendorId]: current['new-vendor'],
            ['new-vendor']: undefined
          }
        })
      }

      setVendorMessage(`Datos guardados para ${data.vendor.name}. ${data.vendor.verified ? 'Badge activado.' : 'Sigue completando redes.'}`)
    } catch (err) {
      console.error('Error inesperado guardando redes', err)
      setVendorMessage('Error de red o inesperado: ' + (err.message || err))
    } finally {
      setIsSaving(false)
    }
  }

  const handleFileSelect = (event) => {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setNewProductImage(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handlePublish = async () => {
    setVendorMessage('')
    if (!user || user.role !== 'vendor') {
      setVendorMessage('Debes iniciar sesión como vendedor para publicar productos.')
      return
    }
    const vendorIsVerified = currentVendor?.verified || false
    if (!vendorIsVerified) {
      setVendorMessage('Tu cuenta debe estar verificada para publicar productos.')
      return
    }
    if (!newProductName || !newProductPrice || !newProductImage) {
      setVendorMessage('Completa nombre, precio e imagen antes de publicar.')
      return
    }
    setIsPublishing(true)
    try {
      console.log('Publicando producto', { name: newProductName, price: newProductPrice, vendorId: user.vendorId })
      setVendorMessage('Enviando publicación...')

      const response = await fetch(`${apiUrl}/vendor/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ name: newProductName, price: newProductPrice, image: newProductImage, description: newProductDescription })
      })

      let data
      try {
        data = await response.json()
      } catch (err) {
        const text = await response.text().catch(() => '')
        console.error('Non-JSON response publishing product', response.status, text)
        setVendorMessage(`Error servidor: ${response.status} ${text}`)
        return
      }

      if (!response.ok || !data.success) {
        console.error('Publish failed', response.status, data)
        setVendorMessage(data.error || `Error al publicar (status ${response.status})`)
        return
      }

      setProducts((current) => [data.product, ...current])
      setTrending((current) => (current && current.length ? [data.product, ...current] : current))
      setVendorMessage('Producto publicado correctamente.')
      setNewProductName('')
      setNewProductPrice('')
      setNewProductImage('')
      setNewProductDescription('')
    } catch (err) {
      console.error('Error inesperado al publicar', err)
      setVendorMessage('Error de red o inesperado: ' + (err.message || err))
    } finally {
      setIsPublishing(false)
    }
  }

  const currentVendor = user?.role === 'vendor' ? vendors.find((vendor) => vendor.id === user.vendorId) : null
  const vendorKey = user?.vendorId || 'new-vendor'
  const vendorForm = vendorForms[vendorKey] || { socials: {} }
  const currentVendorName = currentVendor?.name || (user?.role === 'vendor' ? `${user.name} Shop` : 'Tu tienda')
  const featured = [...products].sort((a, b) => b.favorites - a.favorites).slice(0, 4)
  const stats = products.map((product) => ({
    id: product.id,
    title: product.name,
    favorites: product.favorites,
    contacts: product.contacts,
    message: `${product.name} fue guardado en favoritos ${product.favorites} veces, pero solo ${product.contacts} personas hicieron clic en contactar.`
  }))

  // Localization helpers (simple examples)
  const formatPrice = (amount, country) => {
    try {
      const locale = country === 'ES' ? 'es-ES' : country === 'MX' ? 'es-MX' : country === 'AR' ? 'es-AR' : country === 'CO' ? 'es-CO' : country === 'VE' ? 'es-VE' : 'en-US'
      const currency = country === 'ES' ? 'EUR' : country === 'MX' ? 'MXN' : country === 'AR' ? 'ARS' : country === 'CO' ? 'COP' : country === 'VE' ? 'VES' : 'USD'
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount)
    } catch (e) {
      return `$${amount}`
    }
  }

  const translations = {
    'Camiseta Urbana': { ES: 'Camiseta Urbana', MX: 'Camiseta Urbana', AR: 'Remera Urbana' },
    'Bolso de Cuero': { ES: 'Bolso de Cuero', MX: 'Bolso de Cuero', AR: 'Bolso de Cuero' },
    'Producto ideal para looks callejeros con estilo.': { ES: 'Producto ideal para looks callejeros con estilo.', MX: 'Producto ideal para looks callejeros con estilo.', AR: 'Producto ideal para looks callejeros con estilo.' }
  }

  const localizeText = (text, country) => {
    if (!text) return ''
    const key = translations[text]
    if (!key) return text
    const code = country === 'ES' ? 'ES' : country === 'MX' ? 'MX' : country === 'AR' ? 'AR' : country === 'CO' ? 'CO' : country === 'VE' ? 'VE' : 'US'
    return key[code] || text
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <span className="brand">MarketBridge</span>
          <p>Tu puente entre tienda y cliente, sin manejo de dinero.</p>
        </div>
        <nav>
          <button onClick={() => setActiveTab('explorar')} className={activeTab === 'explorar' ? 'active' : ''}>
            Explorar
          </button>
          <button onClick={() => setActiveTab('dashboard')} className={activeTab === 'dashboard' ? 'active' : ''}>
            Panel
          </button>
          <button onClick={() => setActiveTab('notificaciones')} className={activeTab === 'notificaciones' ? 'active' : ''}>
            Notificaciones
          </button>
          <button onClick={() => setActiveTab('vendedores')} className={activeTab === 'vendedores' ? 'active' : ''}>
            Vendedores
          </button>
          <button onClick={() => setActiveTab('cuenta')} className={activeTab === 'cuenta' ? 'active' : ''}>
            Cuenta
          </button>
        </nav>
        <div className="user-panel">
          {user ? (
            <>
              <span className="user-label">{user.role === 'vendor' ? 'Vendedor' : 'Comprador'}: {user.name}</span>
              <button className="secondary small" onClick={handleLogout}>Cerrar sesión</button>
            </>
          ) : (
            <button className="secondary small" onClick={() => { setAuthMode('login'); setActiveTab('cuenta') }}>
              Iniciar sesión
            </button>
          )}
        </div>
      </header>

      <main>
        <div className="locale-bar">
          <label>
            País / Idioma:
            <select value={selectedCountry} onChange={(e) => handleCountryChange(e.target.value)}>
              <option value="US">Estados Unidos (EN, USD)</option>
              <option value="ES">España (ES, EUR)</option>
              <option value="MX">México (ES, MXN)</option>
              <option value="AR">Argentina (ES, ARS)</option>
              <option value="CO">Colombia (ES, COP)</option>
              <option value="VE">Venezuela (ES, VES)</option>
            </select>
          </label>
        </div>
        {message && <div className="alert">{message}</div>}

        {activeTab === 'explorar' && (
          <section className="explore-grid">
            <h3>Productos tendencia en tu región</h3>
            <div className="trending-grid">
              {trending.map((product) => (
                <article key={product.id} className="product-card">
                  <img src={product.image} alt={product.name} />
                  <div className="product-info">
                    <div className="badge-row">
                      <span className="product-name">{localizeText(product.name, selectedCountry)}</span>
                      {product.vendorVerified && <span className="verified">Vendedor Verificado</span>}
                    </div>
                    <p className="vendor-name">{product.vendor}</p>
                    <p className="product-price">{formatPrice(product.price, selectedCountry)}</p>
                    <p className="product-description">{localizeText(product.description, selectedCountry)}</p>
                    <div className="product-meta">
                      <span>Favoritos {product.favorites}</span>
                      <span>Contactos {product.contacts}</span>
                    </div>
                    <div className="card-actions">
                      <button onClick={() => handleContact(product.id)}>Contactar</button>
                      <button className="secondary" onClick={() => handleShareStory(product)}>
                        Compartir en Historias
                      </button>
                    </div>
                    <button className="story-card" onClick={() => setSelectedProduct(product)}>
                      Generar Historia
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <h3>Todos los productos</h3>
            <div className="all-grid">
              {products.map((product) => (
              <article key={product.id} className="product-card">
                <img src={product.image} alt={product.name} />
                <div className="product-info">
                  <div className="badge-row">
                      <span className="product-name">{localizeText(product.name, selectedCountry)}</span>
                      {product.vendorVerified && <span className="verified">Vendedor Verificado</span>}
                  </div>
                  <p className="vendor-name">{product.vendor}</p>
                    <p className="product-price">{formatPrice(product.price, selectedCountry)}</p>
                    <p className="product-description">{localizeText(product.description, selectedCountry)}</p>
                  <div className="product-meta">
                    <span>Favoritos {product.favorites}</span>
                    <span>Contactos {product.contacts}</span>
                  </div>
                  <div className="card-actions">
                    <button onClick={() => handleContact(product.id)}>Contactar</button>
                    <button className="secondary" onClick={() => handleShareStory(product)}>
                      Compartir en Historias
                    </button>
                  </div>
                  <button className="story-card" onClick={() => setSelectedProduct(product)}>
                    Generar Historia
                  </button>
                </div>
              </article>
            ))}
            </div>
          </section>
        )}

        {activeTab === 'dashboard' && (
          <section className="dashboard-grid">
            <div className="dashboard-panel">
              <h2>Comportamiento pre-venta</h2>
              <p>Observa qué productos captan interés y dónde se pierde el contacto.</p>
              <ul>
                {stats.map((item) => (
                  <li key={item.id}>{item.message}</li>
                ))}
              </ul>
            </div>
            <div className="dashboard-panel highlight">
              <h2>Productos destacados</h2>
              {featured.map((product) => (
                <div key={product.id} className="highlight-card">
                  <img src={product.image} alt={product.name} />
                  <div>
                    <strong>{product.name}</strong>
                    <span>{product.favorites} favoritos • {product.contacts} contactos</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'notificaciones' && (
          <section className="notification-panel">
            <h2>Notificaciones</h2>
            {notifications.length === 0 ? (
              <p>No hay notificaciones por ahora.</p>
            ) : (
              <ul>
                {notifications.map((note) => (
                  <li key={note.id} className={note.read ? 'read' : ''}>
                    <strong>{note.date}</strong>
                    <p>{note.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {activeTab === 'vendedores' && (
          <section className="dashboard-grid">
            <div className="dashboard-panel">
              <h2>Administración de vendedores</h2>
              <p>Edición segura de redes sociales oficiales y verificación de badge.</p>
              {vendorMessage && <div className="alert">{vendorMessage}</div>}
              {user?.role !== 'vendor' ? (
                <div className="auth-note">
                  {user ? (
                    <p>Solo los usuarios con rol <strong>vendor</strong> pueden editar redes y obtener la insignia.</p>
                  ) : (
                    <p>Inicia sesión o regístrate como vendedor para acceder a este panel.</p>
                  )}
                </div>
              ) : (
                <div className="vendor-card">
                  <div className="vendor-card-header">
                    <div>
                      <strong>{currentVendorName}</strong>
                      <span className={(currentVendor?.verified || false) ? 'verified-tag' : 'not-verified'}>
                        {(currentVendor?.verified || false) ? 'Verificado' : 'No verificado'}
                      </span>
                    </div>
                    <button className="secondary" onClick={handleVendorSave} disabled={isSaving}>
                      {isSaving ? 'Guardando...' : 'Guardar'}
                    </button>
                  </div>

                  <label>
                    Instagram
                    <input
                      type="text"
                      value={vendorForm.socials.instagram || ''}
                      onChange={(event) => handleVendorFieldChange(vendorKey, 'instagram', event.target.value)}
                      placeholder="https://instagram.com/tienda"
                    />
                  </label>
                  <label>
                    Facebook
                    <input
                      type="text"
                      value={vendorForm.socials.facebook || ''}
                      onChange={(event) => handleVendorFieldChange(vendorKey, 'facebook', event.target.value)}
                      placeholder="https://facebook.com/tienda"
                    />
                  </label>
                  <label>
                    WhatsApp
                    <input
                      type="text"
                      value={vendorForm.socials.whatsapp || ''}
                      onChange={(event) => handleVendorFieldChange(vendorKey, 'whatsapp', event.target.value)}
                      placeholder="+123456789"
                    />
                  </label>
                  {currentVendor?.verified ? (
                    <div className="vendor-publish">
                      <h3>Publicar producto</h3>
                      <label>
                        Nombre del producto
                        <input type="text" value={newProductName} onChange={(e) => setNewProductName(e.target.value)} placeholder="Nombre" />
                      </label>
                      <label>
                        Precio
                        <input type="number" value={newProductPrice} onChange={(e) => setNewProductPrice(e.target.value)} placeholder="0.00" />
                      </label>
                      <label>
                        Descripción
                        <input type="text" value={newProductDescription} onChange={(e) => setNewProductDescription(e.target.value)} placeholder="Breve descripción" />
                      </label>
                      <label>
                        Imagen (galería)
                        <input type="file" accept="image/*" onChange={handleFileSelect} />
                      </label>
                      {newProductImage && (
                        <div className="image-preview">

                          <img src={newProductImage} alt="preview" style={{ maxWidth: '200px', display: 'block' }} />
                        </div>
                      )}
                      <div style={{ marginTop: '8px' }}>
                        <button type="button" onClick={handlePublish} disabled={isPublishing}>
                          {isPublishing ? 'Publicando...' : 'Publicar'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p style={{ marginTop: '12px' }}>
                      {currentVendor
                        ? 'Para publicar productos debes verificar tus redes y obtener la insignia.'
                        : 'No existe perfil de vendedor. Completa tus redes y presiona Guardar para crear tu tienda.'}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'cuenta' && (
          <section className="auth-panel">
            {user ? (
              <div className="profile-card">
                <h2>Mi perfil</h2>
                <div className="profile-row">
                  <span>Nombre</span>
                  <strong>{user.name}</strong>
                </div>
                <div className="profile-row">
                  <span>Correo</span>
                  <strong>{user.email}</strong>
                </div>
                <div className="profile-row">
                  <span>Rol</span>
                  <strong>{user.role === 'vendor' ? 'Vendedor' : 'Comprador'}</strong>
                </div>
                {user.role === 'vendor' && (
                  <div className="profile-row">
                    <span>Tienda</span>
                    <strong>{currentVendor?.name || 'Sin tienda'}</strong>
                  </div>
                )}
                <button onClick={handleLogout}>Cerrar sesión</button>
              </div>
            ) : (
              <div className="auth-panel-inner">
                <div className="auth-tabs">
                  <button onClick={() => setAuthMode('login')} className={authMode === 'login' ? 'active' : ''}>
                    Iniciar sesión
                  </button>
                  <button onClick={() => setAuthMode('register')} className={authMode === 'register' ? 'active' : ''}>
                    Registrarse
                  </button>
                </div>

                {authMessage && <div className="alert">{authMessage}</div>}
                <div className="auth-card">
                  {authMode === 'login' ? (
                    <>
                      <label>
                        Correo
                        <input
                          type="email"
                          value={loginEmail}
                          onChange={(event) => setLoginEmail(event.target.value)}
                          placeholder="usuario@example.com"
                        />
                      </label>
                      <label>
                        Contraseña
                        <input
                          type="password"
                          value={loginPassword}
                          onChange={(event) => setLoginPassword(event.target.value)}
                          placeholder="●●●●●●●●"
                        />
                      </label>
                      <button onClick={handleLogin}>Iniciar sesión</button>
                    </>
                  ) : (
                    <>
                      <label>
                        Nombre
                        <input
                          type="text"
                          value={registerName}
                          onChange={(event) => setRegisterName(event.target.value)}
                          placeholder="Tu nombre"
                        />
                      </label>
                      <label>
                        Correo
                        <input
                          type="email"
                          value={registerEmail}
                          onChange={(event) => setRegisterEmail(event.target.value)}
                          placeholder="usuario@example.com"
                        />
                      </label>
                      <label>
                        Contraseña
                        <input
                          type="password"
                          value={registerPassword}
                          onChange={(event) => setRegisterPassword(event.target.value)}
                          placeholder="●●●●●●●●"
                        />
                      </label>
                      <label>
                        Rol
                        <select value={registerRole} onChange={(event) => setRegisterRole(event.target.value)}>
                          <option value="buyer">Comprador</option>
                          <option value="vendor">Vendedor</option>
                        </select>
                      </label>
                      {registerRole === 'vendor' && (
                        <label>
                          Nombre de la tienda
                          <input
                            type="text"
                            value={registerVendorName}
                            onChange={(event) => setRegisterVendorName(event.target.value)}
                            placeholder="Mi tienda online"
                          />
                        </label>
                      )}
                      <button onClick={handleRegister}>Registrarse</button>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {selectedProduct && (
        <aside className="story-preview">
          <div className="story-header">
            <h3>Vista previa de Historia</h3>
            <button onClick={() => setSelectedProduct(null)}>Cerrar</button>
          </div>
          <div className="story-card-preview">
            <img src={selectedProduct.image} alt={selectedProduct.name} />
            <div className="story-text">
              <span className="story-tag">Oferta exclusiva</span>
              <h4>{selectedProduct.name}</h4>
              <p>{formatPrice(selectedProduct.price, selectedCountry)}</p>
              <a href={selectedProduct.storeLink} target="_blank" rel="noreferrer">
                Visitar tienda
              </a>
            </div>
          </div>
        </aside>
      )}
    </div>
  )
}

export default App
