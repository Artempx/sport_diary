import { View, Text, Button, StyleSheet, ActivityIndicator, Platform, Alert, ScrollView, RefreshControl, Modal, FlatList, TouchableOpacity } from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useState, useCallback, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HomeScreen() {
  const router = useRouter();
  const { finished } = useLocalSearchParams();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState('');
  const [todayWorkout, setTodayWorkout] = useState(null);
  
  // --- НОВІ СТЕЙТИ ДЛЯ ШАБЛОНІВ ---
  const [templates, setTemplates] = useState([]); 
  const [modalVisible, setModalVisible] = useState(false);

  const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 

  const getToken = async () => {
    if (Platform.OS === 'web') return localStorage.getItem('userToken');
    return await SecureStore.getItemAsync('userToken');
  };

  const getName = async () => {
    if (Platform.OS === 'web') return localStorage.getItem('userName');
    return await SecureStore.getItemAsync('userName');
  };

  // Слухач зміни статусу інтернету + фонова синхронізація
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        syncOfflineWorkouts();
      }
    });
    return () => unsubscribe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      checkAuthAndFetchData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await checkAuthAndFetchData();
    setRefreshing(false);
  };

  // ОНОВЛЕНА ФУНКЦІЯ: тепер вона тягне і розклад, і список всіх шаблонів
  const checkAuthAndFetchData = async () => {
    if (!refreshing) setLoading(true); 
    
    try {
      const token = await getToken();
      if (!token) {
        router.replace('/login');
        return;
      }

      const name = await getName();
      if (name) setUserName(name);

      const netState = await NetInfo.fetch();
      
      // 1. ЗАВАНТАЖЕННЯ ШАБЛОНІВ
      if (netState.isConnected) {
        // Якщо є інтернет - качаємо з бази і кешуємо
        try {
          const tplResponse = await fetch(`${API_URL}/templates`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (tplResponse.ok) {
            const tplData = await tplResponse.json();
            setTemplates(tplData);
            await AsyncStorage.setItem('cachedTemplates', JSON.stringify(tplData));
          }
        } catch (e) {
          console.log("Не вдалося оновити шаблони, використовуємо кеш");
          await loadTemplatesFromCache();
        }
      } else {
        // Якщо офлайн - беремо з кешу
        await loadTemplatesFromCache();
      }

      // 2. ЗАВАНТАЖЕННЯ РОЗКЛАДУ (як було раніше)
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

      if (netState.isConnected) {
        const response = await fetch(`${API_URL}/schedule?start=${today}&end=${today}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            const workout = data[0];
            let isLocallyDone = false;
            if (Platform.OS !== 'web') {
               const stored = await SecureStore.getItemAsync(`done_plan_${workout.id}`);
               isLocallyDone = stored === 'true';
            }
            if (workout.status === 'planned' && !isLocallyDone) {
              setTodayWorkout(workout); 
            } else {
              setTodayWorkout(null); 
            }
          } else {
            setTodayWorkout(null);
          }
        }
      } else {
        // В офлайні ми не знаємо, що там в розкладі на сервері. 
        // Тому просто дозволяємо юзеру вибрати шаблон вручну.
        setTodayWorkout(null);
      }

    } catch (e) {
      console.error("Ошибка:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadTemplatesFromCache = async () => {
    const cachedStr = await AsyncStorage.getItem('cachedTemplates');
    if (cachedStr) {
      setTemplates(JSON.parse(cachedStr));
    }
  };

  // --- ФУНКЦІЇ ДЛЯ ОФЛАЙН СИНХРОНІЗАЦІЇ (з попереднього кроку) ---
  const syncOfflineWorkouts = async () => {
    try {
      const queueStr = await AsyncStorage.getItem('offlineWorkouts');
      if (!queueStr) return;
      const queue = JSON.parse(queueStr);
      if (queue.length === 0) return;
      const token = await getToken();
      if (!token) return;

      const remainingQueue = []; 
      let successCount = 0;

      for (const payload of queue) {
        try {
          const response = await fetch(`${API_URL}/workouts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
          });
          if (response.ok) successCount++;
          else remainingQueue.push(payload);
        } catch (e) {
          remainingQueue.push(payload);
        }
      }
      await AsyncStorage.setItem('offlineWorkouts', JSON.stringify(remainingQueue));
      if (successCount > 0) Alert.alert('Синхронізація', `Успішно відправлено ${successCount} тренувань з офлайну на сервер!`);
    } catch (e) { console.error("Помилка синхронізації:", e); }
  };

  const logout = async () => {
    if (Platform.OS === 'web') {
      localStorage.removeItem('userToken');
      localStorage.removeItem('userName');
    } else {
      await SecureStore.deleteItemAsync('userToken');
      await SecureStore.deleteItemAsync('userName');
    }
    router.replace('/login');
  };

  // Функція для ручного запуску обраного шаблону
  const startManualWorkout = (selectedTemplate) => {
    setModalVisible(false);
    router.push({ 
      pathname: '/workout', 
      params: { 
        templateId: selectedTemplate.id,
        workoutName: selectedTemplate.name, 
        scheduleId: todayWorkout ? todayWorkout.id : null // Якщо плану не було, передаємо null!
      } 
    });
  };

  if (loading) return <View style={styles.centerContainer}><ActivityIndicator size="large" color="#3498db" /></View>;
  if (finished === 'true') {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.title}>Красава! 🦾</Text>
        <Text style={{ fontSize: 16, marginBottom: 20 }}>Тренування на сьогодні завершено.</Text>
        <Button title="Повернутися" onPress={() => router.replace('/')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <Text style={styles.greeting}>Привіт, {userName ? userName : 'Спортсмен'}!</Text>
      
      {todayWorkout ? (
        <View style={styles.workoutCard}>
          <Text style={styles.title}>Сьогодні: {todayWorkout.name || 'Тренування'}</Text>
          <Button 
            title="Почати за планом" 
            onPress={() => {
              router.push({ 
                pathname: '/workout', 
                params: { templateId: todayWorkout.template_id, workoutName: todayWorkout.name, scheduleId: todayWorkout.id } 
              });
            }} 
          />
          <View style={{ marginTop: 10 }}>
            <Button title="Змінити шаблон" color="gray" onPress={() => setModalVisible(true)} />
          </View>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.title}>На сьогодні нічого немає</Text>
          <Button title="Вибрати шаблон" onPress={() => setModalVisible(true)} />
        </View>
      )}

      {/* --- МОДАЛЬНЕ ВІКНО ВИБОРУ ШАБЛОНУ --- */}
      <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Виберіть тренування</Text>
            
            {templates.length > 0 ? (
              <FlatList
                data={templates}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.templateItem} onPress={() => startManualWorkout(item)}>
                    <Text style={styles.templateName}>{item.name}</Text>
                  </TouchableOpacity>
                )}
              />
            ) : (
              <Text style={{textAlign: 'center', marginVertical: 20}}>Немає доступних шаблонів.</Text>
            )}

            <Button title="Закрити" color="#e74c3c" onPress={() => setModalVisible(false)} />
          </View>
        </View>
      </Modal>

      <View style={styles.logoutBtn}>
         <Button title="Вийти" color="#e74c3c" onPress={logout} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f2f5' },
  scrollContent: { flexGrow: 1, padding: 20, paddingTop: 50 }, 
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5' },
  greeting: { fontSize: 18, color: '#7f8c8d', marginBottom: 20, textAlign: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  workoutCard: { backgroundColor: 'white', padding: 20, borderRadius: 15, elevation: 3, marginBottom: 20 },
  emptyCard: { backgroundColor: 'white', padding: 30, borderRadius: 15, alignItems: 'center', marginBottom: 20, elevation: 1 },
  logoutBtn: { marginTop: 'auto', marginBottom: 20 },
  
  // Стилі для модального вікна
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: 'white', borderRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 15 },
  templateItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  templateName: { fontSize: 18, color: '#2c3e50' }
});