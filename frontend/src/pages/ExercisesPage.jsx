// src/pages/ExercisesPage.jsx
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import { getExercises, createExercise, deleteExercise, updateExercise } from '../api/exercises';
import { getTags, createTag } from '../api/tags'; // <-- Підключили API тегів
import { Plus, Trash2, Dumbbell, Edit3, X } from 'lucide-react';
import styles from './ExercisesPage.module.css';

export default function ExercisesPage() {
  const [exercises, setExercises] = useState([]);
  const [allTags, setAllTags] = useState([]); // Усі теги з бекенду
  const [filterTags, setFilterTags] = useState([]); // Теги, вибрані для фільтрації
  const [isLoading, setIsLoading] = useState(true);
  
  // Стейти для модалки
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [description, setDescription] = useState(''); 
  const [type, setType] = useState('bodyweight');
  const [formTags, setFormTags] = useState([]); // Теги, вибрані при створенні/редагуванні
  const [newTagText, setNewTagText] = useState(''); // Текст для створення нового тегу

  const fetchData = async () => {
    try {
      const [exercisesData, tagsData] = await Promise.all([
        getExercises(),
        getTags()
      ]);
      setExercises(exercisesData);
      setAllTags(tagsData);
    } catch (err) {
      toast.error('Не вдалося завантажити дані');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- ЛОГІКА ФІЛЬТРАЦІЇ ---
  const toggleFilterTag = (tagId) => {
    if (filterTags.includes(tagId)) {
      setFilterTags(filterTags.filter(id => id !== tagId));
    } else {
      setFilterTags([...filterTags, tagId]);
    }
  };

  // Фільтруємо вправи: показуємо ті, які містять УСІ вибрані фільтри
  const filteredExercises = exercises.filter(ex => {
    if (filterTags.length === 0) return true; // Якщо фільтри не вибрані, показуємо все
    const exTagIds = ex.tags ? ex.tags.map(t => t.id) : [];
    // Перевіряємо, чи є кожен вибраний фільтр у масиві тегів вправи
    return filterTags.every(ft => exTagIds.includes(ft)); 
  });

  // --- ЛОГІКА МОДАЛКИ ---
  const openCreateModal = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setType('bodyweight');
    setFormTags([]); // Очищаємо теги
    setNewTagText('');
    setIsModalOpen(true);
  };

  const openEditModal = (ex) => {
    setEditingId(ex.id);
    setName(ex.name);
    setDescription(ex.description || '');
    setType(ex.type);
    // Витягуємо ID тегів з об'єкта вправи
    setFormTags(ex.tags ? ex.tags.map(t => t.id) : []); 
    setNewTagText('');
    setIsModalOpen(true);
  };

  const toggleFormTag = (tagId) => {
    if (formTags.includes(tagId)) {
      setFormTags(formTags.filter(id => id !== tagId));
    } else {
      setFormTags([...formTags, tagId]);
    }
  };

  const handleCreateNewTag = async () => {
    if (!newTagText.trim()) return;
    try {
      const res = await createTag(newTagText.trim());
      // Бекенд повертає { message, id, name }
      const newTag = { id: res.id, name: res.name };
      
      setAllTags([...allTags, newTag]); // Додаємо до загального списку
      setFormTags([...formTags, newTag.id]); // Одразу автоматично вибираємо його
      setNewTagText(''); // Очищаємо інпут
      toast.success('Тег створено');
    } catch (err) {
      toast.error('Помилка створення тегу: ' + err.message);
    }
  };

  const handleDeleteTag = async (e, tagId) => {
    e.stopPropagation(); // Зупиняємо клік, щоб фільтр чи вибір тегу не тригерився
    
    if (!window.confirm('Точно видалити цей тег? Він зникне з усіх вправ!')) return;
    
    try {
      await deleteTag(tagId);
      
      
      setAllTags(allTags.filter(t => t.id !== tagId));
      
      
      setFilterTags(filterTags.filter(id => id !== tagId));
      
      
      setFormTags(formTags.filter(id => id !== tagId));
      
      toast.success('Тег видалено');
    } catch (err) {
      toast.error(err.message);
    }
  };
  // --- ВІДПРАВКА ДАНИХ ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Назва не може бути порожньою!');
      return;
    }

    // Збираємо payload, додаємо масив ID вибраних тегів
    const payload = { name, description, type, tags: formTags };

    try {
      if (editingId) {
        await updateExercise(editingId, payload);
        toast.success('Вправу оновлено!');
      } else {
        await createExercise(payload);
        toast.success('Вправу додано!');
      }
      
      setIsModalOpen(false);
      fetchData(); // Перезапитуємо свіжий список із тегами
    } catch (err) {
      toast.error('Помилка під час збереження: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Точно видалити цю вправу? Вона видалиться з усіх шаблонів!')) return;
    try {
      await deleteExercise(id);
      setExercises(exercises.filter(ex => ex.id !== id));
      toast.success('Вправу видалено');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const typeLabels = {
    bodyweight: 'Своя вага',
    strength: 'Силові',
    cardio: 'Кардіо',
    time: 'Вправа на час'
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Довідник вправ</h1>
        <button onClick={openCreateModal} className={styles.createBtn}>
          <Plus size={18} /> Додати
        </button>
      </div>

      {/* --- БЛОК ФІЛЬТРІВ --- */}
      {!isLoading && allTags.length > 0 && (
        <div className={styles.filtersSection}>
          <div className={styles.filtersTitle}>Фільтр за тегами:</div>
          <div className={styles.tagsContainer}>
            {allTags.map(tag => (
              <span 
                key={tag.id}
                onClick={() => toggleFilterTag(tag.id)}
                className={`${styles.tagPill} ${filterTags.includes(tag.id) ? styles.tagPillSelected : ''}`}
              >
                #{tag.name}
                {/* Хрестик для видалення тегу */}
                <button 
                  type="button" 
                  onClick={(e) => handleDeleteTag(e, tag.id)}
                  className={styles.deleteTagBtn}
                  title="Видалити тег назавжди"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <p style={{ color: '#94a3b8', marginTop: '20px' }}>Завантаження бази...</p>
      ) : (
        <div className={styles.grid}>
          {filteredExercises.map((ex) => (
            <div key={ex.id} className={styles.card}>
              <div className={styles.cardInfo}>
                <h3 className={styles.exerciseName}>{ex.name}</h3>
                <span className={styles.exerciseType}>
                  <Dumbbell size={12} style={{ marginRight: '4px', display: 'inline' }} />
                  {typeLabels[ex.type] || ex.type || 'Не вказано'}
                </span>
                
                {/* Виводим теги в картці */}
                {ex.tags && ex.tags.length > 0 && (
                  <div className={styles.cardTags}>
                    {ex.tags.map(t => (
                      <span key={t.id} className={styles.cardTag}>#{t.name}</span>
                    ))}
                  </div>
                )}

                {ex.description && (
                  <p style={{ fontSize: '12px', color: '#64748b', margin: '8px 0 0 0' }}>
                    {ex.description}
                  </p>
                )}
              </div>
              
              <div className={styles.cardActions}>
                <button onClick={() => openEditModal(ex)} className={styles.editBtn} title="Змінити">
                  <Edit3 size={18} />
                </button>
                <button onClick={() => handleDelete(id => ex.id)} className={styles.deleteBtn} title="Видалити">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          
          {filteredExercises.length === 0 && exercises.length > 0 && (
            <p className={styles.filtersTitle} style={{ gridColumn: '1 / -1' }}>За вибраними тегами нічого не знайдено.</p>
          )}
        </div>
      )}

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingId ? "Редагувати вправу" : "Нова вправа"}
      >
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <input 
            type="text" 
            placeholder="Назва (напр. Жим лежачи)" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={styles.input}
            required
          />
          
          <textarea 
            placeholder="Опис (необов'язково)" 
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
            <option value="bodyweight">Своя вага</option>
            <option value="strength">Силові</option>
            <option value="cardio">Кардіо</option>
            <option value="time">Вправа на час</option>
          </select>

          {/* --- БЛОК ТЕГІВ У МОДАЛЦІ --- */}
          <div style={{ marginTop: '10px' }}>
            <div className={styles.filtersTitle}>Вибрати теги:</div>
            <div className={styles.tagsContainer}>
              {allTags.map(tag => (
                <span 
                  key={tag.id}
                  onClick={() => toggleFormTag(tag.id)}
                  className={`${styles.tagPill} ${formTags.includes(tag.id) ? styles.tagPillSelected : ''}`}
                >
                  {tag.name}
                </span>
              ))}
            </div>
            
            {/* Поле для створення нового тегу на льоту */}
            <div className={styles.newTagWrapper}>
              <input 
                type="text" 
                placeholder="Новий тег (напр. Плечі)" 
                value={newTagText}
                onChange={(e) => setNewTagText(e.target.value)}
                className={styles.newTagInput}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault(); // Щоб форма не відправлялася
                    handleCreateNewTag();
                  }
                }}
              />
              <button 
                type="button" 
                onClick={handleCreateNewTag} 
                className={styles.newTagBtn}
                disabled={!newTagText.trim()}
              >
                Створити тег
              </button>
            </div>
          </div>

          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsModalOpen(false)} className={styles.modalCancelBtn}>
              Скасувати
            </button>
            <button type="submit" className={styles.modalSubmitBtn}>
              {editingId ? "Зберегти зміни" : "Додати до бази"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}