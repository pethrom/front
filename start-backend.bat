@echo off
chcp 65001
cd yixiback
call mvnw spring-boot:run -Dspring-boot.run.profiles=development
