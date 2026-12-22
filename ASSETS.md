# Материалы и источники

## Упаковка

[Официальный каталог](https://www.isaevproduct.ru/products) и [его данные](https://www.isaevproduct.ru/data/products.json) послужили источником объёмов, розничных цен, состава, пищевой ценности и лицевых фотографий. Снимок данных хранится в `public/catalog.json`. Указанные суммы следует утвердить перед продажами. Изображения пяти банок в `public/assets` соответствуют полю `photo` в этом файле. [Фирменный знак](https://www.isaevproduct.ru/logo.png) оптимизирован для экрана и сохранён как `public/assets/brand.webp`. При подготовке сайта использовалась публичная копия ресурсов домена isaevproduct.ru через Google Translate, поскольку прямое TLS-соединение с компьютера не установилось.

Фотографии сняты спереди. В функции `labelTexture` модуля `public/scene/can.js` учтена цилиндрическая проекция. На невидимой на фотографии стороне оставлен цвет упаковки. Для тиража нужны пять оригинальных макетов этикеток по всей окружности с линиями обреза и утверждённые габариты тары. Необходимо также заменить демонстрационную печать транспортных коробок на макет типографии. Никаких оптовых цен, скрытых акций или сертификатов в проекте нет.

## Видео

В качестве референса использован предоставленный ролик `5cf9b1a9d22a1a62933acd59008a7c83_720w.mp4`, 720 × 1280, около 14 секунд. На 0–2 с видно движение из-за розовой бутылки, на 3–5 с животное поднимает голову и вытягивает лапу, на 6–9 с камера сопровождает шаг и цвет меняется от головы по телу. На 10–14 с хамелеон уходит за зелёную бутылку и вновь показывается справа. В реализации камера смотрит почти на уровне опоры, перекрытия определяет глубина сцены. Интерфейс и персонаж созданы отдельно. Исходный ролик в поставку не входит и при просмотре сайта не загружается.

## Сгенерированные текстуры

Использован встроенный image_gen. После генерации ресурсы сжаты в WebP. Чешуя нанесена на пространственную геометрию туловища, головы, глаз, конечностей и хвоста. Фрукты используются как растровые элементы с прозрачностью.

### public/assets/skin.webp

A texture atlas for a cinematic 3D adult panther chameleon. Very wide landscape 3:1 aspect ratio. Straight orthographic camera from the side. One single isolated torso with head in right-facing profile, NO LEGS, NO LIMBS, and no tail except its base. This is the side albedo texture of just the head and body of a photorealistic CG chameleon before the legs and tail are attached. Flat neutral gray background. The texture must occupy the full width of the canvas with a little margin. From left to right: narrow base of the tail on left then arched muscular oval torso with a row of tiny triangular spines along its back, graceful neck and an extremely detailed proud large angular panther chameleon head with angular raised casque and closed mouth and realistic turret eye looking to the right, snout points to the right, head held slightly up. Perfect perpendicular side profile, no perspective. Breathtaking wildlife macro photograph quality, elaborate granular skin scales in intense ruby red, orange, salmon, wine and coral reds with bands of deep burgundy and hints of cream and pale turquoise streaks. Bright luminous warm red orange around the eye. Superb lifelike microdetail, sharp focus across whole face and body. Large diffused studio lighting from upper left, subtle backlight. No text or watermarks, no floor, no shadow on background, no extra objects, no limbs.

### public/assets/fruits.webp

Transparent PNG sprite sheet for a premium beverage site. Landscape 1536 by 1024, exactly 3 columns by 2 rows of equal square cells, each cell has its own separate, isolated fruit, floating, centered in a cell with generous empty space between every item. No grid lines no writing. High end photorealistic macro studio fruit photography, extremely crisp glistening fresh fruit pieces with dew drops and a couple of attached green leaves, dramatic side light and rim lighting, saturated natural colors, individual fruits perfectly cut out with no ground, no shadows on background. Top left cell: a single ripe red pomegranate torn in half with sparkling red jewel seeds exposed and a few arils in midair. Top middle cell: a single golden mango cheek cut in hedgehog cubes with green red skin. Top right cell: a single sliced calamansi citrus half with glossy dark green rind, vibrant orange flesh. Bottom left cell: a single purple passion fruit half spilling golden pulp. Bottom middle cell: a single juicy pink guava half with green skin. Bottom right cell: two fresh green citrus leaves flying in the air with droplets. All individual separate cutouts, similar size, no overlap between cells. No labels or words, no cans.

## Зависимости

Шрифт Manrope и Three.js поставляются с лицензиями в `public/vendor`. Права на знак и фотографии остаются у их владельцев. Согласуйте использование с правообладателями перед коммерческой публикацией.

Мобильные файлы rest.webp и walk0.webp — walk4.webp отрисованы из той же модели хамелеона в Three.js. Каждый файл походки содержит 16 кадров размером 704 × 264 пикселя.
