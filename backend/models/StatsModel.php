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

        
        if (!empty($trackedExerciseIds)) {
            
            $placeholders = str_repeat('?,', count($trackedExerciseIds) - 1) . '?';
            $sqlNames = "SELECT id, name, type FROM exercises WHERE id IN ($placeholders)";
            $stmtNames = $this->db->prepare($sqlNames);
            $stmtNames->execute($trackedExerciseIds);
            $exercisesInfo = $stmtNames->fetchAll(PDO::FETCH_ASSOC);

            
            $sqlProgress = "
                SELECT 
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) THEN set_table.weight ELSE 0 END) as recent_max_weight,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) THEN set_table.reps ELSE 0 END) as recent_max_reps,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) THEN set_table.distance ELSE 0 END) as recent_max_distance,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) THEN set_table.duration_seconds ELSE 0 END) as recent_max_duration,
                    
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 28 DAY) AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                             THEN set_table.weight ELSE 0 END) as past_max_weight,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 28 DAY) AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                             THEN set_table.reps ELSE 0 END) as past_max_reps,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 28 DAY) AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                             THEN set_table.distance ELSE 0 END) as past_max_distance,
                    MAX(CASE WHEN w.ended_at >= DATE_SUB(CURDATE(), INTERVAL 28 DAY) AND w.ended_at < DATE_SUB(CURDATE(), INTERVAL 14 DAY) 
                             THEN set_table.duration_seconds ELSE 0 END) as past_max_duration
                             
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

                
                if ($ex['type'] === 'cardio') {
                    $recentMaxDist = (float)$progress['recent_max_distance'];
                    $pastMaxDist = (float)$progress['past_max_distance'];
                    
                    $recentMaxTime = round((int)$progress['recent_max_duration'] / 60, 1);
                    $pastMaxTime = round((int)$progress['past_max_duration'] / 60, 1);

                    $isNewRecord = ($pastMaxDist == 0 && $recentMaxDist > 0) || ($pastMaxTime == 0 && $recentMaxTime > 0);

                    $stats['tracked_exercises'][] = [
                        'id' => (int)$ex['id'],
                        'name' => $ex['name'],
                        'type' => $ex['type'],
                        'metric' => 'cardio', 
                        'recent_max_time' => $recentMaxTime,
                        'recent_max_dist' => $recentMaxDist,
                        'trend_time' => $isNewRecord ? 0 : ($recentMaxTime - $pastMaxTime),
                        'trend_dist' => $isNewRecord ? 0 : ($recentMaxDist - $pastMaxDist),
                        'is_new_record' => $isNewRecord
                    ];
                    continue; 
                } 
                
                elseif ($ex['type'] === 'time' || ((int)$progress['recent_max_reps'] == 0 && (int)$progress['recent_max_duration'] > 0)) {
                    $recentMax = round((int)$progress['recent_max_duration'] / 60, 1);
                    $pastMax = round((int)$progress['past_max_duration'] / 60, 1);
                    $metric = 'time'; 
                } 
                
                elseif ($ex['type'] === 'bodyweight') {
                    $recentMax = (int)$progress['recent_max_reps'];
                    $pastMax = (int)$progress['past_max_reps'];
                    $metric = 'reps'; 
                } 
                
                else {
                    $recentMax = (float)$progress['recent_max_weight'];
                    $pastMax = (float)$progress['past_max_weight'];
                    $metric = 'kg'; 
                }

                $isNewRecord = ($pastMax == 0 && $recentMax > 0);
                $trend = $recentMax - $pastMax;

                $stats['tracked_exercises'][] = [
                    'id' => (int)$ex['id'],
                    'name' => $ex['name'],
                    'type' => $ex['type'], 
                    'metric' => $metric, 
                    'recent_max' => $recentMax,
                    'past_max' => $pastMax,
                    'trend' => $isNewRecord ? 0 : $trend,
                    'is_new_record' => $isNewRecord
                ];
            }
        }

        
        $sqlHistory = "
            SELECT 
                DATE(w.ended_at) as date,
                e.name as exercise_name,
                e.type as exercise_type,
                set_table.reps,
                set_table.weight,
                set_table.distance,
                set_table.duration_seconds,
                we.id as workout_exercise_id
            FROM workouts w
            JOIN workout_schedule ws ON w.schedule_id = ws.id
            JOIN workout_exercises we ON we.workout_id = w.id
            JOIN exercises e ON we.exercise_id = e.id
            JOIN sets set_table ON set_table.workout_exercise_id = we.id
            WHERE ws.user_id = :uid AND w.ended_at IS NOT NULL
            ORDER BY w.ended_at DESC, we.id ASC, set_table.id ASC
            LIMIT 100
        ";
        
        $stmtHistory = $this->db->prepare($sqlHistory);
        $stmtHistory->execute(['uid' => $userId]);
        $historyRows = $stmtHistory->fetchAll(PDO::FETCH_ASSOC);

        $historyData = [];
        foreach ($historyRows as $row) {
            $weId = $row['workout_exercise_id'];
            
            if (!isset($historyData[$weId])) {
                $historyData[$weId] = [
                    'date' => $row['date'],
                    'exercise_name' => $row['exercise_name'],
                    'exercise_type' => $row['exercise_type'], 
                    'sets' => []
                ];
            }
            
            
            $historyData[$weId]['sets'][] = [
                'reps' => (int)$row['reps'],
                'weight' => (float)$row['weight'],
                'distance' => (float)$row['distance'],
                'duration_seconds' => (int)$row['duration_seconds']
            ];
        }

        $stats['history'] = array_slice(array_values($historyData), 0, 10);

        return $stats;
    }
}
?>