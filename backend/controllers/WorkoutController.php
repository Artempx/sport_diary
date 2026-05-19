<?php

class WorkoutController {
    private $model;

    public function __construct($workoutModel) {
        $this->model = $workoutModel;
    }

    public function store($currentUserId) {
        
        
        $json = file_get_contents('php://input');
        $data = json_decode($json, true);

        
        if ($data && isset($data['exercises']) && is_array($data['exercises'])) {
            
            
            $result = $this->model->saveWorkout($currentUserId, $data);
            
            if (is_numeric($result)) {
                http_response_code(201);
                echo json_encode([
                    "message" => "Тренування успішно збережено!", 
                    "workout_id" => $result
                ], JSON_UNESCAPED_UNICODE);
            } else {
                http_response_code(500);
                echo json_encode([
                    "error" => "Помилка при збереженні", 
                    "db_error" => $result
                ], JSON_UNESCAPED_UNICODE);
            }
            
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Некоректний формат даних"], JSON_UNESCAPED_UNICODE);
        }
    }
    public function index($currentUserId) {
        
        $workouts = $this->model->getAllForUser($currentUserId);
        
        http_response_code(200);
        echo json_encode($workouts, JSON_UNESCAPED_UNICODE);
    }

    public function show($id,$currentUserId) {
        
        $workout = $this->model->getById($currentUserId, $id);

        if ($workout) {
            http_response_code(200);
            echo json_encode($workout, JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Тренування не знайдено"], JSON_UNESCAPED_UNICODE);
        }
    }
}
?>