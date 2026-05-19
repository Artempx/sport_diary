<?php

class UserModel{
    private $db;

    public function __construct($db){

        $this->db=$db;

    }

    public function register($name, $email, $password){

    $stmt= $this->db->prepare("SELECT id from users WHERE email = :email");
    $stmt->execute(['email' =>$email]);
    if($stmt->fetch()){
        return false;
    }
    $password_hash= password_hash($password, PASSWORD_DEFAULT);
    $sql="INSERT INTO USERS (name,email,password_hash) VALUES (:name,:email,:hash)";
    $stmt=$this->db->prepare($sql);
    $stmt->execute(['name' =>$name,
    'email' => $email,
    'hash'=> $password_hash]);
    return $this->db->lastInsertId();
    }

    public function findByEmail($email){
        $stmt=$this->db->prepare("SELECT * FROM USERS WHERE email = :email");
        $stmt->execute(['email' => $email]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}
?>