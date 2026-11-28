# Moving a world from the old Mausritter system

Worlds made with the old `mausritter` system (Foundry v10–v12) open in Mausritter CE after one
change to the world file. Foundry cannot switch a world's system from its own interface.

1. Back up the world folder (`Data/worlds/<world>`).
2. Install Foundry v14 and Mausritter CE.
3. Open `Data/worlds/<world>/world.json` in a text editor and change
   `"system": "mausritter"` to `"system": "mausritter-ce"`.
4. Launch the world as a Gamemaster. Foundry may first offer to migrate core data and make a
   backup: accept. Mausritter CE then updates the world's actors, items, tokens and world
   compendiums once, and reports when it is done.

What changes:

- Characters, hirelings, creatures and storage keep their stats, HP, level, XP, pips, background,
  birthsign, coat, look and notes.
- Items keep their usage, cost, tag, size and description. Weapons keep both damage dice and the
  current grip.
- Cards are laid out on the new inventory grid. The old sheet stored free pixel positions, so
  cards land in the first free slot: weapons and armour in the paws and body, the rest in the pack.
  Whatever does not fit makes the mouse encumbered, as the rules say.
- Pictures from the old system's folder are replaced with the official item art where the item
  name matches, and with a plain icon otherwise.
- Hotbar macros made by the old system call functions that no longer exist. Drag the item to the
  hotbar again.

---

# Перенос мира со старой системы Mausritter

Миры старой системы `mausritter` (Foundry v10–v12) открываются в Mausritter CE после одной правки
файла мира. Сменить систему мира из интерфейса Foundry нельзя.

1. Сделайте копию папки мира (`Data/worlds/<мир>`).
2. Установите Foundry v14 и Mausritter CE.
3. Откройте `Data/worlds/<мир>/world.json` в текстовом редакторе и замените
   `"system": "mausritter"` на `"system": "mausritter-ce"`.
4. Запустите мир под Ведущим. Foundry может сначала предложить обновить данные ядра и сделать
   резервную копию: согласитесь. Затем Mausritter CE один раз обновит персонажей, предметы, токены
   и компендиумы мира и сообщит, когда закончит.

Что меняется:

- Персонажи, наёмники, существа и хранилища сохраняют характеристики, общую защиту, уровень, опыт, зёрнышки,
  происхождение, знак рождения, окрас, внешность и заметки.
- Предметы сохраняют использования, цену, метку, размер и описание. У оружия остаются обе кости
  урона и текущий хват.
- Карточки раскладываются по новой сетке инвентаря. Старый лист хранил произвольные позиции в
  пикселях, поэтому карточки встают в первую свободную ячейку: оружие и броня в лапы и на тело,
  остальное в рюкзак. Что не поместилось, делает мышь перегруженной, как в правилах.
- Картинки из папки старой системы заменяются официальными иллюстрациями предметов, если совпадает
  название, иначе простой иконкой.
- Макросы панели, созданные старой системой, вызывают функции, которых больше нет. Перетащите
  предмет на панель заново.
