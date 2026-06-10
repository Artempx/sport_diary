<?php

class ExerciseModel {
    private $db;
    public function __construct($pdo)
    {
        $this->db =$pdo;

    }

    public function getAllForUser($userId){
        $sql = "SELECT 
                    e.*, 
                    GROUP_CONCAT(CONCAT(t.id, '::', t.name) SEPARATOR '||') as tags_data
                FROM exercises e
                LEFT JOIN exercise_tags et ON e.id = et.exercise_id
                LEFT JOIN tags t ON et.tag_id = t.id
                WHERE e.deleted_at IS NULL 
                  AND (e.user_id IS NULL OR e.user_id = :user_id)
                GROUP BY e.id";
                
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['user_id' => $userId]);
        $exercises = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($exercises as &$ex) {
            $ex['tags'] = [];
            
            if (!empty($ex['tags_data'])) {
                $tagsArray = explode('||', $ex['tags_data']); 
                
                foreach ($tagsArray as $tagItem) {
                    list($tagId, $tagName) = explode('::', $tagItem); 
                    $ex['tags'][] = [
                        'id' => (int)$tagId,
                        'name' => $tagName
                    ];
                }
            }
            unset($ex['tags_data']); 
        }
        
        return $exercises;
    }


    public function createCustom($userId, $name, $description, $type, $tags = []) {
        
    
        $this->db->beginTransaction(); 
        
        try {
            
            $sql = "INSERT INTO exercises (user_id, name, description, type)
                    VALUES (:user_id, :name, :description, :type)";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                'user_id' => $userId,
                'name' => $name,
                'description' => $description,
                'type' => $type,
            ]);
            
            
            $exerciseId = $this->db->lastInsertId();

            
            if (!empty($tags)) {
                $tagSql = "INSERT INTO exercise_tags (exercise_id, tag_id) VALUES (:eid, :tid)";
                $tagStmt = $this->db->prepare($tagSql);
                
                foreach ($tags as $tagId) {
                    $tagStmt->execute([
                        'eid' => $exerciseId, 
                        'tid' => $tagId
                    ]);
                }
            }

            
            $this->db->commit(); 
            return $exerciseId;

        } catch (Exception $e) {
            
            $this->db->rollBack(); 
            throw $e; 
        }
    }


public function update($id, $user_id, $name, $description, $type, $tags = []) {
        
        $this->db->beginTransaction();

        try {
            
            $sql = "UPDATE exercises 
                    SET name = :name, description = :description, type = :type 
                    WHERE id = :id AND user_id = :user_id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([
                'id' => $id,
                'user_id' => $user_id,
                'name' => $name,
                'description' => $description,
                'type' => $type
            ]);

            $delSql = "DELETE FROM exercise_tags WHERE exercise_id = :eid";
            $delStmt = $this->db->prepare($delSql);
            $delStmt->execute(['eid' => $id]);

            
            if (!empty($tags)) {
                $tagSql = "INSERT INTO exercise_tags (exercise_id, tag_id) VALUES (:eid, :tid)";
                $tagStmt = $this->db->prepare($tagSql);
                
                foreach ($tags as $tagId) {
                    $tagStmt->execute([
                        'eid' => $id, 
                        'tid' => $tagId
                    ]);
                }
            }

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollBack();
            throw $e;
        }
    }
    public function delete($id, $userId)
    {

    $sql = "UPDATE exercises SET deleted_at = NOW()
    WHERE id = :id AND user_id =:user_id";
    
    $stmt = $this->db->prepare($sql);
    return $stmt->execute(['id' => $id,
    'user_id' => $userId]);
    }
}
?>