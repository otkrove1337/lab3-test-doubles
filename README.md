# Лабораторна робота №3. Тестові дублі (Fake, Stub, Mock, Spy)

> Код, що тестується (`src/matrix.js`, `src/gauss_functions.js`), скопійовано **без змін** з репозиторію
> [LiannaAsatryan/gauss_js](https://github.com/LiannaAsatryan/gauss_js) (автор — Lianna Asatryan).
> Файли `test/fixtures/input.txt` та `test/fixtures/golden.txt` також взято з цього репозиторію.

## Мета роботи

1. Ознайомитися з програмною реалізацією алгоритму розв'язання СЛАР методом Гауса (`gauss_js`).
2. Реалізувати тестові дублі (mock, stub, spy, fake) для методів класу `Matrix` та залежностей модуля (`fs`).
3. Оформити тести як GitHub-репозиторій.

Інструменти: [Mocha](https://mochajs.org) 10, [Chai](https://www.chaijs.com) 4,
[Sinon](https://sinonjs.org) 17, [Sinon-Chai](https://github.com/chaijs/sinon-chai) 3.

## Запуск

```bash
cd lab3
npm install
npm test
```

Очікуваний результат: `80 passing, 7 pending` (pending — це тести, що описують правильну
поведінку для знайдених дефектів; вони позначені `it.skip`, бо вихідний код за умовою не змінюється).

## Структура

```
lab3/
├── src/
│   ├── matrix.js              # клас Matrix (оригінал)
│   └── gauss_functions.js     # gauss_forward / gauss_backward / gauss, робота з файлами (оригінал)
├── test/
│   ├── helpers.js             # chai + sinon-chai, buildMatrix(), тестові дані
│   ├── fakes/FakeMatrix.js    # Fake-реалізація інтерфейсу Matrix
│   ├── fixtures/              # input.txt, golden.txt з оригінального репозиторію
│   ├── real.test.js           # звичайні тести без дублів
│   ├── stubs.test.js          # Stub
│   ├── mocks.test.js          # Mock
│   ├── spies.test.js          # Spy
│   ├── fakes.test.js          # Fake (FakeMatrix, sinon.fake)
│   └── bugs.test.js           # знайдені дефекти
├── .mocharc.json
└── package.json
```

У кожному файлі в `afterEach` викликається `sinon.restore()`, тож дублі не «протікають» між тестами.

## Що демонструє кожен файл

| Файл | Тип дубля | Що перевіряється |
|---|---|---|
| `real.test.js` | — | Методи `Matrix`, `is_real`, `is_num`, `cmp_lists`; `gauss` на справжніх даних; повний сценарій `input.txt → gauss → golden.txt` (4.5 0.25 1.25 -3.75 2.5 з точністю 5 знаків). |
| `stubs.test.js` | **Stub** | `sinon.stub(Matrix.prototype, 'exists_wrong_row' / 'exists_zero_row')` керує гілками `gauss()` (повертає `null` або йде у `gauss_backward`); стаб `get()` з `withArgs` задає верхньотрикутну матрицю для `gauss_backward`; стаб `fs.readFileSync` подає дані в `read_input`, `read_golden`, `check_input`; стаби `fs.writeFileSync`/`appendFileSync` дозволяють перевірити `write_in_file` без запису на диск. |
| `mocks.test.js` | **Mock** | `sinon.mock(m)` з очікуваннями: `gauss_forward` для системи 3x3 викликає `mull_add` рівно 3 рази з аргументами `(1,0,1.5)`, `(2,0,1)`, `(2,1,-4)` (з call-through через `callsFake`); при нульовому ведучому елементі викликається `swap_with_nonzero_row(0)` і жодного `mull_add`; `gauss()` викликає `exists_wrong_row` та `exists_zero_row` рівно по разу (або `exists_zero_row` — жодного, якщо перша перевірка дала `true`); mock на `Matrix.prototype` для системи 5x5 (`mull_add` 10 разів); приклади, коли `mock.verify()` або неочікуваний виклик кидає помилку. |
| `spies.test.js` | **Spy** | `sinon.spy` на методах прототипу та екземпляра: кількість викликів, аргументи, повернені значення, `this`, порядок (`calledBefore`: прямий хід → `exists_wrong_row` → `exists_zero_row`); анонімні spy (`sinon.spy()` як callback, обгортка над `is_real`). Перевірки записано через Sinon-Chai: `expect(spy).to.have.been.calledWith(...)`. |
| `fakes.test.js` | **Fake** | `FakeMatrix` — спрощена робоча реалізація інтерфейсу `Matrix` з журналом операцій, на якій працюють `gauss*`; об'єкт-матриця, повністю зібраний із `sinon.fake`; `sinon.replace(fs, 'readFileSync', sinon.fake.returns(...))`, `sinon.fake.throws(...)`. |
| `bugs.test.js` | Stub/Spy/Fake | Відтворення знайдених дефектів (див. нижче). |

Примітка: функції всередині `gauss_functions.js` викликають одна одну напряму (а не через `module.exports`),
тому застаблювати, наприклад, `gauss_forward` при виклику з `gauss()` неможливо — дублі ставляться на
залежності (`Matrix`, `fs`), а не на внутрішні функції модуля.

## Знайдені дефекти оригінального коду

Кожен дефект підтверджено запуском. У `test/bugs.test.js` для кожного є тест, що фіксує поточну
(помилкову) поведінку, і `it.skip`-тест з правильною очікуваною поведінкою.

1. **`swap_with_nonzero_row` використовує неоголошену змінну `temp`.** Тіло класу виконується у strict mode,
   тому метод завжди кидає `ReferenceError: temp is not defined`. Як наслідок, `gauss()` падає на будь-якій
   системі з нульовим ведучим елементом (наприклад, `y = 1; x + y = 3`).
2. **`swap_with_nonzero_row` міняє рядок з усіма нижніми рядками з ненульовим елементом**, а не лише з першим
   (немає `break`/`return` після перестановки).
3. **`gauss_forward` пропускає виключення стовпця після перестановки** (`if ... else swap`): після swap
   цикл переходить до наступного стовпця. Для системи `y+z=3; x+y+z=6; x+2y+3z=14` (розв'язок 3, -2, 5)
   навіть з коректним swap (підставленим через stub / FakeMatrix) отримуємо хибне (3, -5, 8).
4. **`check_input` перевіряє лише перший елемент кожного рядка** — внутрішній цикл іде до `i_list[0].length`
   (довжина рядка з розміром, наприклад `"2"` → 1), тому `1 abc 3` вважається коректним.
5. **`is_real('')`, `is_real('-')` та `is_num('')` повертають `true`.**
6. **`write_in_file` лише дописує (`appendFileSync`) розв'язок і не очищує `output.txt`**, тому при повторному
   запуску результати накопичуються.
7. **`check_input` відхиляє коректний файл із закінченнями рядків CRLF** (типово для Windows): вміст ділиться
   лише по `\n`, перший рядок стає `"2\r"`, і `is_num` повертає `false`, тож `write_in_file` запише `"wrong imput"`.
   Через це фікстури в `test/fixtures` зберігаються з LF (закріплено в `.gitattributes`).

Дрібні зауваження: неявні глобальні змінні в `gauss_functions.js` (`fs`, `d`, `rows`, `cols`, `solutions`, `p`, `m`, `i`),
опечатка `"wrong imput"`.

## Відповіді на контрольні питання

**1. Наведіть приклади використання Fake, Stub, Mock.**

- **Fake** — спрощена, але робоча реалізація залежності: in-memory база даних замість справжньої,
  фейковий платіжний шлюз, у цій роботі — `FakeMatrix` (масив у пам'яті з тим самим інтерфейсом, що й `Matrix`)
  або `sinon.fake.returns('1\n2 8\n')` замість читання файлу.
- **Stub** — дубль, що повертає заздалегідь задані відповіді й нічого не перевіряє: стаб HTTP-клієнта, що повертає
  фіксований JSON; стаб `Date.now()`; тут — `sinon.stub(fs, 'readFileSync').returns(...)`,
  `sinon.stub(Matrix.prototype, 'exists_wrong_row').returns(true)` для перевірки гілки «немає розв'язку».
- **Mock** — дубль із вбудованими очікуваннями щодо взаємодії (який метод, скільки разів, з якими аргументами),
  що перевіряються `verify()`: перевірка, що сервіс надіслав рівно один лист потрібному адресату; тут —
  `mock.expects('mull_add').once().withExactArgs(2, 1, -4)` для прямого ходу Гауса.
- **Spy** (суміжне поняття) — обгортка над справжньою функцією, що лише записує виклики.

**2. Особливості модульного та приймального тестування.**

- *Модульне (unit)* тестування перевіряє окремі одиниці коду (функцію, метод, клас) ізольовано від інших
  частин системи; залежності замінюються тестовими дублями. Пишеться розробниками, виконується швидко й часто
  (у CI на кожен коміт), точно локалізує помилку, але не гарантує правильної взаємодії компонентів.
- *Приймальне (acceptance)* тестування перевіряє, чи відповідає система в цілому вимогам замовника/користувача
  (бізнес-сценарії, критерії приймання). Виконується на зібраній системі в середовищі, наближеному до робочого,
  часто за участю замовника (UAT, альфа/бета-тестування), методом «чорної скриньки»; тести повільніші й
  описуються мовою предметної області. Його результат — рішення, чи приймати продукт.
  У цій роботі сценарій `input.txt → gauss → golden.txt` близький до приймального тесту оригінального проєкту.

**3. Призначення бібліотек Sinon та Sinon-Chai.**

- **Sinon.JS** — бібліотека тестових дублів для JavaScript, незалежна від тестового фреймворку: spies
  (`sinon.spy`), stubs (`sinon.stub`), mocks (`sinon.mock` з `expects`/`verify`), fakes (`sinon.fake`,
  `sinon.replace`), фейкові таймери та XHR/сервер, sandbox з `sinon.restore()` для відновлення оригіналів.
- **Sinon-Chai** — плагін для Chai, що додає твердження для дублів Sinon у стилі BDD:
  `expect(spy).to.have.been.calledOnce`, `.calledWith(...)`, `.calledBefore(other)`, `.returned(...)`,
  `.calledOn(obj)` тощо. Це робить тести читабельнішими й дає зрозумілі повідомлення про помилки.
