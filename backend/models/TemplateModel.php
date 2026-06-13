<?php

class TemplateModel
{
    private $db;
    
    public function __construct($db){
        $this->db=$db;
    }
    
    public function getAllForUser($userId){
        $sql="SELECT id, name FROM workout_templates WHERE user_id= :user_id";
        $stmt=$this->db->prepare($sql);
        $stmt->execute(['user_id' => $userId]);
        // Добавлено PDO::FETCH_ASSOC, чтобы убрать лишние числовые индексы (0, 1, 2)
        return $stmt->fetchAll(PDO::FETCH_ASSOC); 
    }

    public function create($userId, $name, $exercises){
        try{
            $this->db->beginTransaction();
            
            $sql= "INSERT INTO workout_templates (user_id, name) VALUES (:user_id, :name)";
            $stmt= $this->db->prepare($sql);
            $stmt->execute(['user_id' => $userId, 'name' =>$name]);

            $templateId = $this->db->lastInsertId();

            // ДОБАВЛЕНЫ target_distance и target_time
            $sqlEx= "INSERT INTO template_exercises
            (template_id, exercise_id, order_index, target_sets, target_reps, target_weight, target_distance, target_time)
            VALUES (:tid, :eid, :idx, :sets, :reps, :weight, :dist, :time)";
            
            $stmtEx = $this->db->prepare($sqlEx);

            foreach($exercises as $index =>$ex){
                $stmtEx->execute([
                    'tid' => $templateId, 
                    'eid' => $ex['exercise_id'],
                    'idx' => $index + 1, 
                    // Добавлено ?? null для защиты от ошибок, если поле не пришло
                    'sets'   => $ex['target_sets'] ?? null, 
                    'reps'   => $ex['target_reps'] ?? null, 
                    'weight' => $ex['target_weight'] ?? null,
                    'dist'   => $ex['target_distance'] ?? null,
                    'time'   => $ex['target_time'] ?? null
                ]);
            }

            $this->db->commit();
            return true;
            
        } catch (Exception $e) {
            $this->db->rollBack();
            return false;
        }
    }

    public function update($templateId, $userId, $name, $exercises) {
        try {
            $this->db->beginTransaction();
            
            $sql = "UPDATE workout_templates SET name = :name WHERE id = :id AND user_id =:user_id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['name' => $name, 'id' => $templateId, 'user_id' => $userId]);

            $delSql ="DELETE FROM template_exercises WHERE template_id = :tid";
            $delStmt = $this->db->prepare($delSql);
            $delStmt->execute(['tid' => $templateId]);

            // ДОБАВЛЕНЫ target_distance и target_time
            $sqlEx = "INSERT INTO template_exercises
            (template_id, exercise_id, order_index, target_sets, target_reps, target_weight, target_distance, target_time)
            VALUES (:tid, :eid, :idx, :sets, :reps, :weight, :dist, :time)";
            
            $stmtEx = $this->db->prepare($sqlEx);
            
            foreach($exercises as $index =>$ex){
                $stmtEx->execute([
                    'tid' => $templateId, 
                    'eid' => $ex['exercise_id'],
                    'idx' => $index + 1, 
                    'sets'   => $ex['target_sets'] ?? null, 
                    'reps'   => $ex['target_reps'] ?? null, 
                    'weight' => $ex['target_weight'] ?? null,
                    'dist'   => $ex['target_distance'] ?? null,
                    'time'   => $ex['target_time'] ?? null
                ]);
            }
            
            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollBack();
            return $e->getMessage();
        }
    }
    
    public function delete($templateId, $userId){
        $sql= "DELETE FROM workout_templates WHERE id = :id AND user_id = :user_id";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute(['id' => $templateId, 'user_id' => $userId]);
    }
    
    public function getExercisesForTemplate($templateId, $userId)
    {
        $sql="SELECT
            e.id as exercise_id,
            e.name, 
            wt.name as template_name, 
            e.type,
            te.target_sets,
            te.target_reps,
            te.target_weight,
            te.target_distance, 
            te.target_time,     
            te.order_index
        FROM template_exercises te
        JOIN exercises e ON te.exercise_id = e.id
        JOIN workout_templates wt ON te.template_id = wt.id
        WHERE te.template_id = :template_id
        AND wt.user_id = :user_id
        ORDER BY te.order_index ASC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'template_id' => $templateId,
            'user_id' => $userId
        ]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC); 
    }
}
?>