import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Calendar, BookOpen, LayoutTemplate, Dumbbell, LogOut, LineChart } from 'lucide-react';
import styles from './Layout.module.css';

import mascotImg from '../assets/dumbbell.svg';

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation(); 

  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    window.location.href = '/login'; 
  };


  const isActive = (path) => location.pathname.includes(path);

  return (
    <div className={styles.layoutWrapper}>
      
      <header className={styles.header}>
        
        
        <div className={styles.logoContainer}>
          
          <img src={mascotImg} alt="SportLog Mascot" className={styles.mascot}></img>
          
          
          <span className={styles.logoText}>SportLog</span>
        </div>
        
        <nav className={styles.nav}>
          
          
          <Link 
            to="/schedule" 
            className={`${styles.navLink} ${isActive('/schedule') ? styles.activeLink : ''}`}
          >
            <Calendar size={18} />
            <span>Календар</span>
          </Link>

          
          <div className={styles.navGroup}>
            <div className={styles.groupHeader}>
              <BookOpen size={14} />
              <span>Бібліотека</span>
            </div>
            <div className={styles.groupLinks}>
              <Link 
                to="/templates" 
                className={`${styles.subLink} ${isActive('/templates') ? styles.activeSubLink : ''}`}
              >
                <LayoutTemplate size={16} />
                <span>Шаблони</span>
              </Link>
              <Link 
                to="/exercises" 
                className={`${styles.subLink} ${isActive('/exercises') ? styles.activeSubLink : ''}`}
              >
                <Dumbbell size={16} />
                <span>Вправи</span>
              </Link>
              <Link
              to ="/stats"
              className= {`${styles.subLink} ${isActive('/stats') ? styles.activeSubLink : ''}`}>
                <LineChart size ={16}/>
                <span>Статистика</span>
              </Link>
            </div>
          </div>

          
          <button onClick={handleLogout} className={styles.logoutBtn} title="Вийти">
            <LogOut size={18} />
            <span className={styles.logoutText}>Вийти</span>
          </button>
        </nav>
      </header>

      
      <main className={styles.mainContent}>
        {children}
      </main>
    </div>
  );
}