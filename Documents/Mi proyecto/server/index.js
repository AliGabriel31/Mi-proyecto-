import express from 'express'
import cors from 'cors'

const app = express()
app.use(cors())
app.use(express.json())
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Apunta correctamente a la carpeta src desde server
app.use(express.static(path.join(__dirname, '../src')));


const products = [
  {
    id: 'p1',
    name: 'Camiseta Urbana',
    price: 29,
    image: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80',
    vendor: 'Tienda Urbana',
    vendorVerified: true,
    storeLink: 'https://tiendaurbana.example.com',
    favorites: 40,
    contacts: 2,
    savedStories: 0,
    description: 'Producto ideal para looks callejeros con estilo.'
  },
  {
    id: 'p2',
    name: 'Bolso de Cuero',
    price: 62,
    image: 'https://images.unsplash.com/photo-1521334884684-d80222895322?auto=format&fit=crop&w=800&q=80',
    vendor: 'Moda Selecta',
    vendorVerified: false,
    storeLink: 'https://modaselecta.example.com',
    favorites: 74,
    contacts: 20,
    savedStories: 0,
    description: 'Acabado premium y diseño funcional para cada día.'
  }
]

const vendors = [
  {
    id: 'v1',
    name: 'Tienda Urbana',
    socials: {
      instagram: 'https://instagram.com/tiendaurbana',
      facebook: 'https://facebook.com/tiendaurbana',
      whatsapp: '+123456789'
    },
    verified: true,
    country: 'US'
  },
  {
    id: 'v2',
    name: 'Moda Selecta',
    socials: {
      instagram: '',
      facebook: '',
      whatsapp: ''
    },
    verified: false,
    country: 'ES'
  }
]

const users = [
  {
    id: 'u1',
    name: 'Carlos',
    email: 'carlos@marketbridge.com',
    password: 'buyer123',
    role: 'buyer',
    vendorId: null
  },
  {
    id: 'u2',
    name: 'Julia',
    email: 'julia@tiendaurbana.com',
    password: 'vendor123',
    role: 'vendor',
    vendorId: 'v1'
  }
]

const notifications = [
  {
    id: 'n1',
    productId: 'p1',
    buyer: 'Carlos',
    message: '¿Se concretó tu compra con la Tienda Urbana? Califica tu experiencia',
    date: '2026-07-28',
    read: false
  }
]

const sessions = {}

const generateToken = () => `${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`

const getSessionUser = (token) => {
  if (!token) return null
  const cleanToken = token.replace('Bearer ', '')
  const userId = sessions[cleanToken]
  return users.find((user) => user.id === userId) || null
}

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || ''
  const user = getSessionUser(authHeader)
  if (!user) return res.status(401).json({ error: 'Acceso no autorizado' })
  req.user = user
  next()
}

app.get('/api/products', (req, res) => res.json(products))
app.get('/api/notifications', (req, res) => res.json(notifications))
app.get('/api/vendors', (req, res) => res.json(vendors))
// Trending products by country (simple heuristic: vendors matching country, otherwise top favorites)
app.get('/api/trending/:country', (req, res) => {
  const country = req.params.country?.toUpperCase()
  if (!country) return res.json(products.slice(0, 6))

  const vendorNames = vendors.filter((v) => v.country === country).map((v) => v.name)
  let regionProducts = products.filter((p) => vendorNames.includes(p.vendor))
  if (regionProducts.length === 0) {
    // fallback: most favorited products
    regionProducts = [...products].sort((a, b) => b.favorites - a.favorites).slice(0, 6)
  }
  res.json(regionProducts)
})

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body
  const user = users.find((item) => item.email === email && item.password === password)
  if (!user) return res.status(401).json({ error: 'Usuario o contraseña incorrecta' })
  const token = generateToken()
  sessions[token] = user.id
  res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, vendorId: user.vendorId }, token })
})

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role, vendorName } = req.body
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' })
  }

  if (users.some((item) => item.email === email)) {
    return res.status(400).json({ error: 'El correo ya está registrado' })
  }

  const id = `u${users.length + 1}`
  const newUser = {
    id,
    name,
    email,
    password,
    role,
    vendorId: null
  }

  if (role === 'vendor') {
    if (!vendorName) {
      return res.status(400).json({ error: 'El nombre de la tienda es obligatorio para vendedores' })
    }
    const vendorId = `v${vendors.length + 1}`
    const newVendor = {
      id: vendorId,
      name: vendorName,
      socials: {
        instagram: '',
        facebook: '',
        whatsapp: ''
      },
      verified: false
    }
    vendors.push(newVendor)
    newUser.vendorId = vendorId
  }

  users.push(newUser)
  res.json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, vendorId: newUser.vendorId } })
})

