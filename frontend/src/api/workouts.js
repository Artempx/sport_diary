// src/api/workouts.js
const API_URL = 'https://sportlog.alwaysdata.net/index.php';

export const getWorkoutById = async (id) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/workouts/${id}`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Ошибка загрузки результатов тренировки');
  }
  return response.json();
};