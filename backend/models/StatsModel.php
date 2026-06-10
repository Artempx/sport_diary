<?php

class StatsModel {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function getDashboardStats($userId, $trackedExerciseIds = []) {
        $stats = [
            'general' => [],
            'tracked_exercises' => []
        ];

        // 1. ОБЩАЯ СТАТИСТИКА
        $sqlGeneral = "
            SELECT 
                (SELECT COUNT(*) 
                 FROM workouts w 
                 JOIN workout_schedule ws ON w.schedule_id = ws.id 
                 WHERE ws.user_id = :uid AND w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as workouts_this_week,
                 
                (SELECT COUNT(*) 
                 FROM workouts w 
                 JOIN workout_schedule ws ON w.schedule_id = ws.id 
                 WHERE ws.user_id = :uid AND w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                 AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 7 DAY)) as workouts_last_week
        ";
        $stmt = $this->db->prepare($sqlGeneral);
        $stmt->execute(['uid' => $userId]);
        $stats['general'] = $stmt->fetch(PDO::FETCH_ASSOC);
        $stats['general']['workouts_this_week'] = (int)$stats['general']['workouts_this_week'];
        $stats['general']['workouts_last_week'] = (int)$stats['general']['workouts_last_week'];

        // 2. ОТСЛЕЖИВАЕМЫЕ УПРАЖНЕНИЯ (МАКСИМУМЫ)
        if (!empty($trackedExerciseIds)) {
            
            // Получаем информацию об упражнениях (чтобы знать их тип)
            $placeholders = str_repeat('?,', count($trackedExerciseIds) - 1) . '?';
            $sqlNames = "SELECT id, name, type FROM exercises WHERE id IN ($placeholders)";
            $stmtNames = $this->db->prepare($sqlNames);
            $stmtNames->execute($trackedExerciseIds);
            $exercisesInfo = $stmtNames->fetchAll(PDO::FETCH_ASSOC);

            // Ищем МАКСИМАЛЬНЫЙ ВЕС и МАКСИМАЛЬНЫЕ ПОВТОРЕНИЯ
            $sqlProgress = "
                SELECT 
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) THEN set_table.weight ELSE 0 END) as recent_max_weight,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) THEN set_table.reps ELSE 0 END) as recent_max_reps,
                    
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 28 DAY) 
                             AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                             THEN set_table.weight ELSE 0 END) as past_max_weight,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 28 DAY) 
                             AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                             THEN set_table.reps ELSE 0 END) as past_max_reps
                             
                FROM sets set_table
                JOIN workout_exercises we ON set_table.workout_exercise_id = we.id
                JOIN workouts w ON we.workout_id = w.id
                JOIN workout_schedule ws ON w.schedule_id = ws.id
                WHERE ws.user_id = :uid AND we.exercise_id = :eid
            ";
            $stmtProgress = $this->db->prepare($sqlProgress);

            foreach ($exercisesInfo as $ex) {
                $stmtProgress->execute([
                    'uid' => $userId,
                    'eid' => $ex['id']
                ]);
                $progress = $stmtProgress->fetch(PDO::FETCH_ASSOC);

                // Если это упражнение со своим весом - смотрим на повторения, иначе на вес
                $isBodyweight = ($ex['type'] === 'bodyweight' || $ex['type'] === 'cardio');

                if ($isBodyweight) {
                    $recentMax = (int)$progress['recent_max_reps'];
                    $pastMax = (int)$progress['past_max_reps'];
                    $metric = 'reps';
                } else {
                    $recentMax = (float)$progress['recent_max_weight'];
                    $pastMax = (float)$progress['past_max_weight'];
                    $metric = 'kg';
                }

                // Логика нового рекорда (если раньше не было тренировок)
                $isNewRecord = ($pastMax == 0 && $recentMax > 0);
                $trend = $recentMax - $pastMax;

                $stats['tracked_exercises'][] = [
                    'id' => (int)$ex['id'],
                    'name' => $ex['name'],
                    'metric' => $metric,
                    'recent_max' => $recentMax,
                    'past_max' => $pastMax,
                    'trend' => $isNewRecord ? 0 : $trend,
                    'is_new_record' => $isNewRecord
                ];
            }
        }

        return $stats;
    }
}
?>