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

  const API_URL = 'http://192.168.0.111:8000/index.php'; 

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
        
        const sortedData = data.sort((a, b) => a.order_index - b.order_index);
        setExercises(sortedData);
        
        const initialState = {};
        sortedData.forEach(ex => {
          const setsCount = ex.target_sets || 3; 
          initialState[ex.order_index] = {
            exercise_id: ex.exercise_id,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps, 
            sets: Array.from({ length: setsCount }).map(() => ({ reps: '', weight: '' }))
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

  // Оновлюємо дані по orderIndex
  const handleInputChange = (orderIndex, setIndex, field, value) => {
    setResults(prev => {
      const updatedSets = [...prev[orderIndex].sets];
      updatedSets[setIndex][field] = value;
      return { 
        ...prev, 
        [orderIndex]: { ...prev[orderIndex], sets: updatedSets } 
      };
    });
  };

  const addExtraSet = (orderIndex) => {
    setResults(prev => ({
      ...prev,
      [orderIndex]: {
        ...prev[orderIndex],
        sets: [...prev[orderIndex].sets, { reps: '', weight: '' }]
      }
    }));
  };

  const finishWorkout = async () => {
    
    const payload = {
      template_id: parseInt(templateId),
      schedule_id: parseInt(scheduleId),
      name: workoutName,
      exercises: Object.keys(results).map(orderIndex => {
        const exerciseData = results[orderIndex];
        const completedSets = exerciseData.sets
          .map((set, index) => ({
            set_number: index + 1,
            reps: parseInt(set.reps) || 0,
            weight: parseFloat(set.weight) || 0
          }))
          .filter(set => set.reps > 0); 
        return {
          exercise_id: exerciseData.exercise_id,
          target_sets: exerciseData.target_sets,
          target_reps: exerciseData.target_reps,
          sets: completedSets 
        };
      }).filter(ex => ex.sets.length > 0)
    };

    
    const netState = await NetInfo.fetch(); 

    if (netState.isConnected) {
      try {
        const token = await getToken();
        const response = await fetch(`${API_URL}/workouts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          
          await SecureStore.setItemAsync(`done_plan_${scheduleId}`, 'true');
          router.replace({ pathname: '/', params: { finished: 'true' } });
          return;
        }
      } catch (error) {
        console.log("Сервер недоступний, хоча інтернет є. Зберігаємо локально...");
      }
    }

    
    try {
      
      const queueStr = await AsyncStorage.getItem('offlineWorkouts');
      const queue = queueStr ? JSON.parse(queueStr) : [];
      
      
      queue.push(payload);
      
      
      await AsyncStorage.setItem('offlineWorkouts', JSON.stringify(queue));
      
      
      await SecureStore.setItemAsync(`done_plan_${scheduleId}`, 'true');
      
      Alert.alert('Офлайн режим', 'Немає зв\'язку. Тренування збережено в пам\'ять і буде відправлено пізніше.');
      router.replace({ pathname: '/', params: { finished: 'true' } });
      
    } catch (e) {
      Alert.alert('Помилка', 'Не вдалося зберегти тренування навіть локально.');
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3498db" /></View>;
  if (exercises.length === 0) return <View style={styles.center}><Text>У цьому шаблоні немає вправ.</Text></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Тренування в процесі</Text>
      
      <ScrollView style={styles.scroll}>
        {exercises.map((exercise) => (
          
          <View key={exercise.order_index} style={styles.exerciseCard}>
            
            <View style={styles.exerciseHeader}>
              <Text style={styles.exerciseName}>{exercise.name}</Text>
              <Text style={styles.targetText}>План: {exercise.target_sets}x{exercise.target_reps}</Text>
            </View>

            <View style={styles.rowLabels}>
              <Text style={styles.labelNum}>Підхід</Text>
              <Text style={styles.labelInput}>Вага (кг)</Text>
              <Text style={styles.labelInput}>Рази</Text>
            </View>
            
            {results[exercise.order_index] && results[exercise.order_index].sets.map((set, index) => (
              <View key={index} style={styles.setRow}>
                <View style={styles.setNumberCircle}>
                  <Text style={styles.setNumberText}>{index + 1}</Text>
                </View>
                <TextInput 
                  style={styles.input} placeholder="-" keyboardType="numeric"
                  value={set.weight} onChangeText={(val) => handleInputChange(exercise.order_index, index, 'weight', val)}
                />
                <TextInput 
                  style={styles.input} placeholder="-" keyboardType="numeric"
                  value={set.reps} onChangeText={(val) => handleInputChange(exercise.order_index, index, 'reps', val)}
                />
              </View>
            ))}

            <TouchableOpacity onPress={() => addExtraSet(exercise.order_index)}>
              <Text style={styles.addSetText}>+ додати підхід</Text>
            </TouchableOpacity>

          </View>
        ))}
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
  scroll: { flex: 1, paddingHorizontal: 15 },
  exerciseCard: { backgroundColor: 'white', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 2 },
  exerciseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  exerciseName: { fontSize: 18, fontWeight: 'bold', flex: 1 },
  targetText: { fontSize: 14, color: '#7f8c8d' },
  rowLabels: { flexDirection: 'row', marginBottom: 10, paddingHorizontal: 5 },
  labelNum: { width: 50, fontSize: 12, color: '#95a5a6', textAlign: 'center' },
  labelInput: { flex: 1, fontSize: 12, color: '#95a5a6', textAlign: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  setNumberCircle: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#ecf0f1', justifyContent: 'center', alignItems: 'center', marginHorizontal: 10 },
  setNumberText: { fontWeight: 'bold', color: '#7f8c8d' },
  input: { flex: 1, height: 40, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, textAlign: 'center', fontSize: 16, marginHorizontal: 5, backgroundColor: '#fafafa' },
  addSetText: { textAlign: 'center', color: '#3498db', marginTop: 10, fontWeight: '600' },
  buttonContainer: { padding: 15, backgroundColor: 'white', borderTopWidth: 1, borderColor: '#eee' },
});