import { View, Text, Button, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Platform, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function WorkoutScreen() {
  const router = useRouter();
  const { templateId, workoutName, scheduleId } = useLocalSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [exercises, setExercises] = useState([]);
  const [results, setResults] = useState({});
  const [startedAt, setStartedAt] = useState(null);
  const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 

  useEffect(() => {
    fetchTemplateExercises();
  }, [templateId]);

  const getToken = async () => {
    if (Platform.OS === 'web') return localStorage.getItem('userToken');
    return await SecureStore.getItemAsync('userToken');
  };

  const fetchTemplateExercises = async () => {
    if (!templateId) return;

    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/templates/${templateId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();

      if (response.ok && Array.isArray(data)) {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const startTimestamp = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        setStartedAt(startTimestamp);


        const sortedData = data.sort((a, b) => a.order_index - b.order_index);
        setExercises(sortedData);
        
        const initialState = {};
        sortedData.forEach(ex => {
          const setsCount = ex.target_sets || 3; 
          
          
          const defaultReps = ex.target_reps ? ex.target_reps.toString() : '';
          const defaultWeight = ex.target_weight ? ex.target_weight.toString() : '';
          initialState[ex.order_index] = {
            exercise_id: ex.exercise_id,
            type: ex.type || 'strength', 
            target_sets: ex.target_sets,
            target_reps: ex.target_reps, 
            target_weight: ex.target_weight,
            
            sets: Array.from({ length: setsCount }).map(() => ({ 
              reps: defaultReps,       
              weight: defaultWeight,              
              distance: '', 
              duration: defaultReps,   
              completed_at: null 
            }))
          };
        });
        setResults(initialState);
      } else {
        Alert.alert('Помилка', 'Не вдалося завантажити вправи');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Помилка', 'Збій підключення до сервера');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (orderIndex, setIndex, field, value) => {
    setResults(prev => {
      const updatedSets = [...prev[orderIndex].sets];
      updatedSets[setIndex][field] = value;
      updatedSets[setIndex].completed_at = null; // Знімаємо галочку при зміні
      return { ...prev, [orderIndex]: { ...prev[orderIndex], sets: updatedSets } };
    });
  };

  const adjustValue = (orderIndex, setIndex, field, delta) => {
    setResults(prev => {
      const updatedSets = [...prev[orderIndex].sets];
      let currentVal = parseFloat(updatedSets[setIndex][field]) || 0;
      let newVal = Math.max(0, currentVal + delta);
      
      // Фікс для JavaScript, щоб не було чисел типу 2.50000000001
      newVal = Number(newVal.toFixed(2));
      
      updatedSets[setIndex][field] = newVal.toString();
      updatedSets[setIndex].completed_at = null; 
      
      return { ...prev, [orderIndex]: { ...prev[orderIndex], sets: updatedSets } };
    });
  };

  const toggleSetCompletion = (orderIndex, setIndex) => {
    setResults(prev => {
      const updatedSets = [...prev[orderIndex].sets];
      const isCompleted = !!updatedSets[setIndex].completed_at;

      if (isCompleted) {
        updatedSets[setIndex].completed_at = null;
      } else {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const timestamp = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        updatedSets[setIndex].completed_at = timestamp;
      }

      return { ...prev, [orderIndex]: { ...prev[orderIndex], sets: updatedSets } };
    });
  };

  const addExtraSet = (orderIndex) => {
    setResults(prev => ({
      ...prev,
      [orderIndex]: {
        ...prev[orderIndex],
        sets: [...prev[orderIndex].sets, { reps: '', weight: '', distance: '', duration: '', completed_at: null }]
      }
    }));
  };

  const finishWorkout = async () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const endTimestamp = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    const payload = {
      template_id: parseInt(templateId),
      schedule_id: parseInt(scheduleId) || null,
      name: workoutName,
      started_at: startedAt,     
      ended_at: endTimestamp,      
      exercises: Object.keys(results).map(orderIndex => {
        const exerciseData = results[orderIndex];
        const completedSets = exerciseData.sets
          .map((set, index) => ({
            set_number: index + 1,
            reps: parseInt(set.reps) || 0,
            weight: parseFloat(set.weight) || 0,
            distance: parseFloat(set.distance) || 0,
            // Переводимо хвилини з інтерфейсу в секунди для БД
            duration_seconds: (parseFloat(set.duration) || 0) * 60, 
            completed_at: set.completed_at
          }))
          .filter(set => set.completed_at !== null); 
          
        return {
          exercise_id: exerciseData.exercise_id,
          target_sets: exerciseData.target_sets,
          target_reps: exerciseData.target_reps,
          target_weight: exerciseData.target_weight,
          sets: completedSets 
        };
      }).filter(ex => ex.sets.length > 0)
    };

    if (payload.exercises.length === 0) {
      Alert.alert('Увага', 'Ти не відмітив галочкою жодного виконаного підходу!');
      return;
    }

    const netState = await NetInfo.fetch(); 

    if (netState.isConnected) {
      try {
        const token = await getToken();
        const response = await fetch(`${API_URL}/workouts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          
          if (scheduleId && scheduleId !== 'null' && scheduleId !== 'undefined') {
            await SecureStore.setItemAsync(`done_plan_${scheduleId}`, 'true');
          }
          
          
          Alert.alert(
            'Супер! 🦾',                             
            'Тренування успішно збережено!',         
            [                                        
              { 
                text: 'На головну', 
                onPress: () => router.replace({ pathname: '/', params: { finished: 'true' } }) 
              }
            ]
          );
          return; 
          
        } else {
          
          const errText = await response.text();
          console.log("Відмова сервера:", errText);
          Alert.alert('Помилка сервера', `Сервер повернув код: ${response.status}`);
          return; 
        }
      } catch (error) {
        console.log("Мережева помилка, переходимо до офлайн-збереження...", error);
      }
    }
    
    try {
      const queueStr = await AsyncStorage.getItem('offlineWorkouts');
      const queue = queueStr ? JSON.parse(queueStr) : [];
      queue.push(payload);
      await AsyncStorage.setItem('offlineWorkouts', JSON.stringify(queue));
      if (scheduleId) await SecureStore.setItemAsync(`done_plan_${scheduleId}`, 'true');
      
      Alert.alert('Офлайн режим', 'Немає зв\'язку. Тренування збережено в пам\'ять.');
      router.replace({ pathname: '/', params: { finished: 'true' } });
    } catch (e) {
      Alert.alert('Помилка', 'Не вдалося зберегти тренування.');
    }
  };

  
  const renderControlGroup = (orderIndex, setIndex, field, step, placeholder) => (
    <View style={styles.controlGroup}>
      <TouchableOpacity style={styles.adjustBtn} onPress={() => adjustValue(orderIndex, setIndex, field, -step)}>
        <Text style={styles.adjustBtnText}>-</Text>
      </TouchableOpacity>
      <TextInput 
        style={styles.input} placeholder={placeholder} keyboardType="numeric"
        value={results[orderIndex]?.sets[setIndex][field]} 
        onChangeText={(val) => handleInputChange(orderIndex, setIndex, field, val)}
      />
      <TouchableOpacity style={styles.adjustBtn} onPress={() => adjustValue(orderIndex, setIndex, field, step)}>
        <Text style={styles.adjustBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3498db" /></View>;
  if (exercises.length === 0) return <View style={styles.center}><Text>У цьому шаблоні немає вправ.</Text></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Тренування в процесі</Text>
      
      <ScrollView style={styles.scroll}>
        {exercises.map((exercise) => {
          const exType = exercise.type || 'strength';
          const isStrength = exType === 'strength'; 
          const isBodyweight = exType === 'bodyweight'; 
          const isCardio = exType === 'cardio';
          const isTime = exType === 'time';

          return (
            <View key={exercise.order_index} style={styles.exerciseCard}>
              
              <View style={styles.exerciseHeader}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.targetText}>
                  {isStrength && `План: ${exercise.target_sets}x${exercise.target_reps} ${exercise.target_weight ? `(${exercise.target_weight}кг)` : ''}`}
                  {isBodyweight && `План: ${exercise.target_sets}x${exercise.target_reps}`}
                  {isCardio && `План: ${exercise.target_sets} підходів`}
                  {isTime && `План: ${exercise.target_sets} підходів`}
                </Text>
              </View>

              {/* ДИНАМІЧНІ ЗАГОЛОВКИ ТАБЛИЦІ */}
              <View style={styles.rowLabels}>
                <Text style={styles.labelNum}>Підхід</Text>
                {isStrength && (
                  <>
                    <Text style={styles.labelInputSection}>Вага (кг)</Text>
                    <Text style={styles.labelInputSection}>Рази</Text>
                  </>
                )}
                {isBodyweight && (
                  <Text style={styles.labelInputSection}>Рази</Text>
                )}
                {isCardio && (
                  <>
                    <Text style={styles.labelInputSection}>Відстань (км)</Text>
                    <Text style={styles.labelInputSection}>Час (хв)</Text>
                  </>
                )}
                {isTime && (
                  <Text style={styles.labelInputSection}>Час (хв)</Text>
                )}
                <Text style={styles.labelDone}>Готово</Text>
              </View>
              
              {results[exercise.order_index] && results[exercise.order_index].sets.map((set, index) => {
                const isDone = !!set.completed_at; 
                
                return (
                  <View key={index} style={[styles.setRow, isDone && styles.setRowDone]}>
                    <View style={styles.setNumberCircle}>
                      <Text style={styles.setNumberText}>{index + 1}</Text>
                    </View>

                    {/* ДИНАМІЧНІ ПОЛЯ ВВОДУ */}
                    {isStrength && (
                      <>
                        {renderControlGroup(exercise.order_index, index, 'weight', 2.5, '-')}
                        {renderControlGroup(exercise.order_index, index, 'reps', 1, '-')}
                      </>
                    )}

                    {isBodyweight && (
                      <>
                        {renderControlGroup(exercise.order_index, index, 'reps', 1, '-')}
                      </>
                    )}

                    {isCardio && (
                      <>
                        {renderControlGroup(exercise.order_index, index, 'distance', 0.5, '-')}
                        {renderControlGroup(exercise.order_index, index, 'duration', 1, '-')}
                      </>
                    )}

                    {isTime && (
                      <>
                        {renderControlGroup(exercise.order_index, index, 'duration', 1, '-')}
                      </>
                    )}

                    {/* Галочка */}
                    <TouchableOpacity 
                      style={[styles.checkBtn, isDone && styles.checkBtnDone]} 
                      onPress={() => toggleSetCompletion(exercise.order_index, index)}
                    >
                      <Text style={[styles.checkBtnText, isDone && styles.checkBtnTextDone]}>
                        {isDone ? '✓' : ''}
                      </Text>
                    </TouchableOpacity>

                  </View>
                );
              })}

              {/* Кнопка додавання підходу (має бути тут, ОДИН раз) */}
              <TouchableOpacity onPress={() => addExtraSet(exercise.order_index)}>
                <Text style={styles.addSetText}>+ додати підхід</Text>
              </TouchableOpacity>

            </View>
          );
        })}
      </ScrollView>

      <View style={styles.buttonContainer}>
        <Button title="Завершити тренування" color="#2ecc71" onPress={finishWorkout} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginVertical: 15 },
  scroll: { flex: 1, paddingHorizontal: 10 },
  exerciseCard: { backgroundColor: 'white', padding: 12, borderRadius: 12, marginBottom: 15, elevation: 2 },
  exerciseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  exerciseName: { fontSize: 16, fontWeight: 'bold', flex: 1 },
  targetText: { fontSize: 14, color: '#7f8c8d' },
  
  // Вирівнювання колонок заголовків точно під інпути
  rowLabels: { flexDirection: 'row', marginBottom: 5, paddingHorizontal: 5, alignItems: 'center' },
  labelNum: { width: 35, fontSize: 11, color: '#95a5a6', textAlign: 'center' },
  labelInputSection: { flex: 1, fontSize: 11, color: '#95a5a6', textAlign: 'center' },
  labelDone: { width: 45, fontSize: 11, color: '#95a5a6', textAlign: 'center' },
  
  // Головний контейнер рядка підходу
  setRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', // Рівномірно розподіляємо елементи по ширині
    marginBottom: 8, 
    paddingVertical: 5, 
    borderRadius: 8 
  },
  setRowDone: { backgroundColor: '#e8f8f5' }, 
  
  setNumberCircle: { width: 25, height: 25, borderRadius: 12.5, backgroundColor: '#ecf0f1', justifyContent: 'center', alignItems: 'center', marginLeft: 5 },
  setNumberText: { fontWeight: 'bold', color: '#7f8c8d', fontSize: 12 },
  
  // ГРУПА КОНТРОЛЮ: Тепер вона займає пропорційну частину рядка і не тисне на сусідів
  controlGroup: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginHorizontal: 2
  },
  
  // КНОПКИ + та -
  adjustBtn: { 
    width: 26, 
    height: 35, 
    backgroundColor: '#f1f2f6', 
    justifyContent: 'center', 
    alignItems: 'center', 
    borderRadius: 6 
  },
  adjustBtnText: { fontSize: 16, color: '#2f3640', fontWeight: 'bold' },
  
  // ІНПУТ: Жорстко фіксуємо ширину і прибираємо всі відступи Android
  input: { 
    width: 42, 
    height: 35, 
    borderWidth: 1, 
    borderColor: '#e0e0e0', 
    borderRadius: 6, 
    textAlign: 'center', 
    fontSize: 14, 
    marginHorizontal: 2, 
    backgroundColor: '#fafafa',
    paddingVertical: 0,   // Важливо для Android: обнуляємо висоту каретки вводу
    paddingHorizontal: 0, // Важливо: текст не буде з'їжджати вбік
    includeFontPadding: false // Вимикає системні шрифтові відступи Android по вертикалі
  },
  
  // КНОПКА ГАЛОЧКИ
  checkBtn: { width: 35, height: 35, borderRadius: 8, backgroundColor: '#ecf0f1', justifyContent: 'center', alignItems: 'center', marginRight: 5, marginLeft: 5 },
  checkBtnDone: { backgroundColor: '#2ecc71' },
  checkBtnText: { fontSize: 16, fontWeight: 'bold', color: 'transparent' },
  checkBtnTextDone: { color: 'white' },
  
  addSetText: { textAlign: 'center', color: '#3498db', marginTop: 10, fontWeight: '600', paddingVertical: 10 },
  buttonContainer: { padding: 15, backgroundColor: 'white', borderTopWidth: 1, borderColor: '#eee' },
});