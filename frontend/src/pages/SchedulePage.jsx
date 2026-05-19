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
  // --- 1. СОСТОЯНИЯ ---
  const [date, setDate] = useState(new Date());
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);
  
  const [schedule, setSchedule] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [templatesList, setTemplatesList] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [modalMode, setModalMode] = useState('create');

  // --- 2. ЗАГРУЗКА ДАННЫХ ---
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

        setSelectedDayInfo({ ...dayInfoWithStatus, exercises: exercises });
      } 
      
      else if (workoutBaseInfo.template_id) {
        const templateExercises = await getTemplateById(workoutBaseInfo.template_id);
        setSelectedDayInfo({ ...dayInfoWithStatus, exercises: templateExercises });
      } 
      else {
        setSelectedDayInfo(dayInfoWithStatus);
      }
    } catch (err) {
      console.error("Ошибка загрузки деталей дня:", err);
      setSelectedDayInfo(dayInfoWithStatus); 
    }
  };

  const fetchSchedule = async () => {
    try {
      const data = await getSchedule();
      setSchedule(data);
      
      const currentFormattedDate = date.toLocaleDateString('en-CA');
      const workoutToday = data.find(day => day.date === currentFormattedDate);
      
      await loadDayDetails(workoutToday);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, []);

  // --- 3. ЛОГИКА МОДАЛКИ И ФОРМ ---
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
      console.error("Ошибка при загрузке шаблонов:", err);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTemplateId) return;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    try {
      if (modalMode === 'create') {
        await assignTemplateToDate(formattedDate, selectedTemplateId);
        toast.success('Шаблон назначен!');
      } else {
        if (!selectedDayInfo || !selectedDayInfo.id) {
          throw new Error("Не удалось найти ID записи для редактирования");
        }
        await updateSchedule(selectedDayInfo.id, selectedTemplateId);
        toast.success('Тренировка обновлена!');
      }
      
      setIsModalOpen(false);
      fetchSchedule(); 
    } catch (err) {
      toast.error('Ошибка: ' + err.message);
    }
  };

  const handleDeleteSchedule = async () => {
    if (!window.confirm('Точно снять эту тренировку с расписания?')) return;
    try {
      await removeSchedule(selectedDayInfo.id);
      setSelectedDayInfo(null);
      await fetchSchedule();
      toast.success('Тренировка отменена');
    } catch (err) {
      toast.error('Ошибка: ' + err.message);
    }
  };

  // --- 4. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ДЛЯ КАЛЕНДАРЯ ---
  const tileContent = ({ date, view }) => {
    if (view !== 'month') return null;
    const formattedDate = date.toLocaleDateString('en-CA'); 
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
    const formatted = selectedDate.toLocaleDateString('en-CA');
    const workout = schedule.find(day => day.date === formatted);
    
    await loadDayDetails(workout);
  };

  // --- 5. РЕНДЕР ---
  const displayDate = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const panelStatus = selectedDayInfo ? getRealStatus(selectedDayInfo.date, selectedDayInfo.status) : null;

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Планировщик расписания</h1>

      {error && <p className={styles.errorText}>Ошибка: {error}</p>}

      <div className={styles.layout}>
        {/* ЛЕВАЯ КОЛОНКА */}
        <div className={styles.calendarCol}>
          <Calendar 
            onChange={setDate} 
            value={date}
            tileContent={tileContent}
            onClickDay={handleDateClick}
            locale="ru-RU"
            className={styles.customCalendar} 
          />
          <div className={styles.legend}>
            <div className={styles.legendItem}>
              <div className={`${styles.calendarDot} ${styles.dot_completed}`}></div> Выполнено
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.calendarDot} ${styles.dot_planned}`}></div> План
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.calendarDot} ${styles.dot_missed}`}></div> Пропуск
            </div>
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА */}
        <div className={styles.infoCol}>
          <div className={styles.infoCard}>
            <h2 className={styles.cardDateTitle}>{displayDate}</h2>

            {isLoading ? (
              <p className={styles.mutedText}>Загрузка...</p>
            ) : selectedDayInfo ? (
              <div className={styles.workoutDetails}>
                <div className={styles.statusLabel}>
                  Статус: <span className={styles[`text_${panelStatus}`]}>
                    {panelStatus === 'completed' ? 'Выполнена' :
                     panelStatus === 'missed' ? 'Пропущена' : 'Запланирована'}
                  </span>
                </div>
                
                <h3 className={styles.workoutName}>
                  {selectedDayInfo.name || 'Тренировка'} 
                </h3>

                {/* --- НОВЫЙ БЛОК: СПИСОК УПРАЖНЕНИЙ --- */}
                {selectedDayInfo.exercises && selectedDayInfo.exercises.length > 0 && (
                  <div className={styles.previewSection}>
                    <hr className={styles.divider} />
                    <h4 className={styles.previewTitle}>
                      {panelStatus === 'completed' ? 'Результат:' : 'План на тренировку:'}
                    </h4>
                    <ul className={styles.previewList}>
                      {selectedDayInfo.exercises.map((ex, idx) => {
                        
                        const exName = ex.exercise_name || ex.name || 'Упражнение';
                        
                        
                        let actualResult = '0 × 0';
                        if (ex.sets && ex.sets.length > 0) {
                          const repsList = ex.sets.map(s => s.reps || 0).join('/');
                          actualResult = `${ex.sets.length} × ${repsList}`;
                        }

                       
                        const targetSets = ex.target_sets || '?';
                        const targetReps = ex.target_reps || '?';
                        const hasTarget = ex.target_sets !== null || ex.target_reps !== null;

                        return (
                          <li key={idx} className={styles.previewItem}>
                            <span className={styles.previewName}>{exName}</span>
                            <span className={styles.previewStats}>
                              {panelStatus === 'completed' 
                                ? <span className={styles.actualStats}>
                                    {actualResult}
                                    
                                    {hasTarget && (
                                      <span className={styles.targetHint}> (План: {targetSets}×{targetReps})</span>
                                    )}
                                  </span>
                                : `${targetSets} × ${targetReps}`
                              }
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {/* --- КОНЕЦ НОВОГО БЛОКА --- */}

                <div className={styles.actionGroup}>
                  {panelStatus === 'planned' && (
                    <>
                      <button onClick={() => handleOpenModal('edit')} className={styles.outlineBtn}>
                        Заменить шаблон
                      </button>
                      <button onClick={handleDeleteSchedule} className={styles.dangerOutlineBtn}>
                        Снять с расписания
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className={styles.emptyDay}>
                <p className={styles.mutedText}>День свободен от тренировок.</p>
                {date >= new Date(new Date().setHours(0,0,0,0)) && (
                  <button onClick={() => handleOpenModal('create')} className={styles.addWorkoutBtn}>
                    + Назначить шаблон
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
        title={`Назначить на ${displayDate}`}
      >
        <form onSubmit={handleAssignSubmit} className={styles.modalForm}>
          <select 
            value={selectedTemplateId} 
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className={styles.selectInput}
            required
          >
            {templatesList.length === 0 ? (
              <option disabled value="">Нет доступных шаблонов</option>
            ) : (
              templatesList.map(tpl => (
                <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
              ))
            )}
          </select>

          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsModalOpen(false)} className={styles.modalCancelBtn}>
              Отмена
            </button>
            <button 
              type="submit" 
              disabled={templatesList.length === 0} 
              className={styles.modalSubmitBtn}
            >
              Назначить
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}