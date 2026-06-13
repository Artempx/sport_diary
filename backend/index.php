<?php
ob_end_clean(); // очищаем буфер если есть
header('Content-Type: text/plain');
echo "test";
die();
header("Access-Control-Allow-Origin: *"); 
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, Accept");
header("Access-Control-Allow-Headers: Content-Type, Authorization, Accept, Origin, X-Requested-With, Cache-Control");
// Ловим "запрос-разведчик" и сразу отвечаем успехом
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}
require_once 'vendor/autoload.php';


$env = parse_ini_file('.env');

$host=$env['DB_HOST'];

$dbname=$env['DB_NAME'];

$user=$env['DB_USER'];

$pass=$env['DB_PASS'];

$jwtSecret = $env['JWT_SECRET'];

try {
$dbh = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $user, $pass,[PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
PDO::ATTR_DEFAULT_FETCH_MODE =>PDO::FETCH_ASSOC]);

} catch (PDOException $e){

    die("Помилка: " . $e->getMessage()); 
}
require_once 'routes/api.php';

?>
