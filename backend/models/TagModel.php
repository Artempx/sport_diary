<?php

class TagModel {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    
    public function getAll($userId) {
        $sql = "SELECT id, name 
                FROM tags 
                WHERE user_id IS NULL OR user_id = :uid 
                ORDER BY name ASC"; 
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['uid' => $userId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    
    public function create($userId, $name) {
        $sql = "INSERT INTO tags (user_id, name) VALUES (:uid, :name)";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'uid' => $userId,
            'name' => $name
        ]);
        return $this->db->lastInsertId();
    }

    public function delete($id, $userId) {
        
        $sql = "DELETE FROM tags WHERE id = :id AND user_id = :uid";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'id' => $id,
            'uid' => $userId
        ]);
        
        
        return $stmt->rowCount() > 0;
    }
}

?>