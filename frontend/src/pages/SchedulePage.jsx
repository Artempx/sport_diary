// src/pages/SchedulePage.jsx
import { useState, useEffect } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { getTemplates, getTemplateById } from '../api/templates'; 
import { getSchedule, assignTemplateToDate, removeSchedule, updateSchedule } from '../api/schedule';
import styles from './SchedulePage.module.css';
import { getWorkoutById } from '../api/workouts';

const getLocalTime = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Підрахунок загальної тривалості тренування
const formatDuration = (startedAt, endedAt) => {
  if (!startedAt) return null;
  if (!endedAt) return 'У процесі...';

  const start = new Date(startedAt.replace(' ', 'T'));
  const end = new Date(endedAt.replace(' ', 'T'));

  const diffMs = end - start;
  if (diffMs <= 0) return '< 1 хв';

  const diffMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;

  if (hours > 0) return `${hours} год ${mins} хв`;
  return `${mins} хв`;
};

const formatExerciseDuration = (sets) => {
  if (!sets || sets.length < 2) return null; 

  const validSets = sets.filter(s => s.completed_at);
  if (validSets.length < 2) return null;

  const times = validSets.map(s => new Date(s.completed_at.replace(' ', 'T')).getTime());
  
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);

  const diffMs = maxTime - minTime;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins <= 0) return '< 1 хв';
  if (diffMins >= 60) {
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    return `${h} год ${m} хв`;
  }
  return `${diffMins} хв`;
};

const getRealStatus = (workoutDateStr, dbStatus) => {
  if (dbStatus === 'completed') return 'completed';
  
  const today = new Date();
  today.setHours(0, 0, 0, 0); 
  
  const workoutDate = new Date(workoutDateStr);
  workoutDate.setHours(0, 0, 0, 0);

  if (dbStatus === 'planned' && workoutDate < today) {
    return 'missed';
  }
  return dbStatus; 
};

