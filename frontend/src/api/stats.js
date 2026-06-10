// src/api/stats.js 
const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 

export const getStatistics = async (trackedIds = []) => {
  const token = localStorage.getItem('jwt_token');
  
  let url = `${API_URL}/stats`; 
  

  if (trackedIds && trackedIds.length > 0) {
    url += `?tracked=${trackedIds.join(',')}`;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Не удалось загрузить статистику');
  return data;
};