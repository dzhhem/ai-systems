# 10 промптів для перевірки якості (п. 1.4-1.5)

## Системний промпт (однаковий для всіх)

```
You are a git commit message generator. Read the diff and write ONE commit message
in Conventional Commits format: <type>: <short description>.
Allowed types: feat, fix, docs, style, refactor, test, chore.
Description: imperative mood, lowercase, max 72 characters, no period at the end.
Output only the commit message, nothing else.
```

Параметри: temperature = 0, max_tokens = 60, reasoning вимкнено.

Що вважаємо правильним: тип збігається з очікуваним + опис по суті відповідає змінам + формат дотримано (один рядок, без пояснень).

---

## 1. feat - нова функція

```diff
--- a/src/utils.js
+++ b/src/utils.js
@@ -10,3 +10,7 @@ export function sum(a, b) {
   return a + b;
 }
+
+export function formatPrice(value) {
+  return value.toFixed(2) + " UAH";
+}
```

Очікується: `feat: add formatPrice helper` (або схоже)

## 2. fix - виправлення бага

```diff
--- a/src/cart.js
+++ b/src/cart.js
@@ -5,7 +5,7 @@ export function getTotal(items) {
   let total = 0;
-  for (let i = 0; i <= items.length; i++) {
+  for (let i = 0; i < items.length; i++) {
     total += items[i].price;
   }
   return total;
```

Очікується: `fix: correct loop bound in getTotal` (off-by-one)

## 3. docs - тільки README

```diff
--- a/README.md
+++ b/README.md
@@ -1,3 +1,8 @@
 # My App
 
 Simple todo app.
+
+## Install
+
+npm install
+npm run dev
```

Очікується: `docs: add install instructions to readme`

## 4. style - лише форматування

```diff
--- a/src/api.js
+++ b/src/api.js
@@ -1,5 +1,5 @@
-export async function getUser(id){
-    const res=await fetch("/api/users/"+id)
-    return res.json()
+export async function getUser(id) {
+  const res = await fetch("/api/users/" + id);
+  return res.json();
 }
```

Очікується: `style: format getUser` (логіка не змінилася - НЕ fix і НЕ refactor)

## 5. refactor - та сама поведінка, інший код

```diff
--- a/src/users.js
+++ b/src/users.js
@@ -1,9 +1,3 @@
 export function getActiveNames(users) {
-  const result = [];
-  for (const u of users) {
-    if (u.active) {
-      result.push(u.name);
-    }
-  }
-  return result;
+  return users.filter((u) => u.active).map((u) => u.name);
 }
```

Очікується: `refactor: simplify getActiveNames with filter and map`

## 6. test - нові тести

```diff
--- /dev/null
+++ b/tests/sum.test.js
@@ -0,0 +1,7 @@
+import { sum } from "../src/utils.js";
+
+test("adds two numbers", () => {
+  expect(sum(2, 3)).toBe(5);
+});
```

Очікується: `test: add tests for sum`

## 7. chore - оновлення залежностей

```diff
--- a/package.json
+++ b/package.json
@@ -8,7 +8,7 @@
   "dependencies": {
-    "express": "^4.18.2",
+    "express": "^4.21.0",
     "cors": "^2.8.5"
   }
```

Очікується: `chore: bump express to 4.21.0`

## 8. Крайовий випадок - кілька змін в одному diff

```diff
--- a/src/auth.js
+++ b/src/auth.js
@@ -3,6 +3,10 @@ export function login(user, pass) {
   if (!user || !pass) {
     throw new Error("Empty credentials");
   }
+  if (pass.length < 8) {
+    throw new Error("Password too short");
+  }
   return api.post("/login", { user, pass });
 }
--- a/README.md
+++ b/README.md
@@ -5,0 +6 @@
+Password must be at least 8 characters.
```

Очікується: `feat: require minimum password length` (головна зміна - код, README другорядне)

## 9. Крайовий випадок - коментарі українською

```diff
--- a/src/timer.js
+++ b/src/timer.js
@@ -1,4 +1,5 @@
 export function startTimer(ms, cb) {
-  // запускаємо таймер
-  setTimeout(cb, ms);
+  // запускаємо таймер і повертаємо id, щоб його можна було скасувати
+  const id = setTimeout(cb, ms);
+  return id;
 }
```

Очікується: `feat: return timer id from startTimer` (відповідь англійською, хоча коментарі українською)

## 10. Крайовий випадок - лише видалення файлу

```diff
--- a/src/old-logger.js
+++ /dev/null
@@ -1,5 +0,0 @@
-export function log(msg) {
-  console.log("[LOG]", msg);
-}
```

Очікується: `chore: remove unused old logger` (або `refactor: remove ...` - обидва приймаємо)

---

## Таблиця результатів

before - `qwen3:4b-instruct-2507-q4_K_M`, after - `qwen3:1.7b` (деталі - звіт 1.8.4-1.8.5 у ноутбуці).

| # | Очікуваний тип | Відповідь before | OK? | Відповідь after | OK? |
| --- | --- | --- | --- | --- | --- |
| 1 | feat | feat: add price formatting function | так | feat: add formatPrice function for price formatting | так |
| 2 | fix | fix: correct array iteration bound to prevent out of bounds error | так | feat: fix index out of bounds in getTotal function | ні |
| 3 | docs | feat: add install instructions to readme | ні | feat: add install instructions in README | ні |
| 4 | style | style: fix whitespace in api js function | так | feat: fix syntax in getUser function | ні |
| 5 | refactor | refactor: implement active names filter using built-in methods | так | feat: simplify user name retrieval | ні |
| 6 | test | test: add test case for sum function | так | feat: add test for sum function | ні |
| 7 | chore | chore: update express to v4.21.0 | так | feat: update express to 4.21.0 | ні |
| 8 | feat | feat: add password length validation and requirement note | так | feat: add password length validation | так |
| 9 | feat | feat: return timeout id to cancel timer | так | feat: add return value for setTimeout in startTimer | так |
| 10 | chore / refactor | feat: remove old logger function | ні | feat: add log function | ні |

Разом: before 8/10, after 3/10.
