<?php

use Firebase\JWT\JWT;

class AuthController{
    private $model;
    private $secretKey;

    public function __construct($userModel, $secretKey){
        $this->model = $userModel;
        $this->secretKey = $secretKey;
    }

    public function register(){
        $data = json_decode(file_get_contents('php://input'), true);
        
        if(empty($data['name']) || empty($data['email']) || empty($data['password'])) {
            http_response_code(400);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Заповніть всі поля"], JSON_UNESCAPED_UNICODE);
            return;
        }

        
        try {
            $userId = $this->model->register($data['name'], $data['email'], $data['password']);

            http_response_code(201);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode([
                "message" => "Реєстрація успішна",
                "user_id" => $userId
            ], JSON_UNESCAPED_UNICODE);

        } catch (Exception $e) {
            
            http_response_code(400); 
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
        }
    }

    public function login() {
        $json = file_get_contents('php://input');
        $data = json_decode($json, true);

        if (empty($data['email']) || empty($data['password'])) {
            http_response_code(400);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Введіть email та пароль"], JSON_UNESCAPED_UNICODE);
            return;
        }

        $user = $this->model->findByEmail($data['email']);

        if ($user && password_verify($data['password'], $user['password_hash'])) {
            
            $payload = [
                "iss" => "sports-diary-api",    
                "iat" => time(),               
                "exp" => time() + (86400 * 30), 
                "user_id" => $user['id']        
            ];

            $jwt = JWT::encode($payload, $this->secretKey, 'HS256');

            http_response_code(200);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode([
                "message" => "Успішний вхід",
                "token" => $jwt,    
                "user" => [
                    "id" => $user['id'],
                    "name" => $user['name'] 
                ]
            ], JSON_UNESCAPED_UNICODE);

        } else {
            http_response_code(401); 
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(["error" => "Невірний email або пароль"], JSON_UNESCAPED_UNICODE);
        }
    }
}
?>