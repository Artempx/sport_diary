<?php

require_once 'models/ExerciseModel.php';
require_once 'controllers/ExerciseController.php';
require_once 'models/TemplateModel.php';
require_once 'controllers/TemplateController.php';
require_once 'models/WorkoutModel.php';
require_once 'controllers/WorkoutController.php';
require_once 'models/ScheduleModel.php';
require_once 'controllers/ScheduleController.php';
require_once 'models/UserModel.php';
require_once 'controllers/AuthController.php';
require_once 'middlewares/AuthMiddleware.php';

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri = str_replace('/index.php', '', $uri);
$method = $_SERVER['REQUEST_METHOD'];

$model = new ExerciseModel($dbh);
$exerciseController = new ExerciseController($model);
$templateModel = new TemplateModel($dbh);
$templateController = new TemplateController($templateModel);
$workoutModel = new WorkoutModel($dbh);
$workoutController = new WorkoutController($workoutModel);
$scheduleModel = new ScheduleModel($dbh);
$scheduleController = new ScheduleController($scheduleModel);
$userModel = new UserModel($dbh);
$authController = new AuthController($userModel, $jwtSecret);

if ($uri === '/register' && $method === 'POST') {
    $authController->register();
    exit();
}
if($uri === '/login' && $method === 'POST') {
    $authController->login();
    exit();
}
$currentUserId = AuthMiddleware::checkToken($jwtSecret);
if($uri === '/exercises'){
    if ($method === 'GET') $exerciseController->index($currentUserId);
    elseif ($method === 'POST') $exerciseController->store($currentUserId);
}
elseif (preg_match('/^\/exercises\/(\d+)$/',$uri,$matches)){
    $id =$matches[1];
    if($method ==='PUT') $exerciseController->update($currentUserId,$id);
    elseif ($method === 'DELETE') $exerciseController->delete($currentUserId,$id);
}

elseif ($uri === '/templates') {
    if($method === 'GET') $templateController->index($currentUserId);
    elseif($method === 'POST') $templateController->store($currentUserId);

}
elseif(preg_match('/^\/templates\/(\d+)$/', $uri, $matches)) {
    $id = $matches[1];
    if($method ==='GET') $templateController->show($currentUserId,$id);
    elseif ($method === 'PUT') $templateController->update($currentUserId,$id);
    elseif ($method === 'DELETE') $templateController->delete($currentUserId,$id);
}

elseif (strpos($uri, '/workouts') === 0) {
    
    $parts = explode('/', trim($uri, '/'));
    $workoutId = isset($parts[1]) ? (int)$parts[1] : null;

    if ($method === 'GET') {
        if ($workoutId) {
            
            $workoutController->show($workoutId, $currentUserId);
        } else {
            
            $workoutController->index($currentUserId);
        }
    } elseif ($method === 'POST') {
        $workoutController->store($currentUserId);
    }

}
elseif (strpos($uri, '/schedule') === 0) {
    $parts = explode('/', trim($uri, '/'));
    $scheduleId = isset($parts[1]) ? (int)$parts[1] : null;

    if ($method === 'GET') {
        $scheduleController->index($currentUserId);
    } elseif ($method === 'POST') {
        $scheduleController->store($currentUserId);
    } elseif ($method === 'DELETE' && $scheduleId) {
        $scheduleController->destroy($scheduleId, $currentUserId);
    } elseif ($method === 'PUT' && $scheduleId) {
        $scheduleController->update($scheduleId, $currentUserId);
    }
}

else{
    http_response_code(404);
    echo json_encode(["error" => "Маршрут не знайдено"]);
    
}
?>