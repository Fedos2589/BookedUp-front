# Описание мастера и окно «Добавить в команду» — фронт — план

> **Исполнителю (Sonnet):** одна задача = одна свежая сессия (`/clear` между ними). Работай сам, без субагентов.
> Читай файлы, названные в задаче, `AGENTS.md` и скиллы `front-design` и `front-cabinet`. Задача оказалась больше
> описанной — остановись и предложи разбиение, не дожимай. Проверка прошла — отметь галочку, закоммить, не пушь.

**Цель:** владелец пишет про мастера одну строку («Крытый корт, хард»), клиент видит её при выборе. Заодно клиент
видит описание занятия, а окно «Добавить в команду» перестаёт выглядеть сломанным.

**Парный план:** BookedUp-back `docs/superpowers/plans/2026-12-24-master-description-back.md` (B1, B2).

## Порядок

| Задача                          | Репозиторий | Ждёт            |
| ------------------------------- | ----------- | --------------- |
| K1. Карточка-действие           | TedUI       | —               |
| F0. Окно «Добавить в команду»   | front       | релиз кита с K1 |
| F1. Клиент API                  | front       | B1, B2          |
| F2. Описание при добавлении     | front       | F1              |
| F3. Описание в списке и правка  | front       | F2              |
| F4. Описание на `/book`         | front       | F1              |
| F5. Описание занятия на `/book` | front       | —               |

K1 → F0 и F5 от бэка не зависят, их можно делать сразу.

## Решения

1. Поле одно, до 150 символов, одна строка (`Input`, не `Textarea`). Пусто = `null`.
2. Подпись «Описание для клиентов (необязательно)», пример «Крытый корт, хард», подсказка «Клиенты увидят его при
   записи».
3. У мастера **без аккаунта** правятся имя и описание, у участника **с аккаунтом** — только описание: в списке стоит
   имя аккаунта, и смена имени расписания выглядела бы как «ничего не произошло».
4. У приглашённого, который ещё не вступил, правки нет: сначала он вступает или приглашение отзывают.
5. На `/book` описание стоит под именем в списке и под полем для выбранного мастера. Если мастер один и поля нет,
   описание всё равно видно.
6. Двухстрочная карточка с иконкой — компонент **кита**, а не стили в приложении.

## Почему окно выглядит плохо

`AddToTeamDialog` кладёт две строки текста в `Button` кита, а у того фиксированная высота в одну строку (32–48 px):
текст упирается в рамку. Переопределять высоту классом нельзя (правила кита), нужной детали в ките нет. Кроме того, в
окне нет ни иконок, ни стрелки, и варианты не отличить с первого взгляда.

Как должно стать (десктоп; на телефоне то же во всю ширину листа):

```
Добавить в команду                                   ✕
──────────────────────────────────────────────────────
┌────────────────────────────────────────────────────┐
│ [👤+]  Пригласить человека                       › │
│        По ссылке: войдёт в свой аккаунт            │
└────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────┐
│ [📅]   Добавить мастера без аккаунта             › │
│        Мастер, зал или корт: расписание ведёте вы  │
└────────────────────────────────────────────────────┘
```

## Задачи

### - [ ] K1. TedUI: `ActionCard`

**Репозиторий:** `/Users/mac/work/ted-ui`, ветка `feature/action-card` от свежего `main`. Сначала прочитать его
`AGENTS.md` и скиллы `add-component`, `kit-styles`, `kit-a11y`, `kit-tests`.

**Файлы:** `ActionCard/ActionCard.tsx`, `ActionCard/ActionCard.module.scss`, `ActionCard/ActionCard.stories.tsx`,
`ActionCard/index.tsx`, тест рядом по скиллу `kit-tests`, экспорт в `index.tsx`, строка в `docs/agents/usage.md`.

```ts
type ActionCardProps = Omit<
  ComponentProps<typeof BaseButton>,
  'title' | 'children'
> & {
  icon?: ReactNode
  title: string
  description?: string
}
```

- Настоящая кнопка (`BaseButton` из base-ui, как в `Button`), `type="button"` по умолчанию. Внутри только `span`:
  `FeaturedIcon` рисует `div`, а `div` в `button` — невалидная разметка, поэтому плитка иконки своя, `aria-hidden`.