app.post('/api/contact', authenticate, (req, res) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ error: 'Solo compradores pueden contactar' })
  }
  const { productId } = req.body
  const product = products.find((item) => item.id === productId)
  if (!product) return res.status(404).json({ error: 'Producto no encontrado' })
  product.contacts += 1
  const notification = {
    id: `n${notifications.length + 1}`,
    productId,
    buyer: req.user.name,
    message: `¿Se concretó tu compra con ${product.vendor}? Califica tu experiencia`,
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    read: false
  }
  notifications.push(notification)
  res.json({ success: true, notification })
})

app.post('/api/vendor/socials', authenticate, (req, res) => {
  if (req.user.role !== 'vendor') {
    return res.status(403).json({ error: 'Solo vendedores pueden actualizar sus redes' })
  }

  let vendor = vendors.find((item) => item.id === req.user.vendorId)
  const isNewVendor = !vendor
  let createdUser = null

  if (!vendor) {
    const vendorId = req.user.vendorId || `v${vendors.length + 1}`
    const vendorName = req.user.name ? `${req.user.name} Shop` : `Tienda ${vendorId}`
    vendor = {
      id: vendorId,
      name: vendorName,
      socials: {
        instagram: '',
        facebook: '',
        whatsapp: ''
      },
      verified: false,
      country: 'US'
    }
    vendors.push(vendor)

    if (!req.user.vendorId) {
      const userIndex = users.findIndex((user) => user.id === req.user.id)
      if (userIndex !== -1) {
        users[userIndex].vendorId = vendorId
        createdUser = { ...users[userIndex], password: undefined }
      }
    }
  }

  console.log(`/api/vendor/socials called by user ${req.user.id} vendorId=${req.user.vendorId}`)
  console.log('body:', req.body)

  const { socials } = req.body
  vendor.socials = {
    instagram: socials.instagram || '',
    facebook: socials.facebook || '',
    whatsapp: socials.whatsapp || ''
  }
  vendor.verified = Boolean(vendor.socials.instagram || vendor.socials.facebook || vendor.socials.whatsapp)

  products.forEach((product) => {
    if (product.vendor === vendor.name) {
      product.vendorVerified = vendor.verified
    }
  })

  const responsePayload = { success: true, vendor }
  if (createdUser) {
    responsePayload.user = createdUser
  }
  res.json(responsePayload)
})

// Allow verified vendors to publish a product (image can be a data URL)
app.post('/api/vendor/products', authenticate, (req, res) => {
  if (req.user.role !== 'vendor') {
    return res.status(403).json({ error: 'Solo vendedores pueden publicar productos' })
  }

  const vendor = vendors.find((v) => v.id === req.user.vendorId)
  if (!vendor) return res.status(404).json({ error: 'Vendedor no encontrado' })
  if (!vendor.verified) return res.status(403).json({ error: 'El vendedor debe estar verificado para publicar' })

  console.log(`/api/vendor/products called by user ${req.user.id} vendorId=${req.user.vendorId}`)
  console.log('body:', req.body)

  const { name, price, image, description } = req.body
  if (!name || !price || !image) {
    return res.status(400).json({ error: 'Faltan campos obligatorios: name, price, image' })
  }

  const newProduct = {
    id: `p${products.length + 1}`,
    name,
    price: Number(price),
    image,
    vendor: vendor.name,
    vendorVerified: vendor.verified,
    storeLink: '#',
    favorites: 0,
    contacts: 0,
    savedStories: 0,
    description: description || ''
  }

  products.unshift(newProduct)

  res.json({ success: true, product: newProduct })
})

const PORT = process.env.PORT || 4001
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
