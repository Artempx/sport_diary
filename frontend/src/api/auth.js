// src/api/auth.js
const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 


export const authenticateUser = async (isLogin, email, password, name = '') => {
  const endpoint = isLogin ? '/login' : '/register';
  

  const payload = isLogin 
    ? { email, password } 
    : { name, email, password };

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Что-то пошло не так при авторизации');
  }

  return data; 
};