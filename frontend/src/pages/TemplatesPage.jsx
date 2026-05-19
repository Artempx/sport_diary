// src/pages/TemplatesPage.jsx
import { useState, useEffect } from 'react';
import { getTemplates, getTemplateById, deleteTemplate } from '../api/templates';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Edit3, Plus, Trash2 } from 'lucide-react'; 
import styles from './TemplatesPage.module.css';

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [expandedId, setExpandedId] = useState(null);
  const [templateDetails, setTemplateDetails] = useState({});

  useEffect(() => {
    fetchTemplatesData();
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
        console.error("Ошибка загрузки упражнений:", err);
      }
    }
  };

 
  const handleDeleteTemplate = async (e, id) => {
    e.stopPropagation(); 
    
    if (!window.confirm('Точно удалить этот шаблон тренировки? Он исчезнет навсегда.')) {
      return;
    }

    try {
      await deleteTemplate(id);
      
      setTemplates(templates.filter(tpl => tpl.id !== id));
      
      
      if (expandedId === id) {
        setExpandedId(null);
      }
    } catch (err) {
      alert('Ошибка при удалении: ' + err.message);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Шаблоны тренировок</h1>
        <Link to="/templates/new" className={styles.createBtn}>
          <Plus size={18} /> Создать шаблон
        </Link>
      </div>

      {isLoading && <p className={styles.loadingText}>Загрузка шаблонов...</p>}
      {error && <p className={styles.errorText}>Ошибка: {error}</p>}

      <div className={styles.templatesList}>
        {templates.map((tpl) => (
          <div key={tpl.id} className={styles.templateCard}>
            
            {/* Шапка шаблона */}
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
                  <span>Изменить</span>
                </button>

                
                <button 
                  onClick={(e) => handleDeleteTemplate(e, tpl.id)}
                  className={styles.deleteButton}
                  title="Удалить шаблон"
                >
                  <Trash2 size={16} />
                </button>

              </div>
            </div>

            {/* Список упражнений */}
            {expandedId === tpl.id && (
              <div className={styles.cardContent}>
                {!templateDetails[tpl.id] ? (
                  <p className={styles.mutedText}>Загрузка состава...</p>
                ) : templateDetails[tpl.id].length > 0 ? (
                  <div className={styles.exerciseList}>
                    {templateDetails[tpl.id].map((ex, idx) => (
                      <div key={idx} className={styles.exerciseRow}>
                        <span className={styles.exerciseName}>{ex.name}</span>
                        <span className={styles.exerciseTarget}>
                          {ex.target_sets} × {ex.target_reps}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.mutedText}>В этом шаблоне пока нет упражнений.</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}