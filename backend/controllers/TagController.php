<?php

class TagController {
    private $model;

    public function __construct($tagModel) {
        $this->model = $tagModel;
    }

    
    public function index($currentUserId) {
        $tags = $this->model->getAll($currentUserId);
        
        http_response_code(200);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($tags, JSON_UNESCAPED_UNICODE);
    }

    
    public function store($currentUserId) {
        $data = json_decode(file_get_contents('php://input'), true);

        
        if (!empty($data['name'])) {
        
            $tagName = trim($data['name']); 
            
            $newId = $this->model->create($currentUserId, $tagName);

            http_response_code(201);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode([
                "message" => "Тег успішно створено",
                "id" => $newId,
                "name" => $tagName
            ], JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(400);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Назва тегу не може бути порожньою"], JSON_UNESCAPED_UNICODE);
        }
    }
    public function destroy($currentUserId, $id) {
        $success = $this->model->delete($id, $currentUserId);
        
        if ($success) {
            http_response_code(200);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["message" => "Тег успішно видалено"], JSON_UNESCAPED_UNICODE);
        } else {
            
            http_response_code(403); 
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Помилка: тег не знайдено або у вас немає прав на його видалення"], JSON_UNESCAPED_UNICODE);
        }
    }
}
?>