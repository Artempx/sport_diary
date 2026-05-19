<?php

class ScheduleModel{

    private $db;

    public function __construct($db){
        $this->db=$db;

    }

    public function getSchedule($userId, $startDate, $endDate){
        $sql = "SELECT 
                    ws.id,
                    ws.planned_date as date, 
                    wt.name as name,
                    ws.template_id,
                    w.id as workout_id,
                    CASE 
                        WHEN w.id IS NOT NULL THEN 'completed'
                        WHEN ws.planned_date < CURDATE() THEN 'missed'
                        ELSE 'planned'
                    END as status
                FROM workout_schedule ws
                LEFT JOIN workout_templates wt ON ws.template_id = wt.id
                LEFT JOIN workouts w ON w.schedule_id = ws.id
                WHERE ws.user_id = :uid 
                  AND ws.planned_date >= :start_date 
                  AND ws.planned_date <= :end_date
                ORDER BY ws.planned_date ASC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'uid' => $userId,
            'start_date' => $startDate,
            'end_date' => $endDate
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC); 
    }

    public function create($userId,$templateId,$plannedDate){
        $sql="INSERT INTO workout_schedule (user_id,template_Id,planned_date)
        VALUES (:uid, :tid, :date)";
        $stmt=$this->db->prepare($sql);
        $stmt->execute([
            ':uid' => $userId,
            'tid' => $templateId,
            'date' => $plannedDate
        ]);
        return $this->db->lastInsertId();
    }

    public function delete($id, $userId) {
        $sql = "DELETE FROM workout_schedule WHERE id = :id AND user_id = :uid";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute(['id' => $id, 'uid' => $userId]);
    }
    public function update($id, $userId, $templateId) {

        $sql = "UPDATE workout_schedule 
                SET template_id = :tid 
                WHERE id = :id AND user_id = :uid";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            'tid' => $templateId,
            'id'  => $id,
            'uid' => $userId
        ]);
    }
}

?>