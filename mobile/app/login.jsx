import { View, Text, TextInput, Button, StyleSheet, Alert, Platform } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = 'https://sportlog.alwaysdata.net/index.php'; 


  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  };

  const handleLogin = async () => {
    const trimmedEmail = email.trim(); 
    
    if (!trimmedEmail || !password) {
      Alert.alert('Помилка', 'Введіть логін та пароль');
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      Alert.alert('Помилка', 'Введіть коректну адресу електронної пошти');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const textResponse = await response.text();
      let data;
      
      try {
        data = JSON.parse(textResponse);
      } catch (e) {
        console.log("Відповідь сервера не є JSON:", textResponse);
        Alert.alert('Помилка входу', 'Невірна пошта або пароль');
        setLoading(false);
        return;
      }

      
      if (response.ok && data.token) {
        if (Platform.OS === 'web') {
          localStorage.setItem('userToken', data.token);
          
          localStorage.setItem('userName', data.user?.name || ''); 
        } else {
          await SecureStore.setItemAsync('userToken', data.token);
          await SecureStore.setItemAsync('userName', data.user?.name || '');
        }
        
        router.replace('/'); 
      } else {
        Alert.alert('Помилка входу', data.error || data.message || 'Невірні дані');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Помилка мережі', 'Не вдалося підключитися до сервера. Перевірте інтернет.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Щоденник Тренувань</Text>
      
      <TextInput 
        style={styles.input} 
        placeholder="Email" 
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      
      <TextInput 
        style={styles.input} 
        placeholder="Пароль" 
        value={password}
        onChangeText={setPassword}
        secureTextEntry 
      />
      
      <View style={styles.buttonContainer}>
        <Button 
          title={loading ? "Завантаження..." : "Увійти"} 
          onPress={handleLogin} 
          disabled={loading}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f0f2f5' },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 30 },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#ddd', fontSize: 16 },
  buttonContainer: { marginBottom: 20 },
});