<?php

class StatsController {
    private $model;

    public function __construct($statsModel) {
        $this->model = $statsModel;
    }

    public function index($currentUserId) {
        try {
            
            $trackedParam = $_GET['tracked'] ?? '';
            
            
            $trackedExercises = [];
            if (!empty($trackedParam)) {
                $trackedExercises = array_map('intval', explode(',', $trackedParam));
            }

            
            $data = $this->model->getDashboardStats($currentUserId, $trackedExercises);
            
            http_response_code(200);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode($data, JSON_UNESCAPED_UNICODE);
            
        } catch (Exception $e) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Помилка завантаження статистики: " . $e->getMessage()], JSON_UNESCAPED_UNICODE);
        }
    }

    
}
?>