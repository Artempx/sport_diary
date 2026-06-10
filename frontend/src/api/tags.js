// src/api/tags.js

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