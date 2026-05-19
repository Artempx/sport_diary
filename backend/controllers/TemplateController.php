<?php

class TemplateController{
    private $model;

    public function __construct($templateModel){
        $this->model =$templateModel;
    }
    public function index($currentUserId){
        
        $data=$this->model->getAllForUser($currentUserId);
        header('Content-Type: application/json; charset=8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
    }

public function show($currentUserId, $id) {
        
        
        $data = $this->model->getExercisesForTemplate($id, $currentUserId);

        if(!empty($data)){
            header('Content-type: application/json; charset=utf-8');
            echo json_encode($data, JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(404);
            header('Content-type: application/json; charset=utf-8');
            echo json_encode(["message" => "Шаблон не знайдено"], JSON_UNESCAPED_UNICODE);
        }
    }
    public function store($currentUserId) {
        

        $data = json_decode(file_get_contents('php://input'),true);
        if (isset($data['name']) && isset($data['exercises']) && is_array($data['exercises'])){
            $newId =$this->model->create($currentUserId, $data['name'], $data["exercises"]);

            if($newId){
                http_response_code(201);
                echo json_encode(["message" => "Шаблон створено", "id" => $newId], JSON_UNESCAPED_UNICODE);
            } else {
                http_response_code(500);
                echo json_encode(["error" => "Помилка при збереженні шаблону"], JSON_UNESCAPED_UNICODE);
            }
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Некоректні дані"], JSON_UNESCAPED_UNICODE);
        }
    }

    public function update($currentUserId,$id) {
        
        $data = json_decode(file_get_contents('php://input'), true);

        if (isset($data['name']) && isset($data['exercises']) && is_array($data['exercises'])) {
            $success = $this->model->update($id, $currentUserId, $data['name'], $data['exercises']);
            if ($success) {
                echo json_encode(["message" => "Шаблон оновлено"], JSON_UNESCAPED_UNICODE);
            } else {
                http_response_code(500);
                echo json_encode(["error" => "Помилка при оновленні"], JSON_UNESCAPED_UNICODE);
            }
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Некоректні дані"], JSON_UNESCAPED_UNICODE);
        }
    }

    public function delete($currentUserId,$id) {
        
        $this->model->delete($id, $currentUserId);
        echo json_encode(["message" => "Шаблон видалено"], JSON_UNESCAPED_UNICODE);
    }
            
        
    
}
?>