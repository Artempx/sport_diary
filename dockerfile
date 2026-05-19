FROM php:8.2-apache

# Устанавливаем драйверы для работы PDO с MySQL
RUN docker-php-ext-install pdo pdo_mysql

# Включаем mod_rewrite (пригодится позже для красивых URL в роутере)
RUN a2enmod rewrite