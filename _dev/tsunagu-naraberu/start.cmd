@echo off
rem Tsunarabe! local playtest. Starts the local server and opens the game.
rem Japanese:  http://127.0.0.1:8861/tsunagu-naraberu.html?lang=ja
rem English:   http://127.0.0.1:8861/tsunagu-naraberu.html?lang=en
rem Playgama mock (English): http://127.0.0.1:8861/tsunagu-naraberu.html?pgmock=1^&pglang=en
rem To play the first 5 minutes again from the start, open the page in a private window.
rem First screen: choose the hero (Hinata = Linkers, Rin = Liners).
rem Mouse only, keyboard only, a controller (Xbox / PlayStation) or touch all work.
start "Tsunarabe server" /min python "%~dp0serve.py" 8861
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8861/tsunagu-naraberu.html?lang=ja"
