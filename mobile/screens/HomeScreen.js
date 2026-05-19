import { View, Text, Button, StyleSheet } from 'react-native';

export default function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Сегодня: День ног</Text>
      <Button 
        title="Начать тренировку" 
        onPress={() => navigation.navigate('Workout')} 
      />
      <Button 
        title="Выбрать другой шаблон" 
        color="gray"
        onPress={() => alert('Тут будет список шаблонов')} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
});