export default function SchedulePage() {
  const [date, setDate] = useState(new Date());
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);
  
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
  const [schedule, setSchedule] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [templatesList, setTemplatesList] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [modalMode, setModalMode] = useState('create');

  const loadDayDetails = async (workoutBaseInfo) => {
    if (!workoutBaseInfo) {
      setSelectedDayInfo(null);
      return;
    }

    const realStatus = getRealStatus(workoutBaseInfo.date, workoutBaseInfo.status);
    const dayInfoWithStatus = { ...workoutBaseInfo, status: realStatus };

    try {
      if (realStatus === 'completed' && workoutBaseInfo.workout_id) {
        const actualWorkoutData = await getWorkoutById(workoutBaseInfo.workout_id);
        
        const exercises = Array.isArray(actualWorkoutData.exercises) 
          ? actualWorkoutData.exercises 
          : (Array.isArray(actualWorkoutData) ? actualWorkoutData : []);

        setSelectedDayInfo({ 
          ...dayInfoWithStatus, 
          exercises: exercises,
          started_at: actualWorkoutData.started_at,
          ended_at: actualWorkoutData.ended_at
        });
      } 
      else if (workoutBaseInfo.template_id) {
        const templateExercises = await getTemplateById(workoutBaseInfo.template_id);
        setSelectedDayInfo({ ...dayInfoWithStatus, exercises: templateExercises });
      } 
      else {
        setSelectedDayInfo(dayInfoWithStatus);
      }
    } catch (err) {
      console.error("Помилка завантаження деталей дня:", err);
      setSelectedDayInfo(dayInfoWithStatus); 
    }
  };

  const fetchSchedule = async (targetDate) => {
    setIsLoading(true);
    try {
      const dateToFetch = targetDate || currentMonthDate;
      const year = dateToFetch.getFullYear();
      const month = dateToFetch.getMonth();

      const startStr = `${year}-${String(month + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(year, month + 1, 0).getDate();
      const endStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      const data = await getSchedule(startStr, endStr);
      
      const safeData = Array.isArray(data) ? data : [];

      setSchedule(safeData);
      
      const currentFormattedDate = getLocalTime(date);
      const workoutToday = safeData.find(day => day.date === currentFormattedDate);
      await loadDayDetails(workoutToday);
      
    } catch (err) {
      console.error("Помилка API розкладу:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule(currentMonthDate);
  }, [currentMonthDate]);

  const handleOpenModal = async (mode = 'create') => {
    setModalMode(mode);
    setIsModalOpen(true);
    try {
      const templates = await getTemplates();
      setTemplatesList(templates);
      if (templates.length > 0) {
        setSelectedTemplateId(templates[0].id);
      }
    } catch (err) {
      console.error("Помилка під час завантаження шаблонів:", err);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTemplateId) return;

    const formattedDate = getLocalTime(date);

    try {
      if (modalMode === 'create') {
        await assignTemplateToDate(formattedDate, selectedTemplateId);
        toast.success('Шаблон призначено!');
      } else {
        if (!selectedDayInfo || !selectedDayInfo.id) {
          throw new Error("Не вдалося знайти ID запису для редагування");
        }
        await updateSchedule(selectedDayInfo.id, selectedTemplateId);
        toast.success('Тренування оновлено!');
      }
      
      setIsModalOpen(false);
      fetchSchedule(); 
    } catch (err) {
      toast.error('Помилка: ' + err.message);
    }
  };

  const handleDeleteSchedule = async () => {
    if (!window.confirm('Точно зняти це тренування з розкладу?')) return;
    try {
      await removeSchedule(selectedDayInfo.id);
      setSelectedDayInfo(null);
      await fetchSchedule();
      toast.success('Тренування скасовано');
    } catch (err) {
      toast.error('Помилка: ' + err.message);
    }
  };

  const tileContent = ({ date, view }) => {
    if (view !== 'month') return null;
    const formattedDate = getLocalTime(date);
    const workout = schedule.find(day => day.date === formattedDate);

    if (workout) {
      const realStatus = getRealStatus(workout.date, workout.status);
      const dotClass = styles[`dot_${realStatus}`] || styles.dot_default;

      return (
        <div className={styles.calendarDotWrapper}>
          <div className={`${styles.calendarDot} ${dotClass}`}></div>
        </div>
      );
    }
    return null;
  };

  const handleDateClick = async (selectedDate) => {
    setDate(selectedDate);
    const formatted = getLocalTime(selectedDate);
    const workout = schedule.find(day => day.date === formatted);
    
    await loadDayDetails(workout);
  };

  const displayDate = date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  const panelStatus = selectedDayInfo ? getRealStatus(selectedDayInfo.date, selectedDayInfo.status) : null;

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Планувальник розкладу</h1>

      {error && <p className={styles.errorText}>Помилка: {error}</p>}

      <div className={styles.layout}>
      
        <div className={styles.calendarCol}>
          <Calendar 
            onChange={setDate} 
            value={date}
            tileContent={tileContent}
            onClickDay={handleDateClick}
            locale="uk-UA"
            className={styles.customCalendar} 
            onActiveStartDateChange={({ activeStartDate }) => {
              setCurrentMonthDate(activeStartDate);
            }}
          />
          <div className={styles.legend}>
            <div className={styles.legendItem}>
              <div className={`${styles.calendarDot} ${styles.dot_completed}`}></div> Виконано
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.calendarDot} ${styles.dot_planned}`}></div> План
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.calendarDot} ${styles.dot_missed}`}></div> Пропущено
            </div>
          </div>
        </div>

        <div className={styles.infoCol}>
          <div className={styles.infoCard}>
            <h2 className={styles.cardDateTitle}>{displayDate}</h2>

            {isLoading ? (
              <p className={styles.mutedText}>Завантаження...</p>
            ) : selectedDayInfo ? (
              <div className={styles.workoutDetails}>
                <div className={styles.statusLabel}>
                  Статус: <span className={styles[`text_${panelStatus}`]}>
                    {panelStatus === 'completed' ? 'Виконано' :
                     panelStatus === 'missed' ? 'Пропущено' : 'Заплановано'}
                  </span>
                </div>

                {panelStatus === 'completed' && selectedDayInfo.started_at && (
                  <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '4px' }}>
                    Загальна тривалість: <span style={{ color: '#e2e8f0', fontWeight: '500' }}>
                      {formatDuration(selectedDayInfo.started_at, selectedDayInfo.ended_at)}
                    </span>
                  </div>
                )}
                
                <h3 className={styles.workoutName}>
                  {selectedDayInfo.name || 'Тренування'} 
                </h3>

                {selectedDayInfo.exercises && selectedDayInfo.exercises.length > 0 && (
                  <div className={styles.previewSection}>
                    <hr className={styles.divider} />
                    <h4 className={styles.previewTitle}>
                      {panelStatus === 'completed' ? 'Результат:' : 'План на тренування:'}
                    </h4>
                    <ul className={styles.previewList}>
                      {selectedDayInfo.exercises.map((ex, idx) => {
                        
                        const exType = ex.exercise_type || ex.type || 'bodyweight'; 
                        const exName = ex.exercise_name || ex.name || 'Вправа';
                        const exTime = panelStatus === 'completed' ? formatExerciseDuration(ex.sets) : null;

                        const timeVal = ex.target_time || ex.time;
                        const distanceVal = ex.target_distance || ex.distance;

                        let actualResult = '';
                        let weightDisplay = '';
                        let targetString = '';
                        let hasTarget = false;

                        const targetSetsVal = ex.target_sets || 1;
                        
                        // --- 1. ФОРМУЄМО ПЛАН (TARGET) ---
                        if (exType === 'cardio') {
                          hasTarget = (timeVal != null && timeVal > 0) || (distanceVal != null && distanceVal > 0);
                          const tArr = [];
                          if (timeVal && timeVal > 0) tArr.push(`${timeVal} хв`);
                          if (distanceVal && distanceVal > 0) tArr.push(`${distanceVal} км`);
                          targetString = tArr.length > 0 ? tArr.join(' / ') : '—';
                          if (targetSetsVal > 1) targetString = `${targetSetsVal} × [${targetString}]`;
                        } else if (exType === 'time') {
                          hasTarget = timeVal != null && timeVal > 0;
                          targetString = timeVal && timeVal > 0 ? `${timeVal} хв` : '—';
                          if (targetSetsVal > 1) targetString = `${targetSetsVal} × ${targetString}`;
                        } else {
                          const targetSets = ex.target_sets || '?';
                          const targetReps = ex.target_reps || '?';
                          hasTarget = ex.target_sets != null || ex.target_reps != null;
                          targetString = `${targetSets} × ${targetReps}`;
                          if (exType === 'strength' && ex.target_weight && parseFloat(ex.target_weight) > 0) {
                            targetString += ` [${parseFloat(ex.target_weight)} кг]`;
                          }
                        }

                        // --- 2. ФОРМУЄМО РЕЗУЛЬТАТ (ACTUAL) ---
                        if (ex.sets && ex.sets.length > 0) {
                          if (exType === 'cardio') {
                            const timesArr = ex.sets.map(s => s.duration_seconds ? Math.round(s.duration_seconds / 60) : (s.time || 0));
                            const distsArr = ex.sets.map(s => s.distance ? parseFloat(s.distance) : 0);
                            
                            const timesStr = timesArr.every(t => t === timesArr[0]) ? timesArr[0] : timesArr.join('/');
                            const distsStr = distsArr.every(d => d === distsArr[0]) ? distsArr[0] : distsArr.join('/');
                            
                            actualResult = ex.sets.length > 1 
                              ? `${ex.sets.length} × [${timesStr} хв / ${distsStr} км]` 
                              : `${timesStr} хв / ${distsStr} км`;
                          } else if (exType === 'time') {
                            const timesArr = ex.sets.map(s => s.duration_seconds ? Math.round(s.duration_seconds / 60) : (s.time || 0));
                            const timesStr = timesArr.every(t => t === timesArr[0]) ? timesArr[0] : timesArr.join('/');
                            
                            actualResult = ex.sets.length > 1 
                              ? `${ex.sets.length} × ${timesStr} хв` 
                              : `${timesStr} хв`;
                          } else {
                            const repsList = ex.sets.map(s => s.reps || 0).join('/');
                            actualResult = `${ex.sets.length} × ${repsList}`;

                            const weights = ex.sets.map(s => parseFloat(s.weight || 0));
                            const isAllZero = weights.every(w => w === 0);

                            if (!isAllZero) {
                              const isAllSame = weights.every(w => w === weights[0]);
                              const weightStr = isAllSame ? weights[0] : weights.join('/');
                              weightDisplay = `[${weightStr} кг]`;
                            }
                          }
                        } else {
                          if (exType === 'cardio') actualResult = '0 хв / 0 км';
                          else if (exType === 'time') actualResult = '0 хв';
                          else actualResult = '0 × 0';
                        }

                        return (
                          <li key={idx} className={styles.previewItem}>
                            <span className={styles.previewName}>
                              {exName}
                              
                              {exTime && (
                                <span style={{ color: '#64748b', fontSize: '12px', marginLeft: '8px', fontWeight: 'normal' }}>
                                  ⏱ {exTime}
                                </span>
                              )}
                            </span>
                            <span className={styles.previewStats}>
                              {panelStatus === 'completed' 
                                ? <span className={styles.actualStats}>
                                    {actualResult}
                                    
                                    {weightDisplay && (
                                      <span style={{ color: '#c084fc', fontSize: '12px', marginLeft: '6px' }}>
                                        {weightDisplay}
                                      </span>
                                    )}
                                    
                                    {hasTarget && (
                                      <span className={styles.targetHint}> (План: {targetString})</span>
                                    )}
                                  </span>
                                : targetString
                              }
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                <div className={styles.actionGroup}>
                  {panelStatus === 'planned' && (
                    <>
                      <button onClick={() => handleOpenModal('edit')} className={styles.outlineBtn}>
                        Замінити шаблон
                      </button>
                      <button onClick={handleDeleteSchedule} className={styles.dangerOutlineBtn}>
                        Зняти з розкладу
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className={styles.emptyDay}>
                <p className={styles.mutedText}>День вільний від тренувань.</p>
                {date >= new Date(new Date().setHours(0,0,0,0)) && (
                  <button onClick={() => handleOpenModal('create')} className={styles.addWorkoutBtn}>
                    + Призначити шаблон
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div> 

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={`Призначити на ${displayDate}`}
      >
        <form onSubmit={handleAssignSubmit} className={styles.modalForm}>
          <select 
            value={selectedTemplateId} 
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className={styles.selectInput}
            required
          >
            {templatesList.length === 0 ? (
              <option disabled value="">Немає доступних шаблонів</option>
            ) : (
              templatesList.map(tpl => (
                <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
              ))
            )}
          </select>

          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsModalOpen(false)} className={styles.modalCancelBtn}>
              Скасувати
            </button>
            <button 
              type="submit" 
              disabled={templatesList.length === 0} 
              className={styles.modalSubmitBtn}
            >
              Призначити
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}