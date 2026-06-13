// src/pages/StatsPage.jsx
import { useState, useEffect, useMemo } from 'react';
import { getStatistics } from '../api/stats';
import { getExercises } from '../api/exercises';
import { TrendingUp, TrendingDown, Minus, Activity, Trophy, History, Filter } from 'lucide-react';
import styles from './StatsPage.module.css';

const getStorageKey = () => {
  const token = localStorage.getItem('jwt_token');
  if (!token) return 'sportlog_tracked_guest';
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    
    const userId = payload.sub || payload.user_id || payload.id || 'unknown';
    return `sportlog_tracked_user_${userId}`;
  } catch (e) {
    return 'sportlog_tracked_default';
  }
};

const formatSetsData = (sets) => {
  if (!sets || sets.length === 0) return { result: '—', weight: '' };

  const repsList = sets.map(s => s.reps || 0).join('/');
  const actualResult = `${sets.length} × ${repsList}`;

  const weights = sets.map(s => parseFloat(s.weight || 0));
  const isAllZero = weights.every(w => w === 0);

  let weightDisplay = '';
  if (!isAllZero) {
    const isAllSame = weights.every(w => w === weights[0]);
    const weightStr = isAllSame ? weights[0] : weights.join('/');
    weightDisplay = `[${weightStr} кг]`;
  }

  return { result: actualResult, weight: weightDisplay };
};

