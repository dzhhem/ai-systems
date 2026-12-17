# Генератор commit-повідомлень з diff на локальній моделі (Ollama).
# Запуск: див. README.md
#   python commit_gen.py            - бере staged-зміни (git diff --staged)
#   python commit_gen.py my.diff    - бере diff з файлу (git diff --staged > my.diff)

import re
import subprocess
import sys
import openai
from openai import OpenAI

MODEL = "qwen3:4b-instruct-2507-q4_K_M"
BASE_URL = "http://localhost:11434/v1"
TEMPERATURE = 0      # потрібна одна найімовірніша відповідь, без фантазії
MAX_TOKENS = 60      # коміт - один рядок, ліміт не дає моделі зациклитися
MAX_DIFF_CHARS = 12000  # ~3000 токенів, щоб влізти в контекст 4096

SYSTEM = """You are a git commit message generator. Read the diff and write ONE commit message
in Conventional Commits format: <type>: <short description>.
The message MUST start with one of these types:
- feat: new functionality or new behavior (e.g. a function now returns something new)
- fix: fixes a bug
- docs: changes only documentation (README, .md files)
- style: only formatting, no logic changes
- refactor: same behavior, code is only restructured
- test: adds or changes tests
- chore: dependencies, configs, deleting files
Description: imperative mood, lowercase, max 72 characters, no period at the end.
Output only the commit message, nothing else."""

# few-shot
EXAMPLES = [
    ("""--- a/scripts/old-build.sh
+++ /dev/null
@@ -1,2 +0,0 @@
-#!/bin/sh
-npm run build""", "chore: remove unused build script"),
    ("""--- a/docs/api.md
+++ b/docs/api.md
@@ -3,0 +4,2 @@
+## Errors
+All errors return JSON with a message field.""", "docs: describe error format in api docs"),
    ("""--- a/cli.py
+++ b/cli.py
@@ -5,2 +5,3 @@
 parser.add_argument("path")
+parser.add_argument("--verbose", action="store_true")""", "feat: add verbose flag to cli"),
    ("""--- a/utils.js
+++ b/utils.js
@@ -1,3 +1,3 @@
 function isAdult(age) {
-  if (age >= 18) { return true; } else { return false; }
+  return age >= 18;
 }""", "refactor: simplify isAdult return"),
]

FORMAT = re.compile(r"^(feat|fix|docs|style|refactor|test|chore): \S.{0,71}$")

def read_diff():
    if len(sys.argv) > 1:
        return open(sys.argv[1], encoding="utf-8").read()
    result = subprocess.run(["git", "diff", "--staged"], capture_output=True,
                            text=True, encoding="utf-8", errors="replace")
    if result.returncode != 0:
        sys.exit("Помилка: це не git-репозиторій. Передайте шлях до файлу з diff.")
    return result.stdout

diff = read_diff()
if not diff.strip():
    sys.exit("Diff порожній. Зробіть git add або передайте файл з diff.")
if len(diff) > MAX_DIFF_CHARS:
    sys.exit(f"Diff завеликий ({len(diff)} символів, максимум {MAX_DIFF_CHARS}). "
             "Розбийте зміни на кілька комітів.")

client = OpenAI(base_url=BASE_URL, api_key="local", timeout=60)
print("Генерую повідомлення...\n")

answer = ""
try:
    stream = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "system", "content": SYSTEM}]
                 + [m for d, a in EXAMPLES for m in ({"role": "user", "content": d},
                                                     {"role": "assistant", "content": a})]
                 + [{"role": "user", "content": diff}],
        temperature=TEMPERATURE,
        seed=1,
        max_tokens=MAX_TOKENS,
        stream=True,
    )
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            print(chunk.choices[0].delta.content, end="", flush=True)
            answer += chunk.choices[0].delta.content
except openai.APITimeoutError:
    sys.exit("Помилка: модель не відповіла за 60 с. Спробуйте менший diff.")
except openai.APIConnectionError:
    sys.exit("Помилка: Ollama не запущена. Запустіть її (ollama serve) і спробуйте ще раз.")
except openai.NotFoundError:
    sys.exit(f"Помилка: модель не знайдено. Виконайте: ollama pull {MODEL}")

print("\n")
answer = answer.strip()
if FORMAT.match(answer):
    print(f'Готово. Команда:\ngit commit -m "{answer}"')
else:
    print("Увага: відповідь не у форматі Conventional Commits, перевірте її вручну.")
