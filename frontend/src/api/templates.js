// src/api/templates.js
const API_URL = 'https://sportlog.alwaysdata.net/index.php';


export const getTemplates = async () => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/templates`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Не удалось загрузить шаблоны');
  return data;
};


export const createTemplate = async (templateData) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/templates`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(templateData) 
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Не удалось сохранить шаблон');
  return data;
};


export const getTemplateById = async (id) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/templates/${id}`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Не удалось загрузить детали шаблона');
  return data;
};


export const updateTemplate = async (id, templateData) => { 
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/templates/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(templateData) 
  });
  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Ошибка при обновлении шаблона');
  }
  return response.json();
};

export const deleteTemplate = async (id) => {
  const token = localStorage.getItem('jwt_token');
  const response = await fetch(`${API_URL}/templates/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Не удалось удалить шаблон');
  }
  
  return true;
};