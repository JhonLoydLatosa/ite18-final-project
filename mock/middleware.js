// Custom endpoints for the SAKAY mock API.
// JSON Server only gives plain CRUD, so login and register are handled here.
// Passwords are stored as plain text and the token is fake: mock use only.
const publicUser = ({ password, ...user }) => user

const fail = (res, statusCode, message) => res.status(statusCode).json({ statusCode, message })

module.exports = (req, res, next) => {
  // routes.json rewrites /api/* to /*, so accept both forms here.
  const route = req.path.replace(/^\/api/, '')

  if (req.method === 'POST' && route === '/auth/login') {
    const { identifier, password, role } = req.body || {}
    if (!identifier || !password || !['passenger', 'driver', 'admin'].includes(role)) {
      return fail(res, 400, 'Request validation failed')
    }

    const wanted = String(identifier).trim().toLowerCase()
    const user = req.app.db.get('users').value().find((item) =>
      item.role === role &&
      (item.email.toLowerCase() === wanted || item.phone === String(identifier).trim()) &&
      item.password === password
    )
    if (!user) return fail(res, 401, 'Incorrect email, phone number, password or role.')

    // Restricted users can still sign in and access permitted account pages.
    if (user.restrictionExpiresAt && Date.parse(user.restrictionExpiresAt) <= Date.now()) {
      req.app.db.get('users').find({ id: user.id }).assign({ isRestricted: false }).write()
      user.isRestricted = false
    }

    return res.status(201).json({ token: `mock-token-${user.id}`, user: publicUser(user) })
  }

  if (req.method === 'POST' && route === '/auth/register') {
    const { fullName, phone, email, password, role } = req.body || {}
    if (
      !fullName || !phone || !email || !password ||
      !['passenger', 'driver'].includes(role) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return fail(res, 400, 'Request validation failed')
    }
    if (password.length < 8 || password.length > 72) {
      return fail(res, 400, 'Password must be between 8 and 72 characters.')
    }

    const users = req.app.db.get('users')
    const taken = users.value().some((item) =>
      item.email.toLowerCase() === String(email).trim().toLowerCase() ||
      item.phone === String(phone).trim()
    )
    if (taken) return fail(res, 409, 'An account with this email or phone number already exists.')

    const user = {
      id: String(Date.now()),
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      email: String(email).trim(),
      password,
      role,
      verificationStatus: role === 'driver' ? 'pending' : undefined,
      createdAt: new Date().toISOString()
    }
    users.push(user).write()

    return res.status(201).json({ token: `mock-token-${user.id}`, user: publicUser(user) })
  }

  next()
}
