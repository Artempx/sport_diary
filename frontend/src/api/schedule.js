// src/api/schedule.js
const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 

export const getSchedule = async (startDate, endDate) => {
  const token = localStorage.getItem('jwt_token');
  
  let url = `${API_URL}/schedule`;
  if (startDate && endDate) {
    url += `?start=${startDate}&end=${endDate}`;
  }

  
  console.log(" Отправляем запрос на:", url); 

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Не удалось загрузить расписание');
  return data;
};

export const assignTemplateToDate = async (date, templateId) => {
  const token = localStorage.getItem('jwt_token');
  
  const response = await fetch(`${API_URL}/schedule`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      planned_date: date,
      template_id: parseInt(templateId, 10)
    })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Не удалось назначить тренировку');
  return data;
};
export const removeSchedule = async (scheduleId) => {
  const token = localStorage.getItem('jwt_token');
  
  const response = await fetch(`${API_URL}/schedule/${scheduleId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Не удалось удалить тренировку');
  }
  return true;
};


export const updateSchedule = async (scheduleId, templateId) => {
  const token = localStorage.getItem('jwt_token');
  
  const response = await fetch(`${API_URL}/schedule/${scheduleId}`, {
    method: 'PUT', 
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      template_id: parseInt(templateId, 10)
    })
  });

  if (!response.ok) {
    
     const errorData = await response.json().catch(() => ({})); 
     throw new Error(errorData.error || `Ошибка сервера: ${response.status}`);
  }

  
  try {
     const data = await response.json();
     return data;
  } catch (e) {
     
     return true; 
  }
};

export const getScheduleDetails = async (scheduleId) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/schedule/${scheduleId}/exercises`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Не удалось загрузить детали тренировки');
  }
  return data;
};
