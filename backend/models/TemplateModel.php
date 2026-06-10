<?php

Class TemplateModel
{
private $db;
public function __construct($db){
    $this->db=$db;
}
public function getAllForUser($userId){
    $sql="SELECT id, name FROM workout_templates WHERE user_id= :user_id";
    $stmt=$this->db->prepare($sql);
    $stmt->execute(['user_id' => $userId]);
    return $stmt->fetchALL();
}

public function create($userId, $name, $exercises){

try{
    $this->db->beginTransaction();
    $sql= "INSERT INTO workout_templates (user_id, name) VALUES (:user_id, :name)";
    $stmt= $this->db->prepare($sql);
    $stmt->execute(['user_id' => $userId, 'name' =>$name]);

    $templateId = $this->db->lastInsertId();

    $sqlEx= "INSERT INTO template_exercises
    (template_id, exercise_id, order_index, target_sets, target_reps, target_weight)
    VALUES (:tid, :eid, :idx, :sets, :reps, :weight)";
    $stmtEx = $this->db->prepare($sqlEx);

    foreach($exercises as $index =>$ex){
        $stmtEx->execute([
            'tid' =>$templateId, 'eid' => $ex['exercise_id'],
            'idx' => $index +1, 'sets' => $ex['target_sets'], 'reps' => $ex['target_reps'], 'weight' => $ex['target_weight']]);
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

        $sqlEx = "INSERT INTO template_exercises
        (template_id, exercise_id, order_index, target_sets, target_reps,target_weight)
        VALUES (:tid, :eid, :idx, :sets, :reps, :weight)";
        $stmtEx = $this->db->prepare($sqlEx);
        foreach($exercises as $index =>$ex){
            $stmtEx->execute(['tid' => $templateId, 'eid' => $ex['exercise_id'],
            'idx' => $index +1, 'sets' => $ex['target_sets'], 'reps' =>$ex['target_reps'], 'weight' =>$ex['target_weight']]);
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