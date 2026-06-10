// src/api/tags.js
const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 

export const getTags = async () => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/tags`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!response.ok) throw new Error('Ошибка загрузки тэгов');
  return response.json();
};

export const createTag = async (name) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/tags`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ name })
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Не удалось создать тэг');
  }
  return response.json();
};

export const deleteTag = async (tagId) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/tags/${tagId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Не вдалося видалити тег');
  }
  return true;
};