- Вид: ширина 100 %, `min-height: 72px`, **высота по содержимому**, отступы 16 px, зазор 12 px, радиус
  `--radius-md`, фон белый, рамка 1 px `grey-400`. Плитка иконки 40×40, радиус 12 px, фон `blue-50`, иконка 20 px
  `blue-300`. Заголовок `h5`, описание `t3` `grey-500`, зазор 4 px. Справа `RiArrowRightSLine` 20 px `grey-500`.
- Состояния: hover `grey-50`, нажатие `grey-100`, фокус с клавиатуры как у `Button`, выключенная — бледный текст и
  рамка `grey-200`. Длинный текст переносится, не обрезается и не сжимает иконку.
- Тесты: имя кнопки начинается с заголовка и содержит описание; клик вызывает `onClick`; `disabled` не вызывает;
  без `icon` и `description` лишних пустых элементов нет.
- Истории: обычная, без иконки, без описания, выключенная, длинный текст в 320 px, две карточки в `Modal`.
- `usage.md`, таблица «Use the kit, not your own»: «выбор из двух-трёх действий, каждое с пояснением» → `ActionCard`;
  двухстрочный текст внутрь `Button` не класть, у него фиксированная высота.

**Проверка:** `npm run typecheck && npm run lint:ci && npm run check:coupling && npm test && npm run test:stories &&
npm run build-storybook`; в Storybook на 390 и 1440 px текст нигде не касается рамки.
**Дальше:** PR, мерж и тег `v0.20.0` — по скиллу `release` кита и **только по слову пользователя**.

### - [ ] F0. Окно «Добавить в команду»

**Файлы:** `package.json` + `package-lock.json` (кит `v0.20.0`), `src/pages/team/AddToTeamDialog.tsx`,
`src/pages/team/Team.module.scss`, `src/locales/{en,ru}.json`, `src/pages/team/team.test.tsx`.

1. Обновить кит по скиллу `front-vite-ted-ui`.
2. Обе кнопки → `ActionCard`: приглашение с `RiUserAddLine`, мастер без аккаунта с `RiCalendarLine`. Зазор между
   карточками 12 px. Класс `.choice` удалить, `.choices` оставить. Поведение и порядок те же.
3. Тексты (заголовки не меняются, на них смотрят тесты):

   | Ключ                     | ru                                         | en                                                 |
   | ------------------------ | ------------------------------------------ | -------------------------------------------------- |
   | `team.add.inviteHint`    | По ссылке: войдёт в свой аккаунт           | By a link: they sign in with their own account     |
   | `team.add.noAccountHint` | Мастер, зал или корт: расписание ведёте вы | A master, a room or a court: you keep the schedule |

4. Обновить тест `'the choices of «Add to the team» say what each one needs'` под новые тексты.

**Проверка:** `npm test -- team`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:e2e`
(обязателен при обновлении кита). Глазами на `/team`, 390×844 и 1440, ru и en: текст не касается рамки, `Tab` обходит
карточки, `Enter` открывает следующее окно, после закрытия фокус на «Добавить в команду».
**Коммит:** `feat(team): «Add to the team» as two cards`.

### - [ ] F1. Клиент API с описанием

**Файлы:** `src/api/**` (только генерацией), тестовые данные с мастерами в `src/**/*.test.ts(x)` и `e2e/`.

1. Запустить локальный бэк с B1 и B2, `npm run api:generate`. В диффе должны быть только `description` у мастера
   (команда и публичная страница); есть постороннее — остановиться и спросить.
2. Добавить `description: null` туда, где этого требует typecheck (`teamRows.test.ts`, `defaultStaff.test.ts`,
   `slotsForPicker.test.ts`, `editableStaff.test.ts` и др.), и в общих мастеров `team.test.tsx` и `booking.test.tsx`.

**Проверка:** `npm run typecheck`, `npm test`. Вид приложения не меняется.
**Коммит:** `chore(api): a master's description`.

### - [ ] F2. Описание при добавлении мастера

