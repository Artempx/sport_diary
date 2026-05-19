// src/pages/CreateTemplatePage.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast'; 
import Modal from '../components/Modal'; 
import { getExercises } from '../api/exercises';
import { createTemplate, updateTemplate, getTemplateById } from '../api/templates';
import styles from './CreateTemplatePage.module.css';

export default function CreateTemplatePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [templateName, setTemplateName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState([]);
  
  const [dbExercises, setDbExercises] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [currentExerciseId, setCurrentExerciseId] = useState('');
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const exercisesData = await getExercises();
        setDbExercises(exercisesData);
        if (exercisesData.length > 0) setCurrentExerciseId(exercisesData[0].id);

        if (isEditMode) {
          const templateData = await getTemplateById(id);
          

          if (Array.isArray(templateData) && templateData.length > 0) {
              setTemplateName(templateData[0].template_name || 'Без названия');
          } else {
              setTemplateName('Без названия'); 
          }

          
          const loadedExercises = (Array.isArray(templateData) ? templateData : []).map((ex, index) => ({
            id: `loaded-${ex.exercise_id}-${index}`, 
            exercise_id: ex.exercise_id,
            name: ex.name, 
            sets: ex.target_sets,
            reps: ex.target_reps
          }));
          
          setSelectedExercises(loadedExercises);
        }
      } catch (error) {
        console.error("Ошибка при загрузке данных:", error);
      }
    };
    
    fetchInitialData();
  }, [id, isEditMode]);

  const handleAddExercise = (e) => {
    e.preventDefault();
    if (!currentExerciseId || !sets || !reps) return;

    const exerciseInfo = dbExercises.find(ex => ex.id === Number(currentExerciseId));
    setSelectedExercises([
      ...selectedExercises,
      {
        id: crypto.randomUUID(), 
        exercise_id: currentExerciseId,
        name: exerciseInfo?.name || 'Упражнение',
        sets: sets,
        reps: reps
      }
    ]);
    setIsModalOpen(false);
    setSets('');
    setReps('');
  };

  const removeExercise = (exerciseIdToRemove) => {
    setSelectedExercises(selectedExercises.filter(ex => ex.id !== exerciseIdToRemove));
  };

  const updateExerciseDetail = (exerciseId, field, newValue) => {
    setSelectedExercises(selectedExercises.map(ex => 
      ex.id === exerciseId ? { ...ex, [field]: newValue } : ex
    ));
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      toast.error('Впиши название шаблона'); 
      return;
    }
    if (selectedExercises.length === 0) {
      toast.error('Добавь хотя бы одно упражнение!');
      return;
    }

    const payload = {
      name: templateName,
      exercises: selectedExercises.map(ex => ({
        exercise_id: parseInt(ex.exercise_id, 10),
        target_sets: parseInt(ex.sets, 10),
        target_reps: parseInt(ex.reps, 10)
      }))
    };

    try {
      if (isEditMode) {
        await updateTemplate(id, payload);
        toast.success('Шаблон обновлен');
      } else {
        await createTemplate(payload); 
        toast.success('Шаблон создан');
      }
      navigate('/templates'); 
    } catch (error) {
      toast.error('Ошибка: ' + error.message);
    }
  };

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>
        {isEditMode ? 'Редактировать шаблон' : 'Создать новый шаблон'}
      </h2>

      <input 
        type="text" 
        placeholder="Название (например, День Ног)" 
        value={templateName}
        onChange={(e) => setTemplateName(e.target.value)}
        className={styles.nameInput}
      />

      <div className={styles.exercisesList}>
        {selectedExercises.length === 0 ? (
          <p className={styles.emptyState}>Упражнений пока нет.</p>
        ) : (
          selectedExercises.map((item, index) => (
            <div key={item.id} className={styles.exerciseCard}>
              
              <div className={styles.exerciseHeader}>
                <span className={styles.exerciseName}>{index + 1}. {item.name}</span>
                <button 
                  onClick={() => removeExercise(item.id)}
                  className={styles.deleteBtn}
                  title="Удалить упражнение"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <div className={styles.exerciseInputs}>
                <input 
                  type="number" 
                  value={item.sets}
                  onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)}
                  className={styles.numberInput}
                />
                <span className={styles.inputLabel}>подходов ×</span>
                <input 
                  type="number" 
                  value={item.reps}
                  onChange={(e) => updateExerciseDetail(item.id, 'reps', e.target.value)}
                  className={styles.numberInput}
                />
                <span className={styles.inputLabel}>повторений</span>
              </div>
            </div>
          ))
        )}
      </div>

      <button onClick={() => setIsModalOpen(true)} className={styles.addExerciseBtn}>
        <Plus size={18} /> Добавить упражнение
      </button>

      <div className={styles.actionButtons}>
        <button onClick={() => navigate('/templates')} className={styles.cancelBtn}>
          Отмена
        </button>
        <button onClick={handleSaveTemplate} className={styles.saveBtn}>
          {isEditMode ? 'Сохранить изменения' : 'Создать шаблон'}
        </button>
      </div>

      
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Выбрать упражнение"
      >
        <form onSubmit={handleAddExercise} className={styles.modalForm}>
          <select 
            value={currentExerciseId} 
            onChange={(e) => setCurrentExerciseId(e.target.value)} 
            className={styles.selectInput}
          >
            {dbExercises.map(ex => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
          </select>
          
          <div className={styles.modalInputsRow}>
            <input 
              type="number" 
              placeholder="Подходы" 
              value={sets} 
              onChange={(e) => setSets(e.target.value)} 
              required 
              className={styles.modalInput} 
            />
            <input 
              type="number" 
              placeholder="Повторения" 
              value={reps} 
              onChange={(e) => setReps(e.target.value)} 
              required 
              className={styles.modalInput} 
            />
          </div>
          
          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsModalOpen(false)} className={styles.modalCancelBtn}>Отмена</button>
            <button type="submit" className={styles.modalSubmitBtn}>Добавить</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
