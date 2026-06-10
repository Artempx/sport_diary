// src/pages/CreateTemplatePage.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast'; 
import Modal from '../components/Modal'; 
import { getExercises } from '../api/exercises';
import { getTags } from '../api/tags'; // <-- Підключили API тегів
import { createTemplate, updateTemplate, getTemplateById } from '../api/templates';
import styles from './CreateTemplatePage.module.css';

export default function CreateTemplatePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [templateName, setTemplateName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState([]);
  
  const [dbExercises, setDbExercises] = useState([]);
  const [allTags, setAllTags] = useState([]); // <-- Стейт для всіх тегів
  const [filterTags, setFilterTags] = useState([]); // <-- Стейт для вибраних тегів-фільтрів

  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Стейти для модалки
  const [currentExerciseId, setCurrentExerciseId] = useState('');
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');

  // Завантаження початкових даних
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        // Завантажуємо і вправи, і теги одночасно
        const [exercisesData, tagsData] = await Promise.all([
          getExercises(),
          getTags()
        ]);
        
        setDbExercises(exercisesData);
        setAllTags(tagsData);
        if (exercisesData.length > 0) setCurrentExerciseId(exercisesData[0].id);

        if (isEditMode) {
          const templateData = await getTemplateById(id);

          if (Array.isArray(templateData) && templateData.length > 0) {
              setTemplateName(templateData[0].template_name || 'Без назви');
          } else {
              setTemplateName('Без назви'); 
          }

          const loadedExercises = (Array.isArray(templateData) ? templateData : []).map((ex, index) => ({
            id: `loaded-${ex.exercise_id}-${index}`, 
            exercise_id: ex.exercise_id,
            name: ex.name, 
            type: ex.type || 'bodyweight',
            sets: ex.target_sets || '',
            reps: ex.target_reps || '',
            weight: ex.target_weight || ''
          }));
          
          setSelectedExercises(loadedExercises);
        }
      } catch (error) {
        console.error("Помилка під час завантаження даних:", error);
      }
    };
    
    fetchInitialData();
  }, [id, isEditMode]);

  // --- ЛОГІКА ФІЛЬТРАЦІЇ ДЛЯ ВИПАДНОГО СПИСКУ ---
  const toggleFilterTag = (tagId) => {
    if (filterTags.includes(tagId)) {
      setFilterTags(filterTags.filter(id => id !== tagId));
    } else {
      setFilterTags([...filterTags, tagId]);
    }
  };

  // Фільтруємо вправи з бази за вибраними тегами
  const filteredDbExercises = dbExercises.filter(ex => {
    if (filterTags.length === 0) return true; 
    const exTagIds = ex.tags ? ex.tags.map(t => t.id) : [];
    return filterTags.every(ft => exTagIds.includes(ft)); 
  });

  // Розумне скидання: якщо відфільтрували і поточна вибрана вправа зникла зі списку, 
  // автоматично вибираємо першу доступну
  useEffect(() => {
    if (filteredDbExercises.length > 0) {
      const isValid = filteredDbExercises.find(ex => ex.id === Number(currentExerciseId));
      if (!isValid) setCurrentExerciseId(filteredDbExercises[0].id);
    } else {
      setCurrentExerciseId('');
    }
  }, [filterTags, filteredDbExercises, currentExerciseId]);

  // Визначаємо тип вибраної в модалці вправи
  const selectedExInfo = dbExercises.find(ex => ex.id === Number(currentExerciseId));
  const currentExType = selectedExInfo?.type || 'bodyweight';

  const resetModalFields = () => {
    setSets('');
    setReps('');
    setWeight('');
  };

  const handleAddExercise = (e) => {
    e.preventDefault();
    if (!currentExerciseId) return;

    setSelectedExercises([
      ...selectedExercises,
      {
        id: crypto.randomUUID(), 
        exercise_id: currentExerciseId,
        name: selectedExInfo?.name || 'Вправа',
        type: currentExType, 
        sets: sets,
        reps: reps,
        weight: weight
      }
    ]);
    setIsModalOpen(false);
    resetModalFields();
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
      toast.error('Впиши назву шаблону'); 
      return;
    }
    if (selectedExercises.length === 0) {
      toast.error('Додай хоча б одну вправу!');
      return;
    }

    const payload = {
      name: templateName,
      exercises: selectedExercises.map(ex => ({
        exercise_id: parseInt(ex.exercise_id, 10),
        target_sets: ex.sets ? parseInt(ex.sets, 10) : null,
        target_reps: ex.reps ? parseInt(ex.reps, 10) : null,
        target_weight: ex.weight ? parseFloat(ex.weight) : null 
      }))
    };

    try {
      if (isEditMode) {
        await updateTemplate(id, payload);
        toast.success('Шаблон оновлено');
      } else {
        await createTemplate(payload); 
        toast.success('Шаблон створено');
      }
      navigate('/templates'); 
    } catch (error) {
      toast.error('Помилка: ' + error.message);
    }
  };

  const renderExerciseInputs = (item) => {
    if (item.type === 'strength') {
      return (
        <div className={styles.exerciseInputs}>
          <input 
            type="number" 
            value={item.weight} 
            onChange={(e) => updateExerciseDetail(item.id, 'weight', e.target.value)} 
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>кг ×</span>
          
          <input 
            type="number" 
            value={item.sets} 
            onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)} 
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>підходів ×</span>
          
          <input 
            type="number" 
            value={item.reps} 
            onChange={(e) => updateExerciseDetail(item.id, 'reps', e.target.value)} 
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>повторень</span>
        </div>
      );
    }

    return (
      <div className={styles.exerciseInputs}>
        <input 
          type="number" 
          value={item.sets} 
          onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)} 
          placeholder="0" 
          className={styles.numberInput} 
        />
        <span className={styles.inputLabel}>підходів ×</span>
        
        <input 
          type="number" 
          value={item.reps} 
          onChange={(e) => updateExerciseDetail(item.id, 'reps', e.target.value)} 
          placeholder="0" 
          className={styles.numberInput} 
        />
        <span className={styles.inputLabel}>повторень</span>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      <h2 className={styles.pageTitle}>
        {isEditMode ? 'Редагувати шаблон' : 'Створити новий шаблон'}
      </h2>

      <input 
        type="text" 
        placeholder="Назва (наприклад, День Ніг)" 
        value={templateName}
        onChange={(e) => setTemplateName(e.target.value)}
        className={styles.nameInput}
      />

      <div className={styles.exercisesList}>
        {selectedExercises.length === 0 ? (
          <p className={styles.emptyState}>Вправ поки немає.</p>
        ) : (
          selectedExercises.map((item, index) => (
            <div key={item.id} className={styles.exerciseCard}>
              
              <div className={styles.exerciseHeader}>
                <span className={styles.exerciseName}>{index + 1}. {item.name}</span>
                <button 
                  onClick={() => removeExercise(item.id)}
                  className={styles.deleteBtn}
                  title="Видалити вправу"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {renderExerciseInputs(item)}

            </div>
          ))
        )}
      </div>

      <button onClick={() => { resetModalFields(); setIsModalOpen(true); }} className={styles.addExerciseBtn}>
        <Plus size={18} /> Додати вправу
      </button>

      <div className={styles.actionButtons}>
        <button onClick={() => navigate('/templates')} className={styles.cancelBtn}>
          Скасувати
        </button>
        <button onClick={handleSaveTemplate} className={styles.saveBtn}>
          {isEditMode ? 'Зберегти зміни' : 'Створити шаблон'}
        </button>
      </div>
      
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Обрати вправу"
      >
        <form onSubmit={handleAddExercise} className={styles.modalForm}>
          
          {/* --- БЛОК ФІЛЬТРІВ ЗА ТЕГАМИ --- */}
          {allTags.length > 0 && (
            <div className={styles.tagsContainer}>
              {allTags.map(tag => (
                <span 
                  key={tag.id}
                  onClick={() => toggleFilterTag(tag.id)}
                  className={`${styles.tagPill} ${filterTags.includes(tag.id) ? styles.tagPillSelected : ''}`}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          {/* ВИПАДНИЙ СПИСОК (вже відфільтрований) */}
          <select 
            value={currentExerciseId} 
            onChange={(e) => {
              setCurrentExerciseId(e.target.value);
              resetModalFields();
            }} 
            className={styles.selectInput}
            disabled={filteredDbExercises.length === 0}
          >
            {filteredDbExercises.length === 0 ? (
              <option value="">Немає вправ з такими тегами</option>
            ) : (
              filteredDbExercises.map(ex => <option key={ex.id} value={ex.id}>{ex.name}</option>)
            )}
          </select>
          
          {/* Динамічні інпути (Вага, Підходи, Повторення) */}
          {currentExType === 'strength' && currentExerciseId !== '' ? (
            <div className={styles.modalInputsRow}>
              <input 
                type="number" 
                placeholder="Вага (кг)" 
                value={weight} 
                onChange={(e) => setWeight(e.target.value)} 
                required 
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                placeholder="Підходи" 
                value={sets} 
                onChange={(e) => setSets(e.target.value)} 
                required 
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                placeholder="Повторення" 
                value={reps} 
                onChange={(e) => setReps(e.target.value)} 
                required 
                className={styles.modalInput} 
              />
            </div>
          ) : currentExerciseId !== '' ? (
            <div className={styles.modalInputsRow}>
              <input 
                type="number" 
                placeholder="Підходи" 
                value={sets} 
                onChange={(e) => setSets(e.target.value)} 
                required 
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                placeholder="Повторення" 
                value={reps} 
                onChange={(e) => setReps(e.target.value)} 
                required 
                className={styles.modalInput} 
              />
            </div>
          ) : null}
          
          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsModalOpen(false)} className={styles.modalCancelBtn}>Скасувати</button>
            <button type="submit" className={styles.modalSubmitBtn} disabled={filteredDbExercises.length === 0}>Додати</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}