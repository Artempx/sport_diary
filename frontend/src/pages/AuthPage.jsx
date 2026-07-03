// src/pages/AuthPage.jsx
import { useState } from 'react';
import { authenticateUser } from '../api/auth'; 
import toast from 'react-hot-toast';
import styles from './AuthPage.module.css'; 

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
        toast.success('Реєстрація успішна');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        
        <h2 className={styles.title}>
          {isLogin ? 'ВХІД' : 'РЕЄСТРАЦІЯ'}
        </h2>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          
          {!isLogin && (
            <input 
              type="text" 
              placeholder="Ім'я" 
              value={name}
              onChange={(e) => setName(e.target.value)} 
              required={!isLogin} 
              className={styles.input}
            />
          )}

          <input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)} 
            required 
            className={styles.input}
          />
          
          <input 
            type="password" 
            placeholder="Пароль" 
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
            required 
            className={styles.input}
          />

          <button 
            type="submit" 
            disabled={isLoading}
            className={styles.submitBtn}
          >
            {isLoading ? 'Завантаження...' : (isLogin ? 'Увійти' : 'Створити акаунт')}
          </button>
        </form>

        <button 
          onClick={() => {
            setIsLogin(!isLogin);
            setError(null);
          }} 
          className={styles.toggleBtn}
        >
          {isLogin ? 'Немає акаунта? Створити' : 'Вже є акаунт? Вхід'}
        </button>
      </div>
    </div>
  );
}