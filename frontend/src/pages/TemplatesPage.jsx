// src/pages/TemplatesPage.jsx
import { useState, useEffect } from 'react';
import { getTemplates, getTemplateById, deleteTemplate } from '../api/templates';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Edit3, Plus, Trash2, Clock } from 'lucide-react'; 
import styles from './TemplatesPage.module.css';

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [expandedId, setExpandedId] = useState(null);
  const [templateDetails, setTemplateDetails] = useState({});

  // Стан для перевірки наявності чернетки
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    fetchTemplatesData();
    checkDraft();
  }, []);

  const fetchTemplatesData = async () => {
    try {
      const data = await getTemplates();
      setTemplates(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Перевіряємо, чи є в localStorage незбережена чернетка
  const checkDraft = () => {
    const draft = localStorage.getItem('sportlog_template_draft');
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        if (parsed.name || (parsed.exercises && parsed.exercises.length > 0)) {
          setHasDraft(true);
        }
      } catch(e) {
        console.error("Помилка читання чернетки", e);
      }
    }
  };

  const toggleExpand = async (id) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);

    if (!templateDetails[id]) {
      try {
        const exercisesData = await getTemplateById(id);
        setTemplateDetails(prev => ({ ...prev, [id]: exercisesData }));
      } catch (err) {
        console.error("Помилка завантаження вправ:", err);
      }
    }
  };

  const handleDeleteTemplate = async (e, id) => {
    e.stopPropagation(); 
    
    if (!window.confirm('Точно видалити цей шаблон тренування? Він зникне назавжди.')) {
      return;
    }

    try {
      await deleteTemplate(id);
      setTemplates(templates.filter(tpl => tpl.id !== id));
      
      if (expandedId === id) {
        setExpandedId(null);
      }
    } catch (err) {
      alert('Помилка під час видалення: ' + err.message);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Шаблони тренувань</h1>
        
        {/* РОЗУМНА КНОПКА: Змінює вигляд, якщо є чернетка */}
        <Link 
          to="/templates/new" 
          className={styles.createBtn}
          style={hasDraft ? { backgroundColor: '#f59e0b', color: '#fff' } : {}}
        >
          {hasDraft ? <Clock size={18} /> : <Plus size={18} />} 
          {hasDraft ? 'Продовжити чернетку' : 'Створити шаблон'}
        </Link>
      </div>

      {isLoading && <p className={styles.loadingText}>Завантаження шаблонів...</p>}
      {error && <p className={styles.errorText}>Помилка: {error}</p>}

      <div className={styles.templatesList}>
        {templates.map((tpl) => (
          <div key={tpl.id} className={styles.templateCard}>
            
            <div 
              onClick={() => toggleExpand(tpl.id)}
              className={styles.cardHeader}
            >
              <div className={styles.cardTitleGroup}>
                <h3 className={expandedId === tpl.id ? styles.titleActive : styles.title}>
                  {tpl.name}
                </h3>
                <span className={styles.templateId}>ID: {tpl.id}</span>
              </div>
              
              <div className={styles.cardActions}>
                <span className={styles.expandIcon}>
                  {expandedId === tpl.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </span>
                
                <button 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    navigate(`/templates/edit/${tpl.id}`); 
                  }}
                  className={styles.editButton}
                >
                  <Edit3 size={16} />
                  <span>Змінити</span>
                </button>

                <button 
                  onClick={(e) => handleDeleteTemplate(e, tpl.id)}
                  className={styles.deleteButton}
                  title="Видалити шаблон"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {expandedId === tpl.id && (
              <div className={styles.cardContent}>
                {!templateDetails[tpl.id] ? (
                  <p className={styles.mutedText}>Завантаження складу...</p>
                ) : templateDetails[tpl.id].length > 0 ? (
                  <div className={styles.exerciseList}>
                    {templateDetails[tpl.id].map((ex, idx) => {
                      
                     const exType = ex.type || ex.exercise_type || 'bodyweight';
                      let targetDisplay = '';

                      const timeVal = ex.target_time || ex.time;
                      const distanceVal = ex.target_distance || ex.distance;
                      const setsVal = ex.target_sets || ex.sets || 1;

                      if (exType === 'cardio') {
                        const parts = [];
                        if (timeVal && parseInt(timeVal, 10) > 0) parts.push(`${timeVal} хв`);
                        if (distanceVal && parseFloat(distanceVal) > 0) parts.push(`${distanceVal} км`);
                        const metrics = parts.length > 0 ? parts.join(' / ') : '—';
                        targetDisplay = setsVal > 1 ? `${setsVal} × [${metrics}]` : metrics;
                      } 
                      else if (exType === 'time') {
                        const metrics = timeVal && parseInt(timeVal, 10) > 0 ? `${timeVal} хв` : '—';
                        targetDisplay = setsVal > 1 ? `${setsVal} × ${metrics}` : metrics;
                      } 
                      else {
                        targetDisplay = `${setsVal} × ${ex.target_reps || 0}`;
                        if (exType === 'strength' && ex.target_weight && parseFloat(ex.target_weight) > 0) {
                          targetDisplay += ` [${parseFloat(ex.target_weight)} кг]`;
                        }
                      }

                      return (
                        <div key={idx} className={styles.exerciseRow}>
                          <span className={styles.exerciseName}>{ex.name}</span>
                          <span className={styles.exerciseTarget}>
                            {targetDisplay}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={styles.mutedText}>У цьому шаблоні поки немає вправ.</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}