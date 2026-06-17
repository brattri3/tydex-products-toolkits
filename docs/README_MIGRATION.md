# Инструкция по миграции проекта на новый ПК (GitHub + PyCharm)

Этот документ поможет вам быстро развернуть **TYDEX Polarization Toolkit** на чистой Windows 11.

## Шаг 1: Автоматическая установка и обновление окружения
На новом ПК (или для обновления уже установленного ПО) откройте **PowerShell от имени Администратора** и запустите скрипт из папки проекта:

```powershell
Set-ExecutionPolicy RemoteSigned -Scope Process
.\scripts\setup_env.ps1
```

Скрипт автоматически проверит версии установленного ПО (Git, Python 3.12, Node.js LTS, PyCharm, GitHub CLI, C++ Build Tools) и предложит обновить их до последних версий, если это необходимо.

## Шаг 2: Клонирование репозитория (если еще не сделано)
Откройте терминал и авторизуйтесь в GitHub:
```powershell
gh auth login
```
### Подсказка по авторизации (GitHub Code):
После запуска `gh auth login` терминал попросит вас выбрать способ авторизации. Выберите **GitHub.com** -> **HTTPS** -> **Yes** -> **Login with a web browser**.
1. В терминале появится **8-значный код** (например, `ABCD-1234`).
2. Нажмите **Enter** (откроется браузер) или перейдите по ссылке [github.com/login/device](https://github.com/login/device).
3. **Введите код из терминала** в открывшееся окно браузера. 
4. Нажмите **Continue** и **Authorize github**.
5. Вернитесь в терминал — авторизация завершена.
Затем клонируйте проект:
```powershell
gh repo clone <ваше_имя_пользователя>/<имя_репозитория>
```

### Решение проблем с подключением (Connection Error):
Если при выполнении `gh repo clone` вы видите ошибку `error connecting to api.github.com`:
1. **Проверьте VPN**: Если вы в регионе с ограничениями доступа, включите VPN.
2. **Альтернативный способ (через Git)**:
   ```powershell
   git clone https://github.com/brattri3/tydex-polarization-toolkit.git
   ```
3. **Проверьте DNS**: Попробуйте перезагрузить роутер или сменить DNS на 8.8.8.8.

## Шаг 3: Настройка в PyCharm
1. Откройте PyCharm и выберите **Open**, укажите папку проекта.
2. PyCharm предложит создать виртуальное окружение (Virtualenv) автоматически, так как увидит `pyproject.toml`. Согласитесь.
3. Если не предложил:
   - Идите в `File -> Settings -> Project -> Python Interpreter`.
   - Нажмите `Add Interpreter -> Add Local Interpreter`.
   - Выберите `Environment: New`, тип `Virtualenv`, база — Python 3.11.
4. Откройте **Terminal** внутри PyCharm (внизу) и установите зависимости проекта:
   ```powershell
   pip install -e ".[dev]"
   ```

## Шаг 4: Настройка Frontend
В том же терминале PyCharm установите Node-пакеты:
```powershell
npm install
```

## Шаг 5: Запуск
Для запуска всей системы используйте:
```powershell
npm run dev
```

---
**PyCharm Pro Tip:** В PyCharm можно создать конфигурацию запуска (Run Configuration) для команды `npm run dev`, чтобы запускать проект одной кнопкой "Play" на верхней панели.
