<?php

class ScheduleController {

    private $model;

    public function __construct($scheduleModel) {
        $this->model = $scheduleModel;
    }

    public function index($currentUserId) {
        
        $startDate = $_GET['start'] ?? date('Y-m-01'); 
        $endDate = $_GET['end'] ?? date('Y-m-t');      

        $schedule = $this->model->getSchedule($currentUserId, $startDate, $endDate);
        
        http_response_code(200);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($schedule, JSON_UNESCAPED_UNICODE);
    }

    public function store($currentUserId) {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if(isset($data['planned_date'])) {
            $templateId = $data['template_id'] ?? null;
            $id = $this->model->create($currentUserId, $templateId, $data['planned_date']);

            http_response_code(201);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode([ 
                "message" => "Тренування заплановано",
                "id" => $id
            ], JSON_UNESCAPED_UNICODE);

        } else {
            http_response_code(400);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Не вказана дата (planned_date)"], JSON_UNESCAPED_UNICODE);
        }
    }

    public function destroy($id, $currentUserId) {
        $success = $this->model->delete($id, $currentUserId);
        
        if ($success) {
            http_response_code(200);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["message" => "Планування видалено"], JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(500); 
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Помилка при видаленні (можливо запис не знайдено)"], JSON_UNESCAPED_UNICODE);
        }
    }
   public function update($id, $currentUserId) {
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (isset($data['template_id'])) {
        $success = $this->model->update($id, $currentUserId, $data['template_id']);
        
        header('Content-Type: application/json; charset=utf-8');
        if ($success) {
            http_response_code(200);
            
            echo json_encode(["message" => "План змінено"], JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Запис не знайдено"], JSON_UNESCAPED_UNICODE);
        }
    } else {
        http_response_code(400);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(["error" => "Не вказано template_id"], JSON_UNESCAPED_UNICODE);
    }
}
}
?>