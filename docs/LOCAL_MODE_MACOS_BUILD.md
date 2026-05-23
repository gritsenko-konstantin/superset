# Сборка Superset Desktop для локального использования (macOS)

Гайд по сборке десктопного приложения из исходников на macOS для работы без облака.

## Предпосылки

| Инструмент | Версия | Установка |
|---|---|---|
| **Bun** | 1.3.11 | `curl -fsSL https://bun.sh/install \| bash` |
| **Xcode Command Line Tools** | — | `xcode-select --install` |
| **Git** | — | входит в Xcode CLT |
| **Python 3** | — | для нативных модулей (node-pty) |

## 1. Клонирование

```bash
git clone https://github.com/gritsenko-konstantin/superset.git
cd superset
git checkout feat/desktop-local-mode
```

## 2. Установка зависимостей

```bash
bun install
```

Нативные модули (node-pty, better-sqlite3) соберутся автоматически через `postinstall`.

Если нативные модули не собрались:
```bash
cd apps/desktop && bun run install:deps && cd ../..
```

## 3. Сборка приложения

Два варианта:

### Вариант A: Dev-режим (быстрый запуск)

```bash
SKIP_ENV_VALIDATION=1 bun run dev:desktop
```

Запускает Electron с горячей перезагрузкой. Авторизация пропускается через `SKIP_ENV_VALIDATION`. **Но** это dev-режим — медленнее, с dev-инструментами, без упаковки в .app.

### Вариант B: Production-сборка (полноценный .app)

```bash
bun run build
```

Эта команда (`turbo build --filter=@superset/desktop`) делает:
1. `clean:dev` — очищает кэш
2. `generate:icons` — генерирует иконки
3. `compile:app` — собирает main/preload/renderer через electron-vite
4. `bundle:cli` + `copy:native-modules` + `validate:native-runtime` — нативные модули
5. `electron-builder --publish never` — упаковывает в `.app` / `.dmg`

Результат появится в `apps/desktop/release/`.

> **Примечание:** `notarize: true` в конфиге electron-builder. Для локальной сборки без Apple Developer сертификата установите:
> ```bash
> export CSC_IDENTITY_AUTO_DISCOVERY=false
> ```
> Это уже есть в скрипте `build`.

## 4. Запуск собранного приложения

```bash
open apps/desktop/release/mac-arm64/Superset.app
# или для Intel:
# open apps/desktop/release/mac/Superset.app
```

## 5. Локальный режим

На экране авторизации нажмите **«Continue without account»**.

Это создаёт файл `~/.superset/local-mode` — приложение запомнит выбор и больше не попросит авторизацию.

### Что работает без облака

| Функция | Статус |
|---|---|
| Терминалы | ✅ |
| Редактор кода / File viewer | ✅ |
| File Explorer | ✅ |
| Git (commit, push, branch, merge) | ✅ |
| Diff Viewer | ✅ |
| Локальные модели (если настроены) | ⚠️ |
| Поиск по файлам | ✅ |

### Что НЕ работает без облака

| Функция | Причина |
|---|---|
| AI-чат (облачные модели) | Требует API-ключ через облако |
| Tasks (задачи) | Electric sync → облако |
| Automations | API мутации → облако |
| Интеграции (Linear, GitHub Issues) | API-прокси → облако |
| Remote access (relay) | WebSocket-туннель → облако |
| Уведомления (real-time) | Streams → облако |
| Биллинг/планы | Electric sync → облако |

## 6. Настройка локальных AI-моделей (опционально)

Чтобы AI-чат работал без облака, нужно настроить локальный провайдер (Ollama, LM Studio и т.д.):

1. Запустите Ollama: `ollama serve`
2. Скачайте модель: `ollama pull codellama:7b`
3. В приложении: Settings → Models → настройте подключение к локальному провайдеру

## 7. Отключение локального режима

Если захотите подключить аккаунт:

1. Settings → Account → Sign out
2. Файл `~/.superset/local-mode` будет удалён
3. На следующем запуске появится экран авторизации

## Устранение неполадок

### node-pty не собирается

```bash
cd apps/desktop
bun run install:deps
```

Убедитесь что Xcode CLT установлены: `xcode-select -p`

### Приложение не запускается

Проверьте логи:
```bash
# Dev-режим — логи в терминале
SKIP_ENV_VALIDATION=1 bun run dev:desktop

# Production — логи в системе
log show --predicate 'processImagePath contains "Superset"' --last 5m
```

### Ошибка «Cloud host-service not available in local mode»

Это нормально — в логах появляется когда приложение пытается обратиться к облачному host-service. В локальном режиме это ожидаемо.
