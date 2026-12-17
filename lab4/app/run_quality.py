import re
import sys
from openai import OpenAI

MODEL = sys.argv[1]
LABEL = sys.argv[2]  # before / after
EXTRA = {"reasoning_effort": "none"} if len(sys.argv) > 3 else {}

SYSTEM = """You are a git commit message generator. Read the diff and write ONE commit message
in Conventional Commits format: <type>: <short description>.
Allowed types: feat, fix, docs, style, refactor, test, chore.
Description: imperative mood, lowercase, max 72 characters, no period at the end.
Output only the commit message, nothing else."""

client = OpenAI(base_url="http://localhost:11434/v1", api_key="local")

# беремо всі diff-блоки з файлу з промптами
text = open("quality_prompts.md", encoding="utf-8").read()
diffs = re.findall(r"```diff\r?\n(.*?)```", text, re.S)

lines = [f"# Якість: {MODEL} ({LABEL})\n"]
for i, diff in enumerate(diffs, 1):
    resp = client.chat.completions.create(
        model=MODEL,
        messages=[{"role": "system", "content": SYSTEM},
                  {"role": "user", "content": diff}],
        temperature=0,
        seed=1,
        max_tokens=60,
        **EXTRA,
    )
    answer = resp.choices[0].message.content.strip()
    print(f"{i}. {answer}")
    lines.append(f"{i}. `{answer}`")

open(f"quality_{LABEL}.md", "w", encoding="utf-8").write("\n".join(lines) + "\n")
