const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || 'Error inesperado');
  return data;
}

export const notificationsService = {
  async list() {
    const res = await fetch(`${API_URL}/notifications`, { headers: getAuthHeaders() });
    return handleResponse(res);
  },

  async markRead() {
    const res = await fetch(`${API_URL}/notifications/read`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    return handleResponse(res);
  },
};
