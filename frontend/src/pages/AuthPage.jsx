// src/pages/AuthPage.jsx
import { useState } from 'react';
import { authenticateUser } from '../api/auth'; 
import toast from 'react-hot-toast';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

 const handleSubmit = async (e) => {
    e.preventDefault();
    
    const cleanEmail = email.trim();

    setError(null);
    setIsLoading(true);

    try {
      const data = await authenticateUser(isLogin, cleanEmail, password, name);
      
      if (data.token) {
        localStorage.setItem('jwt_token', data.token);
        window.location.href = '/schedule'; 
      } else if (!isLogin) {
        setPassword(''); 
        setIsLogin(true); 
        toast.success('Реєстрація успішна! Тепер увійдіть у свій акаунт.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#0a0a0a',
      color: '#e0e0e0',
      fontFamily: 'sans-serif'
    }}>
      <div style={{ 
        width: '100%',
        maxWidth: '380px', 
        padding: '40px', 
        backgroundColor: '#1a1a1a', 
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(138, 43, 226, 0.15)',
        border: '1px solid #333'
      }}>
        
        <h2 style={{ textAlign: 'center', marginBottom: '24px', color: '#fff', letterSpacing: '1px' }}>
          {isLogin ? 'ВХІД' : 'Реєстрація'}
        </h2>

        {error && <div style={{ color: '#ff4d4d', paddingBottom: '15px', textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {!isLogin && (
            <input 
              type="text" 
              placeholder="Ім'я" 
              value={name}
              onChange={(e) => setName(e.target.value)} 
              required={!isLogin} 
              style={inputStyle}
            />
          )}

          <input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)} 
            required 
            style={inputStyle}
          />
          
          <input 
            type="password" 
            placeholder="Пароль" 
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
            required 
            style={inputStyle}
          />

          <button 
            type="submit" 
            disabled={isLoading}
            style={{ 
              marginTop: '10px',
              padding: '12px', 
              backgroundColor: '#8a2be2',
              color: '#fff', 
              border: 'none', 
              borderRadius: '6px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: isLoading ? 'wait' : 'pointer',
              transition: 'background 0.3s'
            }}
          >
            {isLoading ? 'Загрузка...' : (isLogin ? 'Увійти' : 'Створити аккаунт')}
          </button>
        </form>

        <button 
          onClick={() => {
            setIsLogin(!isLogin);
            setError(null);
          }} 
          style={{ 
            marginTop: '20px', 
            width: '100%',
            background: 'none', 
            border: 'none', 
            color: '#888', 
            cursor: 'pointer', 
            fontSize: '14px',
            transition: 'color 0.3s'
          }}
          onMouseOver={(e) => e.target.style.color = '#fff'}
          onMouseOut={(e) => e.target.style.color = '#888'}
        >
          {isLogin ? 'Немає аккаунта? Створити' : 'Вже є аккаунт? Вхід'}
        </button>
      </div>
    </div>
  );
}

const inputStyle = {
  padding: '12px 16px', 
  backgroundColor: '#242424', 
  color: '#fff',
  border: '1px solid #333',
  borderRadius: '6px',
  outline: 'none',
  fontSize: '15px'
};