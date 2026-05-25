@echo off
set "PROJECT_ROOT=%~dp0"

echo ========================================================
echo        QUICK SETUP - CÀI ĐẶT TẤT CẢ DEPENDENCIES
echo ========================================================
echo Thư mục gốc: %PROJECT_ROOT%
echo.

echo [1/5] Khởi động Database (Postgres) và Storage (MinIO) bằng Docker...
cd /d "%PROJECT_ROOT%"
call docker-compose up -d
echo Đang chờ Database khởi động...
timeout /t 10 /nobreak
echo.

echo [2/5] Đang cài đặt dependencies và database cho BACKEND...
cd /d "%PROJECT_ROOT%backend"
call npm install
echo - Dang tao Prisma Client...
call npx prisma generate
echo - Dang dong bo Database...
call npx prisma db push
echo - Dang tao du lieu mau (Seed)...
call npm run seed
echo.

echo [3/5] Đang cài đặt dependencies cho FRONTEND - KHÁCH HÀNG...
cd /d "%PROJECT_ROOT%frontend\KhachHang"
call npm install
echo.

echo [4/5] Đang cài đặt dependencies cho FRONTEND - NHÂN VIÊN...
cd /d "%PROJECT_ROOT%frontend\NhanVien"
call npm install
echo.

echo [5/5] Đang cài đặt dependencies cho FRONTEND - QUẢN TRỊ...
cd /d "%PROJECT_ROOT%frontend\QuanTri"
call npm install
echo.

echo ========================================================
echo   HOÀN TẤT CÀI ĐẶT! BẠN CÓ THỂ CHẠY RUN-ALL-APPS.bat ĐỂ BẮT ĐẦU.
echo ========================================================
echo.
pause
