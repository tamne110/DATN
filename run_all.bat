
@echo off
set "PROJECT_ROOT=%~dp0"

echo ========================================================
echo        AUTO-STARTING ALL APPLICATIONS (LOCAL)
echo ========================================================
echo Project Root: %PROJECT_ROOT%
echo.

echo Launching BACKEND...
start cmd /k "title BACKEND && echo ============================== && echo       [ BACKEND API ] && echo ============================== && echo. && cd /d "%PROJECT_ROOT%backend" && npm run dev"

echo Launching FRONTEND - KHACH HANG...
start cmd /k "title FRONTEND-KHACH_HANG && echo ============================== && echo  [ FRONTEND - KHACH HANG ] && echo ============================== && echo. && cd /d "%PROJECT_ROOT%frontend\KhachHang" && npm run dev"

echo Launching FRONTEND - QUAN TRI...
start cmd /k "title FRONTEND-QUAN_TRI && echo ============================== && echo   [ FRONTEND - QUAN TRI ] && echo ============================== && echo. && cd /d "%PROJECT_ROOT%frontend\QuanTri" && npm run dev"

echo Launching FRONTEND - NHAN VIEN...
start cmd /k "title FRONTEND-NHAN_VIEN && echo ============================== && echo   [ FRONTEND - NHAN VIEN ] && echo ============================== && echo. && cd /d "%PROJECT_ROOT%frontend\NhanVien" && npm run dev"

echo.
echo ========================================================
echo   ALL APPS ARE STARTING IN SEPARATE WINDOWS...
echo ========================================================
echo.
pause