**Файлы:** новый `src/pages/team/staffForm.ts` и `staffForm.test.ts`, `src/pages/team/AddMasterDialog.tsx`,
`src/locales/{en,ru}.json`, `src/pages/team/team.test.tsx`.

1. `staffForm.ts`: схема переезжает из `AddMasterDialog` и получает описание; её же возьмёт F3.

   ```ts
   export const staffSchema // name: trim, 1–100 (как сейчас); description: trim, до 150, 'validation.tooLong'
   export type StaffForm = z.infer<typeof staffSchema> // { name: string; description: string }
   export const toStaffBody: (form: StaffForm) => {
     name: string
     description: string | null
   } // '' → null
   ```

   Тест: `'  '` → `null`; пробелы по краям срезаются; 150 символов проходят, 151 — `validation.tooLong`.

2. В окне под «Имя» второй `Input` с `label`, `placeholder`, `helperText`, ошибкой. Ключи:

   | Ключ                            | ru                                    | en                                 |
   | ------------------------------- | ------------------------------------- | ---------------------------------- |
   | `team.staff.description`        | Описание для клиентов (необязательно) | Description for clients (optional) |
   | `team.staff.descriptionExample` | Крытый корт, хард                     | Indoor court, hard                 |
   | `team.staff.descriptionHint`    | Клиенты увидят его при записи         | Clients see it when they book      |

3. Тест `'a master without an account is added by name'`: тело теперь `{ name: 'Ivan', description: null }`. Новый
   `'a master is added with a description'`: тело `{ name: 'Court 1', description: 'Indoor, hard' }`.

**Проверка:** `npm test -- team staffForm`, `npm run typecheck`, `npm run lint`. На 390×844 с открытой клавиатурой видны
оба поля и кнопка (окно скроллится).
**Коммит:** `feat(team): a description when adding a master`.

### - [ ] F3. Описание в списке команды и его правка

**Файлы:** `src/pages/team/teamRows.ts` и тест, `TeamRow.tsx`, `TeamList.tsx`, новый `EditMasterDialog.tsx`,
`src/locales/{en,ru}.json`, `team.test.tsx`, `.claude/skills/front-cabinet/SKILL.md`.

1. `teamRows`: у строки `member` появляется `staff?: Staff` — расписание с `id === member.staffId`. Тест: у участника с
   расписанием оно есть, без расписания — `undefined`.
2. `TeamRow`: описание — строка `t3` `grey-500` у `member` и `noAccount`. Ключи строк сейчас — сам текст (`key={line}`):
   описание может совпасть с соседней строкой («Принимает клиентов»), поэтому ключ — не текст.
3. `EditMasterDialog({ staff: Staff | undefined, onClose, finalFocus })`, открыт, когда `staff` задан. `PATCH` через
   `useStaffControllerUpdate`, `onSettled: useReloadTeam()`, ошибки через `changeErrorText`, `useUnsavedInput`.
   - `staff.userId === null`: поля имя и описание, заголовок «Изменить мастера», тело `toStaffBody(form)`.
   - Иначе: только описание, заголовок «Описание для клиентов», тело `{ description }` **без `name`**.
4. `TeamList`: пункт с `RiPencilLine` первым в `RowMenu` строки. Для `noAccount` («Изменить») меню появляется рядом с
   «Пригласить», если `roleManages(business.role, 'MASTER')`. Для участника («Описание для клиентов») — если есть
   `row.staff` и это сам пользователь или тот, кем он управляет. Меню участника рисуется, только если в нём есть хоть
   один пункт: у владельца в своей строке меню раньше не было.
5. Ключи: `team.staff.edit` (Изменить / Edit), `team.staff.editTitle` (Изменить мастера / Edit the master),
   `team.staff.descriptionTitle` (Описание для клиентов / Description for clients), `team.staff.save` (Сохранить / Save).
6. Тесты в `team.test.tsx`:
   - мастер без аккаунта: меню → «Edit» → поля заполнены → тело `{ name, description }`, описание видно в строке;
   - участник с расписанием: поля имени нет, тело ровно `{ description: '…' }`;
   - очищенное описание уходит как `null`;
   - после закрытия без сохранения окно другого мастера показывает его данные, а не набранное раньше;
   - админ: у владельца с расписанием меню нет, у себя с расписанием есть;
   - 404 на `PATCH`: текст `team.changedMeanwhile`, список перезагружен.
