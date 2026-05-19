<?php

class ExerciseModel {
    private $db;
    public function __construct($pdo)
    {
        $this->db =$pdo;

    }

    public function getAllForUser($userId){
        $sql= "SELECT * FROM exercises WHERE deleted_at IS NULL AND (user_id IS NULL or user_id =:user_id)";;
        $stmt = $this->db->prepare($sql);

        $stmt->execute(['user_id' => $userId]);
        return $stmt->fetchAll();
    }

    public function createCustom($userId,$name,$description,$type){
        $sql="INSERT INTO exercises (user_id, name, description, type)
        VALUES (:user_id, :name, :description, :type)";
        $stmt=$this->db->prepare($sql);
        $stmt->execute([
        'user_id' => $userId,
        'name' => $name,
        'description' => $description,
        'type' => $type,
        ]);
        return $this->db->lastInsertId();
    }

    public function update($id, $user_id, $name, $description, $type){

        $sql = "UPDATE exercises 
        SET name = :name , description = :description, type = :type 
        where id =:id AND user_id =:user_id ";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute(['id' => $id,
        'user_id' => $user_id,
        'name' => $name,
        'description' => $description,
        'type' => $type]);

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