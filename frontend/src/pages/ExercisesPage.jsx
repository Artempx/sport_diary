// src/pages/ExercisesPage.jsx
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { getExercises, createExercise, deleteExercise } from '../api/exercises';
import { Plus, Trash2, Dumbbell } from 'lucide-react';
import styles from './ExercisesPage.module.css';

export default function ExercisesPage() {
  const [exercises, setExercises] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Стейты для модалки
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState(''); 
  const [type, setType] = useState('bodyweight');

  const fetchExercisesList = async () => {
    try {
      const data = await getExercises();
      setExercises(data);
    } catch (err) {
      toast.error('Не удалось загрузить упражнения');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExercisesList();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Имя не может быть пустым!");
      return;
    }

    try {
      console.log("Отправляем данные:", { name, description, type }); 
      await createExercise({ name, description, type }); 
      
      alert('Упражнение добавлено!'); 
      setIsModalOpen(false);
      setName('');
      setDescription('');
      setType('bodyweight');
      fetchExercisesList();
    } catch (err) {
      console.error("ОШИБКА АПИ:", err);
      alert('Ошибка при сохранении: ' + err.message); 
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Точно удалить это упражнение? Оно удалится из всех шаблонов!')) return;
    
    try {
      await deleteExercise(id);
      setExercises(exercises.filter(ex => ex.id !== id));
      toast.success('Упражнение удалено');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const typeLabels = {
    bodyweight: 'Своим весом',
    barbell: 'Штанга',
    dumbbell: 'Гантели',
    machine: 'Тренажер',
    cardio: 'Кардио/Боевые'
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Справочник упражнений</h1>
        <button onClick={() => setIsModalOpen(true)} className={styles.createBtn}>
          <Plus size={18} /> Добавить
        </button>
      </div>

      {isLoading ? (
        <p style={{ color: '#94a3b8', marginTop: '20px' }}>Загрузка базы...</p>
      ) : (
        <div className={styles.grid}>
          {exercises.map((ex) => (
            <div key={ex.id} className={styles.card}>
              <div className={styles.cardInfo}>
                <h3 className={styles.exerciseName}>{ex.name}</h3>
                <span className={styles.exerciseType}>
                  <Dumbbell size={12} style={{ marginRight: '4px', display: 'inline' }} />
                  {typeLabels[ex.type] || ex.type || 'Не указан'}
                </span>
                
                {ex.description && (
                  <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>
                    {ex.description}
                  </p>
                )}
              </div>
              <button 
                onClick={() => handleDelete(ex.id)} 
                className={styles.deleteBtn}
                title="Удалить упражнение"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Новое упражнение"
      >
        <form onSubmit={handleCreate} className={styles.modalForm}>
          <input 
            type="text" 
            placeholder="Название (напр. Жим лежа)" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={styles.input}
            required
            autoFocus
          />
          
          
          <textarea 
            placeholder="Описание (необязательно)" 
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={styles.input}
            style={{ resize: 'vertical', minHeight: '80px' }}
          />
          
          <select 
            value={type} 
            onChange={(e) => setType(e.target.value)}
            className={styles.select}
          >
            <option value="bodyweight">Своим весом (Турник, брусья)</option>
            <option value="barbell">Штанга</option>
            <option value="dumbbell">Гантели / Гири</option>
            <option value="machine">Тренажеры / Блоки</option>
            <option value="cardio">Кардио</option>
          </select>

          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsModalOpen(false)} className={styles.modalCancelBtn}>
              Отмена
            </button>
            <button type="submit" className={styles.modalSubmitBtn}>
              Добавить в базу
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}