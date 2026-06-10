<?php 

class ExerciseController 
{
    private $model;
    
    public function __construct($exerciseModel) {
        $this->model = $exerciseModel;
    }

    public function index($currentUserId)
    {
        $data = $this->model->getAllForUser($currentUserId);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
    }

    public function store($currentUserId)
    {
        $json = file_get_contents('php://input');
        $data = json_decode($json, true);

        if(isset($data['name']) && isset($data['type'])){
            $description = $data['description'] ?? '';
            
            
            $tags = isset($data['tags']) && is_array($data['tags']) ? $data['tags'] : [];

            
            $newId = $this->model->createCustom($currentUserId, $data['name'], $description, $data['type'], $tags);
            
            http_response_code(201);
            header('Content-Type: application/json; charset=utf-8'); 
            echo json_encode([
                "message" => "Вправа успішно створена",
                "id" => $newId
            ], JSON_UNESCAPED_UNICODE);

        } else {
            http_response_code(400);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Вправу не створено (немає name або type)"], JSON_UNESCAPED_UNICODE);
        }
    }

    public function update($currentUserId, $id) 
    {
        $json = file_get_contents('php://input');
        $data = json_decode($json, true);

        if(isset($data['name']) && isset($data['type'])) {
            $description = $data['description'] ?? '';

            $tags = isset($data['tags']) && is_array($data['tags']) ? $data['tags'] : [];
            
            $success = $this->model->update($id, $currentUserId, $data['name'], $description, $data['type'], $tags);
            
            if ($success) {
                http_response_code(200);
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(["message" => "Вправа успішно оновлена"], JSON_UNESCAPED_UNICODE);
            } else {
                http_response_code(500);
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(["error" => "Помилка при оновленні вправи"], JSON_UNESCAPED_UNICODE);
            }
        } else {
            http_response_code(400);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Невірні дані для оновлення"], JSON_UNESCAPED_UNICODE);
        }
    }

    public function delete($currentUserId, $id) 
    {
        $success = $this->model->delete($id, $currentUserId);
        
        if ($success) {
            http_response_code(200);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["message" => "Вправа успішно видалена"], JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Помилка при видаленні вправи"], JSON_UNESCAPED_UNICODE);
        }
    }
}
?>