7. В скилле `front-cabinet`, абзац про `src/pages/team/`: одна фраза, где правятся имя и описание и почему у участника
   только описание.

**Проверка:** `npm test -- team`, `npm run typecheck`, `npm run lint`. На 390 px «Пригласить» и «⋯» в одной строке, без
горизонтального скролла.
**Коммит:** `feat(team): edit a master's name and description`.

### - [ ] F4. Описание мастера на странице записи

**Файлы:** `src/pages/book/MasterField.tsx`, `src/pages/book/BookingPage.tsx`, `src/pages/book/booking.test.tsx`.

1. `MasterField`, `renderItem`: под именем описание (`t4`, `grey-500`, `div`), под ним, если нужно, «Нет свободного
   времени…». У «Любой свободный мастер» описания нет.
2. `BookingPage`, `before` у `TimeStep`: после `MasterField` (или вместо него, если мастер один) — описание выбранного
   мастера, `Typography t3 grey-500 component="p"`. Нет описания — нет и элемента.
3. Тесты:
   - в списке у Анны видно «Indoor, hard»; у Бориса без времени — и описание, и причина;
   - под полем описание выбранного мастера, после выбора другого оно меняется, у «Any free master» его нет;
   - один мастер: поля нет, описание есть;
   - `description: null` у всех: лишнего текста нет.

**Проверка:** `npm test -- booking`, `npm run typecheck`, `npm run lint`, `npm run build && npm run check:chunks`. Глазами
на 390×844: описание в 150 символов переносится в списке и под полем, горизонтального скролла нет.
**Коммит:** `feat(book): a master's description`.

### - [ ] F5. Описание занятия на странице записи

Бэк уже отдаёт `description` у времени группы и разового занятия, но `/book` его не показывает.

**Файлы:** новые `src/text/ClampedText.tsx` и `ClampedText.module.scss`, `src/pages/schedule/groups/GroupCard.tsx`,
`src/pages/schedule/Schedule.module.scss`, `src/pages/book/slotsForPicker.ts` и тест, `src/pages/book/ContactsStep.tsx`,
`src/locales/{en,ru}.json`, `booking.test.tsx`.

1. Вынести из `GroupCard` текст, обрезанный до трёх строк, с «ещё» / «свернуть» в `ClampedText({ text: string })`.
   Поведение то же, включая замер и `ResizeObserver`; стили `.pre` и `.clamped` переезжают, если больше нигде не нужны;
   ключи `schedule.groups.more|less` → `common.more|less`. Тесты `groups.test.tsx` остаются зелёными.
2. `PickerSlot` получает `description: string | null`: у занятия — `slot.description`, у обычных часов — `null`.
3. `ContactsStep`: под `BookingCard`, если описание есть, — подпись `booking.aboutClass` (О занятии / About the class;
   `t4`, `grey-500`) и `ClampedText`. Кнопка «ещё» — `type="button"`, форму не отправляет.
4. Тесты: занятие с описанием — на шаге «Ваши данные» видны подпись и текст с переносами строк; без описания подписи
   нет; у обычных часов подписи нет.

**Проверка:** `npm test -- groups slotsForPicker booking`, `npm run typecheck`, `npm run lint`,
`npm run build && npm run check:chunks` (общий компонент не тянет код кабинета в `/book`).
**Коммит:** `feat(book): what the class is about`.

## После всех задач

Полный список проверок из `AGENTS.md` и `npm run test:e2e`. Ревью — отдельная сессия на Opus по диффу ветки. Выкладка:
сначала бэк, потом фронт.

## Не делаем

- Характеристики с фильтрами («покрытие», «крытый / открытый»), фото, описание бизнеса.
- Замену слова «Мастер» на «Корт» или «Зал» для бизнеса, где записывают не к человеку. Для кортов это заметно, но
  затрагивает весь интерфейс: отдельная задача, если понадобится.
- Описание занятия на «Вы записаны» и странице записи по ссылке: в тех ответах бэка его нет.
