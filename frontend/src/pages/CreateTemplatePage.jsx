// src/pages/CreateTemplatePage.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast'; 
import Modal from '../components/Modal'; 
import { getExercises } from '../api/exercises';
import { getTags } from '../api/tags'; 
import { createTemplate, updateTemplate, getTemplateById } from '../api/templates';
import styles from './CreateTemplatePage.module.css';

const DRAFT_KEY = 'sportlog_template_draft';

const typeLabels = {
  bodyweight: 'Своя вага',
  strength: 'Силові',
  cardio: 'Кардіо',
  time: 'На час'
};

export default function CreateTemplatePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [templateName, setTemplateName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState([]);
  
  const [dbExercises, setDbExercises] = useState([]);
  const [allTags, setAllTags] = useState([]); 
  const [filterTags, setFilterTags] = useState([]); 

  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [currentExerciseId, setCurrentExerciseId] = useState('');
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [time, setTime] = useState('');
  const [distance, setDistance] = useState('');

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [exercisesData, tagsData] = await Promise.all([
          getExercises(),
          getTags()
        ]);
        
        setDbExercises(exercisesData);
        setAllTags(tagsData);
        if (exercisesData.length > 0) setCurrentExerciseId(exercisesData[0].id);

        if (isEditMode) {
          const templateData = await getTemplateById(id);
          let tName = 'Без назви';
          let exList = [];

          if (Array.isArray(templateData)) {
            tName = templateData[0]?.template_name || templateData[0]?.name || 'Без назви';
            exList = templateData;
          } else if (templateData && typeof templateData === 'object') {
            tName = templateData.template_name || templateData.name || 'Без назви';
            exList = templateData.exercises || [];
          }

          setTemplateName(tName);

          const loadedExercises = exList.map((ex, index) => {
            const exId = ex.exercise_id || ex.id;
            const realExercise = exercisesData.find(d => d.id === Number(exId));
            return {
              id: `loaded-${exId}-${index}`, 
              exercise_id: exId,
              name: realExercise?.name || ex.exercise_name || ex.name || 'Вправа', 
              type: realExercise?.type || ex.exercise_type || ex.type || 'bodyweight', 
              sets: ex.target_sets || ex.sets || '',
              reps: ex.target_reps || ex.reps || '',
              weight: ex.target_weight || ex.weight || '',
              time: ex.target_time || ex.time || '',
              distance: ex.target_distance || ex.distance || ''
            };
          });
          
          setSelectedExercises(loadedExercises);
        } else {
          const savedDraft = localStorage.getItem(DRAFT_KEY);
          if (savedDraft) {
            try {
              const { name, exercises } = JSON.parse(savedDraft);
              if (name || exercises.length > 0) {
                setTemplateName(name || '');
                setSelectedExercises(exercises || []);
              }
            } catch (e) {
              console.error("Помилка парсингу чернетки", e);
            }
          }
        }
      } catch (error) {
        console.error("Помилка під час завантаження даних:", error);
      }
    };
    
    fetchInitialData();
  }, [id, isEditMode]);

  useEffect(() => {
    if (!isEditMode && (templateName.trim() || selectedExercises.length > 0)) {
      const draftData = { name: templateName, exercises: selectedExercises };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
    }
  }, [templateName, selectedExercises, isEditMode]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (!isEditMode && (templateName.trim() || selectedExercises.length > 0)) {
        e.preventDefault();
        e.returnValue = ''; 
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [templateName, selectedExercises, isEditMode]);

  const clearDraftAndNavigate = () => {
    localStorage.removeItem(DRAFT_KEY);
    navigate('/templates');
  };

  const toggleFilterTag = (tagId) => {
    if (filterTags.includes(tagId)) {
      setFilterTags(filterTags.filter(id => id !== tagId));
    } else {
      setFilterTags([...filterTags, tagId]);
    }
  };

  const filteredDbExercises = dbExercises.filter(ex => {
    if (filterTags.length === 0) return true; 
    const exTagIds = ex.tags ? ex.tags.map(t => t.id) : [];
    return filterTags.every(ft => exTagIds.includes(ft)); 
  });

  useEffect(() => {
    if (filteredDbExercises.length > 0) {
      const isValid = filteredDbExercises.find(ex => ex.id === Number(currentExerciseId));
      if (!isValid) setCurrentExerciseId(filteredDbExercises[0].id);
    } else {
      setCurrentExerciseId('');
    }
  }, [filterTags, filteredDbExercises, currentExerciseId]);

  const selectedExInfo = dbExercises.find(ex => ex.id === Number(currentExerciseId));
  const currentExType = selectedExInfo?.type || 'bodyweight';

  const resetModalFields = () => {
    setSets('');
    setReps('');
    setWeight('');
    setTime('');
    setDistance('');
  };

  const preventInvalidInput = (e) => {
    if (e.key === '-') {
      e.preventDefault();
      toast.error('Від\'ємні значення заборонені', { id: 'minus-error' });
    }
  };

  const handleModalNumberChange = (setter) => (e) => {
    const val = e.target.value;
    if (val.includes('-') || Number(val) < 0) {
      toast.error('Від\'ємні значення заборонені', { id: 'minus-error' });
      return;
    }
    setter(val);
  };

  const updateExerciseDetail = (exerciseId, field, newValue) => {
    if (newValue.includes('-') || Number(newValue) < 0) {
      toast.error('Значення не може бути меншим за нуль', { id: 'minus-error' });
      return;
    }
    setSelectedExercises(selectedExercises.map(ex => 
      ex.id === exerciseId ? { ...ex, [field]: newValue } : ex
    ));
  };

  const handleAddExercise = (e) => {
    e.preventDefault();
    if (!currentExerciseId) return;

    setSelectedExercises([
      ...selectedExercises,
      {
        id: `new-${Date.now()}-${Math.floor(Math.random() * 1000)}`, 
        exercise_id: currentExerciseId,
        name: selectedExInfo?.name || 'Вправа',
        type: currentExType, 
        sets: sets,
        reps: reps,
        weight: weight,
        time: time,
        distance: distance
      }
    ]);
    setIsModalOpen(false);
    resetModalFields();
  };

  const removeExercise = (exerciseIdToRemove) => {
    setSelectedExercises(selectedExercises.filter(ex => ex.id !== exerciseIdToRemove));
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

    const hasNegatives = selectedExercises.some(ex => 
      Number(ex.sets) < 0 || Number(ex.reps) < 0 || Number(ex.weight) < 0 || Number(ex.time) < 0 || Number(ex.distance) < 0
    );
    if (hasNegatives) {
      toast.error('Десь залишилось від\'ємне значення');
      return;
    }

    const payload = {
      name: templateName,
      exercises: selectedExercises.map(ex => ({
        exercise_id: parseInt(ex.exercise_id, 10),
        target_sets: (ex.sets !== '' && ex.sets !== null) ? parseInt(ex.sets, 10) : null,
        target_reps: (ex.reps !== '' && ex.reps !== null) ? parseInt(ex.reps, 10) : null,
        target_weight: (ex.weight !== '' && ex.weight !== null) ? parseFloat(ex.weight) : null,
        target_time: (ex.time !== '' && ex.time !== null) ? parseInt(ex.time, 10) : null,
        target_distance: (ex.distance !== '' && ex.distance !== null) ? parseFloat(ex.distance) : null
      }))
    };

    try {
      if (isEditMode) {
        await updateTemplate(id, payload);
        toast.success('Шаблон успішно оновлено! ');
      } else {
        await createTemplate(payload); 
        toast.success('Шаблон успішно створено! ');
      }
      
      localStorage.removeItem(DRAFT_KEY);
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
            min="0"
            value={item.weight} 
            onChange={(e) => updateExerciseDetail(item.id, 'weight', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>кг ×</span>
          
          <input 
            type="number" 
            min="0"
            value={item.sets} 
            onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>підходів ×</span>
          
          <input 
            type="number" 
            min="0"
            value={item.reps} 
            onChange={(e) => updateExerciseDetail(item.id, 'reps', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>повторень</span>
        </div>
      );
    }

    if (item.type === 'cardio') {
      return (
        <div className={styles.exerciseInputs}>
          <input 
            type="number" 
            min="0"
            value={item.sets} 
            onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="1" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>підх. ×</span>

          <input 
            type="number" 
            min="0"
            value={item.time} 
            onChange={(e) => updateExerciseDetail(item.id, 'time', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>хв</span>

          <input 
            type="number" 
            min="0"
            value={item.distance} 
            onChange={(e) => updateExerciseDetail(item.id, 'distance', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>км</span>
        </div>
      );
    }

    if (item.type === 'time') {
      return (
        <div className={styles.exerciseInputs}>
          <input 
            type="number" 
            min="0"
            value={item.sets} 
            onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="1" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>підх. ×</span>

          <input 
            type="number" 
            min="0"
            value={item.time} 
            onChange={(e) => updateExerciseDetail(item.id, 'time', e.target.value)} 
            onKeyDown={preventInvalidInput}
            placeholder="0" 
            className={styles.numberInput} 
          />
          <span className={styles.inputLabel}>хв</span>
        </div>
      );
    }

    return (
      <div className={styles.exerciseInputs}>
        <input 
          type="number" 
          min="0"
          value={item.sets} 
          onChange={(e) => updateExerciseDetail(item.id, 'sets', e.target.value)} 
          onKeyDown={preventInvalidInput}
          placeholder="0" 
          className={styles.numberInput} 
        />
        <span className={styles.inputLabel}>підходів ×</span>
        
        <input 
          type="number" 
          min="0"
          value={item.reps} 
          onChange={(e) => updateExerciseDetail(item.id, 'reps', e.target.value)} 
          onKeyDown={preventInvalidInput}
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
                {/* ДОДАНО: Відображення типу вправи за допомогою бейджа */}
                <span className={styles.exerciseName} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {index + 1}. {item.name}
                  <span style={{ 
                    fontSize: '11px', 
                    color: '#a855f7', 
                    backgroundColor: 'rgba(168, 85, 247, 0.1)', 
                    padding: '2px 8px', 
                    borderRadius: '10px',
                    fontWeight: 'normal'
                  }}>
                    {typeLabels[item.type] || item.type}
                  </span>
                </span>

                <button 
                  type="button"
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

      <button type="button" onClick={() => { resetModalFields(); setIsModalOpen(true); }} className={styles.addExerciseBtn}>
        <Plus size={18} /> Додати вправу
      </button>

      <div className={styles.actionButtons}>
        <button type="button" onClick={clearDraftAndNavigate} className={styles.cancelBtn}>
          Скасувати
        </button>
        <button type="button" onClick={handleSaveTemplate} className={styles.saveBtn}>
          {isEditMode ? 'Зберегти зміни' : 'Створити шаблон'}
        </button>
      </div>
      
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Обрати вправу"
      >
        <form onSubmit={handleAddExercise} className={styles.modalForm}>
          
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
          
          {currentExType === 'strength' && currentExerciseId !== '' ? (
            <div className={styles.modalInputsRow}>
              <input 
                type="number" 
                min="0"
                placeholder="Вага (кг)" 
                value={weight} 
                onChange={handleModalNumberChange(setWeight)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                min="0"
                placeholder="Підходи" 
                value={sets} 
                onChange={handleModalNumberChange(setSets)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                min="0"
                placeholder="Повторення" 
                value={reps} 
                onChange={handleModalNumberChange(setReps)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
            </div>
          ) : currentExType === 'cardio' && currentExerciseId !== '' ? (
            <div className={styles.modalInputsRow}>
              <input 
                type="number" 
                min="0"
                placeholder="Підходи" 
                value={sets} 
                onChange={handleModalNumberChange(setSets)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                min="0"
                placeholder="Час (хв)" 
                value={time} 
                onChange={handleModalNumberChange(setTime)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                min="0"
                placeholder="Відстань (км)" 
                value={distance} 
                onChange={handleModalNumberChange(setDistance)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
            </div>
          ) : currentExType === 'time' && currentExerciseId !== '' ? (
            <div className={styles.modalInputsRow}>
              <input 
                type="number" 
                min="0"
                placeholder="Підходи" 
                value={sets} 
                onChange={handleModalNumberChange(setSets)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                min="0"
                placeholder="Час (хв)" 
                value={time} 
                onChange={handleModalNumberChange(setTime)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
            </div>
          ) : currentExerciseId !== '' ? (
            <div className={styles.modalInputsRow}>
              <input 
                type="number" 
                min="0"
                placeholder="Підходи" 
                value={sets} 
                onChange={handleModalNumberChange(setSets)} 
                onKeyDown={preventInvalidInput}
                className={styles.modalInput} 
              />
              <input 
                type="number" 
                min="0"
                placeholder="Повторення" 
                value={reps} 
                onChange={handleModalNumberChange(setReps)} 
                onKeyDown={preventInvalidInput}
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