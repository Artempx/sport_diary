// src/api/exercises.js
const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 

export const getExercises = async () => {
  const token = localStorage.getItem('jwt_token');

  const response = await fetch(`${API_URL}/exercises`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Ошибка при загрузке упражнений');
  }

  return data;
};

export const createExercise = async (exerciseData) => {

  const token =localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/exercises`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`

    },
    body : JSON.stringify(exerciseData)
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Не вдалося створити вправу');
  }
  return response.json();
};

export const deleteExercise = async (id) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/exercises/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Не вдалося видалити вправу');
  }
  return true;
};

export const updateExercise = async (id,exerciseData) => {
const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/exercises/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(exerciseData) 
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Помилка при оновленні вправи');
  }
  return response.json();
};