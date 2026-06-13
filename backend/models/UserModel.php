<?php

class UserModel {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    public function register($name, $email, $password) {
        
        
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new Exception("Невірний формат email адреси.");
        }

        
        $domain = substr(strrchr($email, "@"), 1);
        
        
        if (!checkdnsrr($domain, "MX")) {
            throw new Exception("Домен цієї email адреси не існує або не приймає листи.");
        }

        
        $stmt = $this->db->prepare("SELECT id FROM users WHERE email = :email");
        $stmt->execute(['email' => $email]);
        if ($stmt->fetch()) {
            throw new Exception("Цей email вже зареєстрований.");
        }

        
        $password_hash = password_hash($password, PASSWORD_DEFAULT);
        $sql = "INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :hash)";
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'name' => $name,
            'email' => $email,
            'hash' => $password_hash
        ]);
        
        return $this->db->lastInsertId();
    }

    public function findByEmail($email) {
        $stmt = $this->db->prepare("SELECT * FROM users WHERE email = :email");
        $stmt->execute(['email' => $email]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}
?>