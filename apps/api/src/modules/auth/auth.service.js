const jwt = require('jsonwebtoken');
const { findUserByCredentials, findUserById, listUsers } = require('../../data/store');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

async function loginUser(email, password) {
  const user = await findUserByCredentials({ email: email.toLowerCase(), password });
  if (!user) throw new Error('Credenciales inválidas');

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    token,
    user: { id: user.id, email: user.email, role: user.role },
  };
}

async function getUserById(id) {
  const user = await findUserById(id);
  if (!user) throw new Error('Usuario no encontrado');
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    created_at: user.created_at || null,
  };
}

async function listAllUsers() {
  return listUsers();
}

module.exports = { loginUser, getUserById, listAllUsers };