export default function StatisticsPage() {
  const [stats, setStats] = useState(null);
  const [exercisesList, setExercisesList] = useState([]);
  
  const storageKey = getStorageKey();

  const [trackedIds, setTrackedIds] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : [];
  });
  
  // --- СТЕЙТИ ФІЛЬТРІВ ІСТОРІЇ ---
  const [historyFilterEx, setHistoryFilterEx] = useState('all');
  const [historyFilterPeriod, setHistoryFilterPeriod] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    setTrackedIds(saved ? JSON.parse(saved) : []);
  }, [storageKey]);

  useEffect(() => {
    getExercises()
      .then(data => setExercisesList(data))
      .catch(err => console.error("Помилка завантаження списку вправ", err));
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const data = await getStatistics(trackedIds);
        setStats(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [trackedIds]); 

  const toggleTracked = (id) => {
    let newTracked;
    if (trackedIds.includes(id)) {
      newTracked = trackedIds.filter(item => item !== id); 
    } else {
      newTracked = [...trackedIds, id]; 
    }
    
    setTrackedIds(newTracked); 
    localStorage.setItem(storageKey, JSON.stringify(newTracked)); 
  };

  // --- ЛОГІКА ФІЛЬТРАЦІЇ ТАБЛИЦІ ---
  
  // 1. Отримуємо унікальні назви вправ для селектора
  const uniqueHistoryExercises = useMemo(() => {
    if (!stats || !stats.history) return [];
    const names = stats.history.map(record => record.exercise_name);
    return [...new Set(names)]; // Залишаємо тільки унікальні
  }, [stats]);

  // 2. Фільтруємо історію "на льоту"
  const filteredHistory = useMemo(() => {
    if (!stats || !stats.history) return [];
    
    const now = new Date();
    
    return stats.history.filter(record => {
      // Перевірка вправи
      if (historyFilterEx !== 'all' && record.exercise_name !== historyFilterEx) {
        return false;
      }
      
      // Перевірка дати
      if (historyFilterPeriod !== 'all') {
        const recordDate = new Date(record.date);
        const diffMs = now - recordDate;
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (historyFilterPeriod === '7days' && diffDays > 7) return false;
        if (historyFilterPeriod === '30days' && diffDays > 30) return false;
      }
      
      return true;
    });
  }, [stats, historyFilterEx, historyFilterPeriod]);

  if (error) {
    return <div className={styles.container}><p className={styles.errorText}>Помилка: {error}</p></div>;
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Статистика</h1>

      {/* --- ЗАГАЛЬНЕ ЗВЕДЕННЯ --- */}
      {stats && stats.general && (
        <div className={styles.grid}>
          <div className={styles.card}>
            <span className={styles.cardLabel}>Тренувань цього тижня</span>
            <span className={styles.cardValue}>{stats.general.workouts_this_week}</span>
            <span className={styles.cardSub}>
              Минулого тижня: {stats.general.workouts_last_week}
            </span>
          </div>

          <div className={styles.card}>
            <span className={styles.cardLabel}>Динаміка</span>
            <span className={styles.cardValue} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {(stats.general.workouts_this_week - stats.general.workouts_last_week) > 0 && (
                <><TrendingUp color="#10b981" size={28} /><span style={{ color: '#10b981' }}>+{stats.general.workouts_this_week - stats.general.workouts_last_week}</span></>
              )}
              {(stats.general.workouts_this_week - stats.general.workouts_last_week) < 0 && (
                <><TrendingDown color="#ef4444" size={28} /><span style={{ color: '#ef4444' }}>{stats.general.workouts_this_week - stats.general.workouts_last_week}</span></>
              )}
              {(stats.general.workouts_this_week - stats.general.workouts_last_week) === 0 && (
                <><Minus color="#64748b" size={28} /><span style={{ color: '#64748b' }}>0</span></>
              )}
            </span>
            <span className={styles.cardSub}>
              {(stats.general.workouts_this_week - stats.general.workouts_last_week) > 0 ? 'Більше, ніж минулого тижня' :
               (stats.general.workouts_this_week - stats.general.workouts_last_week) < 0 ? 'Менше, ніж минулого тижня' : 
               'Темп стабільний'}
            </span>
          </div>
        </div>
      )}

      {/* --- ВИБІР ВПРАВ --- */}
      <h2 className={styles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Activity size={20} color="#a855f7" /> Відстежувати вправи
      </h2>
      <div className={styles.exercisesContainer}>
        {exercisesList.length === 0 ? (
          <span style={{ color: '#64748b', fontSize: '13px' }}>Завантаження вправ...</span>
        ) : (
          exercisesList.map(ex => (
            <span 
              key={ex.id}
              onClick={() => toggleTracked(ex.id)}
              className={`${styles.exPill} ${trackedIds.includes(ex.id) ? styles.exPillSelected : ''}`}
            >
              {ex.name}
            </span>
          ))
        )}
      </div>

      {/* --- КАРТКИ ВІДСТЕЖУВАНИХ ВПРАВ --- */}
      {isLoading ? (
        <p style={{ color: '#94a3b8' }}>Завантаження даних...</p>
      ) : stats && stats.tracked_exercises && stats.tracked_exercises.length > 0 ? (
        <div className={styles.list}>
          {stats.tracked_exercises.map((ex) => {
            const unit = ex.metric === 'kg' ? 'кг' : 'повт.';

            return (
              <div key={ex.id} className={styles.listItem}>
                <div className={styles.itemMain}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span className={styles.itemName}>{ex.name}</span>
                    {ex.is_new_record && (
                      <span className={styles.recordBadge}>
                        <Trophy size={12} /> Рекорд
                      </span>
                    )}
                  </div>
                  <span className={styles.statsText}>
                    Максимум: <span style={{ color: '#f8fafc', fontWeight: '500' }}>{ex.recent_max} {unit}</span>
                  </span>
                </div>

                <div className={styles.itemStats}>
                  <span className={styles.itemWeight}>
                    {ex.recent_max} {unit}
                  </span>
                  
                  {ex.trend > 0 && (
                    <span className={styles.trendUp}>
                      <TrendingUp size={14} /> +{ex.trend} {unit}
                    </span>
                  )}
                  {ex.trend < 0 && (
                    <span className={styles.trendDown}>
                      <TrendingDown size={14} /> {ex.trend} {unit}
                    </span>
                  )}
                  {ex.trend === 0 && (
                    <span className={styles.trendNeutral}>
                      <Minus size={14} /> Без змін
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : trackedIds.length > 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
          <p>Поки немає даних для вибраних вправ.</p>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
          <p>Виберіть вправи вище, щоб побачити їхню статистику.</p>
        </div>
      )}

      {/* --- ІСТОРІЯ ТРЕНУВАНЬ (ТАБЛИЦЯ + ФІЛЬТРИ) --- */}
      {stats && stats.history && stats.history.length > 0 && (
        <div className={styles.historySection}>
          <h2 className={styles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={20} color="#a855f7" /> Детальна історія
          </h2>
          
          {/* Панель фільтрів */}
          <div className={styles.historyFilters}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8' }}>
              <Filter size={16} />
              <select 
                value={historyFilterEx} 
                onChange={(e) => setHistoryFilterEx(e.target.value)}
                className={styles.historySelect}
              >
                <option value="all">Всі вправи</option>
                {uniqueHistoryExercises.map((name, idx) => (
                  <option key={idx} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <select 
              value={historyFilterPeriod} 
              onChange={(e) => setHistoryFilterPeriod(e.target.value)}
              className={styles.historySelect}
            >
              <option value="all">Увесь час</option>
              <option value="7days">Останні 7 днів</option>
              <option value="30days">Останні 30 днів</option>
            </select>
          </div>

          <div className={styles.tableContainer}>
            <table className={styles.historyTable}>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Вправа</th>
                  <th>Результат</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.length > 0 ? (
                  filteredHistory.map((record, idx) => {
                    const formatted = formatSetsData(record.sets);
                    return (
                      <tr key={idx}>
                        <td>{new Date(record.date).toLocaleDateString('uk-UA')}</td>
                        <td>{record.exercise_name}</td>
                        <td className={styles.historyData}>
                          {formatted.result}
                          {formatted.weight && (
                            <span className={styles.weightHint}>{formatted.weight}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="3" className={styles.emptyTable}>
                      За обраними фільтрами записів не знайдено.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}