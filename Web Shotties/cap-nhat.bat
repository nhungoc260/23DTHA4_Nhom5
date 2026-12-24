@echo off
rem Cap nhat mot lan: cai thu vien, cap nhat database, tao du lieu demo, commit va push. File nay khong chua mat khau.
cd /d "%~dp0"
if not exist ".env.local" goto noenv

echo.
echo [1/5] Cai thu vien...
call npm install
if errorlevel 1 goto fail
rem npm tren Windows co the tu sua package-lock.json, tra ve ban goc
git checkout -- package-lock.json
if errorlevel 1 goto fail

echo.
echo [2/5] Cap nhat cau truc database...
rem Phai chay TRUOC khi push, neu khong web moi se loi vi thieu cot trong database
call npm run db:push
if errorlevel 1 goto fail

echo.
echo [3/5] Tao tai khoan va du lieu demo...
call npm run db:demo
if errorlevel 1 goto fail

echo.
echo [3b/5] Nap concert that va khu vuc theo so do chinh thuc...
call npm run db:ticketbox
if errorlevel 1 goto fail

echo.
echo [4/5] Chuan bi commit...
git add -A
if errorlevel 1 goto fail
git diff --cached --name-only | findstr /v /i /l /c:".env.example" | findstr /i /l /c:".env" /c:"bien-vercel"
if not errorlevel 1 goto secret
git diff --cached --quiet
if not errorlevel 1 goto push

echo.
echo Cac file se duoc commit:
git --no-pager diff --cached --name-status
echo.
set "OK="
set /p OK=Go y roi Enter de commit va push: 
if /i not "%OK%"=="y" goto cancel
git commit -m "Cap nhat SHOTTIES"
if errorlevel 1 goto fail

:push
echo.
echo [5/5] Day len GitHub...
git push
if errorlevel 1 goto fail
echo.
echo XONG. Cho Vercel deploy den khi Ready, roi mo web va bam F5.
goto end

:noenv
echo LOI: khong thay file .env.local. Hay dat file cap-nhat.bat trong thu muc du an.
goto end
:secret
git reset -q
echo.
echo DUNG LAI: file o tren co the chua mat khau, chua commit gi ca. Chup ten file gui de kiem tra.
goto end
:cancel
git reset -q
echo Da huy commit. Du lieu demo van da duoc tao.
goto end
:fail
echo.
echo CO LOI o buoc tren. Script da dung. Chup man hinh gui de kiem tra, nho che mat khau.
:end
echo.
pause
