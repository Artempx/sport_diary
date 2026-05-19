<?php

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class AuthMiddleware {

    public static function checkToken($secretKey) {
        $authHeader = '';

        
        if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $authHeader = trim($_SERVER['HTTP_AUTHORIZATION']);
        } elseif (isset($_SERVER['Authorization'])) {
            $authHeader = trim($_SERVER['Authorization']);
        } elseif (function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            $headers = array_combine(array_map('ucwords', array_keys($headers)), array_values($headers));
            if (isset($headers['Authorization'])) {
                $authHeader = trim($headers['Authorization']);
            }
        }

        
        if (preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
            $token = $matches[1];
            try {
                $decoded = JWT::decode($token, new Key($secretKey, 'HS256'));
                return $decoded->user_id;
            } catch (Exception $e) {
                http_response_code(401);
                
                echo json_encode(["error" => "Недійсний токен"], JSON_UNESCAPED_UNICODE);
                exit();
            }
        }

        http_response_code(401);
        echo json_encode(["error" => "Токен авторизації не знайдено"], JSON_UNESCAPED_UNICODE);
        exit();
    }
}
?>