# commit_gen - генератор commit-повідомлень на локальній моделі

CLI-скрипт: бере `git diff --staged` (або diff з файлу) і генерує commit message у форматі [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) локальною моделлю через Ollama. Жодних хмарних API.

## Що встановити

1. [Ollama](https://ollama.com/download)
2. Python 3.10+
3. Пакет openai:
   ```
   pip install openai
   ```
4. Модель:
   ```
   ollama pull qwen3:4b-instruct-2507-q4_K_M
   ```

## Запуск

Ollama має бути запущена (застосунок у треї або `ollama serve`).

У будь-якому git-репозиторії:
```
git add .
python <шлях>/commit_gen.py
```

Або з файлом, де вже лежить готовий diff (вивід `git diff`):
```
git diff --staged > my.diff
python commit_gen.py my.diff
```

Скрипт стрімить відповідь і в кінці друкує готову команду `git commit -m "..."`.

## Параметри генерації

- **Модель** `qwen3:4b-instruct-2507-q4_K_M` - обрана в п. 1.3-1.5: 8/10 на тестових diff проти 3/10 у qwen3:1.7b.
- **temperature = 0** - для коміту не потрібна творчість, потрібна стабільна однакова відповідь на той самий diff.
- **max_tokens = 60** - коміт це один рядок (~10-20 токенів), ліміт з запасом і не дає моделі зациклитися.
- **Контекст 4096** - стандартний для Ollama (видно в `ollama ps`). Ollama мовчки обрізає довший промпт, тому скрипт сам відхиляє diff довший за 12000 символів (~3000 токенів).
- **Few-shot** - перед diff моделі передаються 4 приклади "diff -> коміт", бо з одними правилами 4B-модель плутала типи.

## Помилки, які обробляє скрипт

- Ollama не запущена
- модель не завантажена
- таймаут (60 с)
- порожній diff / не git-репозиторій
- завеликий diff
- відповідь не у форматі `type: description`

## Інші файли в теці

- `quality_prompts.md` - 10 тестових diff з очікуваними відповідями (п. 1.4-1.5)
- `run_quality.py` - проганяє ці diff через модель: `python run_quality.py <модель> <мітка> [nothink]`
- `quality_before.md`, `quality_after.md` - результати before/after