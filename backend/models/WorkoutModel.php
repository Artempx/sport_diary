<?php

class WorkoutModel {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function saveWorkout($userId, $data) {
        try {
            $this->db->beginTransaction();

            $schedId = $data['schedule_id'] ?? null;

            if ($schedId === null && isset($data['template_id'])) {
                $sqlSched = "INSERT INTO workout_schedule (user_id, template_id, planned_date) 
                             VALUES (:uid, :tid, :date)";
                $stmtSched = $this->db->prepare($sqlSched);
                $stmtSched->execute([
                    'uid' => $userId,
                    'tid' => $data['template_id'],
                    'date' => date('Y-m-d') 
                ]);
                
                $schedId = $this->db->lastInsertId();
            }
            
            $sqlW = "INSERT INTO workouts (user_id, schedule_id, name, started_at, ended_at, notes) 
                     VALUES (:uid, :sched_id, :name, :start, :end, :notes)";
            $stmtW = $this->db->prepare($sqlW);
            
            $stmtW->execute([
                'uid' => $userId,
                'sched_id' => $schedId, 
                'name' => $data['name'] ?? 'Спонтанне тренування',
                'start' => $data['started_at'] ?? date('Y-m-d H:i:s'),
                'end' => $data['ended_at'] ?? null,
                'notes' => $data['notes'] ?? null
            ]);
            
            $workoutId = $this->db->lastInsertId();

            $sqlEx = "INSERT INTO workout_exercises (workout_id, exercise_id, order_index, target_sets, target_reps, target_weight, target_distance, target_time) 
                      VALUES (:wid, :eid, :idx, :t_sets, :t_reps, :t_weight, :t_dist, :t_time)";
            $stmtEx = $this->db->prepare($sqlEx);

            $sqlSet = "INSERT INTO sets (workout_exercise_id, set_number, weight, reps, duration_seconds, distance, is_warmup, completed_at) 
                       VALUES (:we_id, :s_num, :weight, :reps, :dur, :dist, :warmup, :comp_at)";
            $stmtSet = $this->db->prepare($sqlSet);

            if (isset($data['exercises']) && is_array($data['exercises'])) {
                foreach ($data['exercises'] as $exIndex => $ex) {
                    
                    $stmtEx->execute([
                        'wid' => $workoutId,
                        'eid' => $ex['exercise_id'],
                        'idx' => $exIndex + 1,
                        't_sets' => $ex['target_sets'] ?? null,
                        't_reps' => $ex['target_reps'] ?? null,
                        't_weight' => $ex['target_weight'] ?? null,
                        't_dist' => $ex['target_distance'] ?? null,
                        't_time' => $ex['target_time'] ?? null
                    ]);
                    
                    $workoutExerciseId = $this->db->lastInsertId();

                    if (isset($ex['sets']) && is_array($ex['sets'])) {
                        foreach ($ex['sets'] as $set) {
                            $stmtSet->execute([
                                'we_id' => $workoutExerciseId,
                                's_num' => $set['set_number'],
                                'weight' => $set['weight'] ?? null,
                                'reps' => $set['reps'] ?? null,
                                'dur' => $set['duration_seconds'] ?? null, 
                                'dist' => $set['distance'] ?? null,
                                'warmup' => $set['is_warmup'] ?? 0, 
                                'comp_at' => $set['completed_at'] ?? date('Y-m-d H:i:s')
                            ]);
                        }
                    }
                }
            }

            $this->db->commit();
            return $workoutId;

        } catch (Exception $e) {
            $this->db->rollBack();
            return $e->getMessage(); 
        }
    }

    public function getAllForUser($userId){
        $sql="SELECT id, schedule_id, name, started_at, ended_at
        FROM workouts
        WHERE user_id =:uid ORDER BY started_at DESC";
        $stmt=$this->db->prepare($sql);
        $stmt->execute([
            'uid' => $userId
        ]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getById($userId, $workoutId){

        $sqlWorkout="SELECT id,schedule_id,name,started_at,ended_at,notes
        FROM workouts WHERE id = :id AND user_id =:uid";
        $stmtWorkout=$this->db->prepare($sqlWorkout);
        $stmtWorkout->execute(['id' => $workoutId, 'uid' => $userId]);
        $workout = $stmtWorkout->fetch(PDO::FETCH_ASSOC);
        
        if(!$workout) {
            return null;
        }

        
        $sqlExercises = "SELECT 
        we.id as workout_exercise_id, 
        we.exercise_id, 
        e.name as exercise_name, 
        e.type as exercise_type,
        we.target_sets, 
        we.target_reps,
        we.target_weight,
        we.target_distance,
        we.target_time
        FROM workout_exercises we
        JOIN exercises e ON we.exercise_id = e.id
        WHERE we.workout_id = :wid
        ORDER BY we.order_index ASC";
        
        $stmtEx=$this->db->prepare($sqlExercises);
        $stmtEx->execute(['wid' => $workoutId]);
        $exercises = $stmtEx->fetchAll(PDO::FETCH_ASSOC);
        
        $sqlSets= "SELECT id as set_id, set_number, weight, reps, duration_seconds, distance, is_warmup, completed_at
        FROM sets 
        WHERE workout_exercise_id = :we_id
        ORDER BY set_number ASC";
        $stmtSets= $this->db->prepare($sqlSets);
        
        foreach($exercises as $key =>$ex){
            $stmtSets->execute(['we_id'=>$ex['workout_exercise_id']]);
            $sets=$stmtSets->fetchAll(PDO::FETCH_ASSOC);
            $exercises[$key]['sets']=$sets;
        }
        
        $workout['exercises']=$exercises;

        return $workout;
    }
}
?>