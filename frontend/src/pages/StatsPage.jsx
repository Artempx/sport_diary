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
    return `sportlog_tracked_user_${payload.sub || payload.user_id || payload.id || 'unknown'}`;
  } catch (e) {
    return 'sportlog_tracked_default';
  }
};

const formatSetsData = (sets, type) => {
  if (!sets || sets.length === 0) return { result: '—', weight: '' };

  if (type === 'cardio') {
    const times = sets.map(s => {
      if (s.duration_seconds) return Math.round(s.duration_seconds / 60);
      return s.time || 0;
    }).join('/');
    const dists = sets.map(s => s.distance || 0).join('/');
    return { result: `${times} хв / ${dists} км`, weight: '' };
  }

  if (type === 'time') {
    const times = sets.map(s => {
      if (s.duration_seconds) return Math.round(s.duration_seconds / 60);
      return s.time || 0;
    }).join('/');
    return { result: `${times} хв`, weight: '' };
  }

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

  const uniqueHistoryExercises = useMemo(() => {
    if (!stats || !stats.history) return [];
    const names = stats.history.map(record => record.exercise_name);
    return [...new Set(names)];
  }, [stats]);

  const filteredHistory = useMemo(() => {
    if (!stats || !stats.history) return [];
    
    const now = new Date();
    
    return stats.history.filter(record => {
      if (historyFilterEx !== 'all' && record.exercise_name !== historyFilterEx) {
        return false;
      }
      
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

      {stats && stats.general && (
        <div className={styles.grid}>
          <div className={styles.card}>
            <span className={styles.cardLabel}>Тренувань цього тижня</span>
            <span className={styles.cardValue}>{stats.general.workouts_this_week}</span>
            <span className={styles.cardSub}>
              Минулого тижня: {stats.general.workouts_last_week}
            </span>
          </div>
        </div>
      )}

      <h2 className={styles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '20px' }}>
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

      {isLoading ? (
        <p style={{ color: '#94a3b8' }}>Завантаження даних...</p>
      ) : stats && stats.tracked_exercises && stats.tracked_exercises.length > 0 ? (
        <div className={styles.list}>
          {stats.tracked_exercises.map((ex) => {
            
            // --- РЕНДЕР ДЛЯ КАРДІО (2 МЕТРИКИ ОДНОЧАСНО) ---
            if (ex.metric === 'cardio' || ex.type === 'cardio') {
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
                      Максимум: <span style={{ color: '#f8fafc', fontWeight: '500' }}>{ex.recent_max_time} хв / {ex.recent_max_dist} км</span>
                    </span>
                  </div>

                  <div className={styles.itemStats} style={{ alignItems: 'flex-end' }}>
                    <span className={styles.itemWeight}>
                      {ex.recent_max_time} хв / {ex.recent_max_dist} км
                    </span>
                    
                    <div style={{ display: 'flex', gap: '8px', fontSize: '13px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {ex.trend_time > 0 && <span className={styles.trendUp}><TrendingUp size={14} /> +{ex.trend_time} хв</span>}
                      {ex.trend_time < 0 && <span className={styles.trendDown}><TrendingDown size={14} /> {ex.trend_time} хв</span>}
                      
                      {ex.trend_dist > 0 && <span className={styles.trendUp}><TrendingUp size={14} /> +{ex.trend_dist} км</span>}
                      {ex.trend_dist < 0 && <span className={styles.trendDown}><TrendingDown size={14} /> {ex.trend_dist} км</span>}
                      
                      {ex.trend_time === 0 && ex.trend_dist === 0 && (
                        <span className={styles.trendNeutral}><Minus size={14} /> Без змін</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            // --- СТАНДАРТНИЙ РЕНДЕР ДЛЯ ІНШИХ ВПРАВ ---
            let unit = '';
            if (ex.metric === 'kg') unit = 'кг';
            else if (ex.metric === 'distance') unit = 'км';
            else if (ex.metric === 'time') unit = 'хв';
            else unit = 'повт.';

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

      {stats && stats.history && stats.history.length > 0 && (
        <div className={styles.historySection}>
          <h2 className={styles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={20} color="#a855f7" /> Детальна історія
          </h2>
          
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
                    const formatted = formatSetsData(record.sets, record.exercise_type);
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