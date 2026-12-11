// Пошаговая инструкция со скриншотами (/guide). Картинки — public/guide/{ru,uz}/<img>.webp,
// сняты с локального стенда; цифра в пункте совпадает с цифрой на картинке (0 — без цифры).

export type GuidePoint = [n: number, ru: string, uz: string];
export type GuideStep = { imgs: string[]; title: [string, string]; points: GuidePoint[]; note?: [string, string] };

export const GUIDE_BUYER: GuideStep[] = [
  {
    imgs: ['buyer-01-register'],
    title: ['Зарегистрируйтесь', 'Roʻyxatdan oʻting'],
    points: [
      [0, 'Откройте vethub.uz/register — или нажмите «Войти» вверху справа, затем «Регистрация».', 'vethub.uz/register sahifasini oching — yoki yuqori oʻngdagi «Kirish», soʻng «Roʻyxatdan oʻtish» tugmasini bosing.'],
      [1, 'Выберите «Покупатель».', '«Xaridor» ni tanlang.'],
      [2, 'Заполните ФИО, email, телефон и название компании.', 'FISH, email, telefon va kompaniya nomini kiriting.'],
      [3, 'Укажите ИНН (СТИР) компании — 9 цифр. На него поставщик выпишет счёт-фактуру.', 'Kompaniya STIR ini kiriting — 9 ta raqam. Yetkazib beruvchi hisob-fakturani shu STIRga yozadi.'],
      [4, 'Придумайте пароль (от 8 символов) и отметьте согласие с офертой.', 'Parol oʻylab toping (kamida 8 belgi) va oferta bilan roziligingizni belgilang.'],
      [5, 'Нажмите «Создать аккаунт» — откроется ваш кабинет.', '«Hisob yaratish» tugmasini bosing — kabinetingiz ochiladi.'],
    ],
  },
  {
    imgs: ['buyer-02-entity', 'buyer-03-entity-form'],
    title: ['Добавьте юрлицо с реквизитами', 'Rekvizitli yuridik shaxs qoʻshing'],
    points: [
      [0, 'Откройте «Кабинет» вверху справа и найдите блок «Реквизиты (юрлица)».', 'Yuqori oʻngdagi «Kabinet» ni oching va «Rekvizitlar (yuridik shaxslar)» blokini toping.'],
      [1, 'Нажмите «Добавить».', '«Qoʻshish» tugmasini bosing.'],
      [2, 'Введите название юрлица, ИНН (СТИР), МФО банка, расчётный счёт и адрес.', 'Yuridik shaxs nomi, STIR, bank MFO, hisob raqami va manzilni kiriting.'],
      [3, 'Нажмите «Сохранить». Реквизиты подставятся в счёт и договор.', '«Saqlash» tugmasini bosing. Rekvizitlar hisob va shartnomaga qoʻyiladi.'],
    ],
    note: ['Юрлиц может быть несколько, например ферма и торговый дом. При оформлении заказа нужное выбирается из списка.', 'Yuridik shaxslar bir nechta boʻlishi mumkin, masalan, ferma va savdo uyi. Buyurtma berishda keraklisi roʻyxatdan tanlanadi.'],
  },
  {
    imgs: ['buyer-04-search'],
    title: ['Найдите товар', 'Mahsulotni toping'],
    points: [
      [0, 'Откройте «Каталог» в верхнем меню.', 'Yuqori menyudagi «Katalog» ni oching.'],
      [1, 'Введите название, действующее вещество или производителя. Слева — фильтры: категория, производитель, вид животных.', 'Nomi, taʼsir etuvchi modda yoki ishlab chiqaruvchini kiriting. Chap tomonda filtrlar bor: kategoriya, ishlab chiqaruvchi, hayvon turi.'],
      [2, 'Нажмите на карточку товара.', 'Mahsulot kartochkasini bosing.'],
    ],
  },
  {
    imgs: ['buyer-05-product'],
    title: ['Добавьте в корзину', 'Savatga qoʻshing'],
    points: [
      [0, 'На странице товара видны цена, минимальный заказ, наличие и скидки за объём («от 10 шт — …»). Если товар продают несколько поставщиков, ниже есть блок «Предложения поставщиков» — выберите подходящее.', 'Mahsulot sahifasida narx, minimal buyurtma, mavjudlik va hajm uchun chegirmalar («10 donadan — …») koʻrinadi. Mahsulotni bir nechta yetkazib beruvchi sotsa, pastda «Yetkazib beruvchilar takliflari» bloki bor — mosini tanlang.'],
      [1, 'Укажите количество кнопками «−» и «+».', 'Miqdorni «−» va «+» tugmalari bilan belgilang.'],
      [2, 'Нажмите «В корзину». Корзина — значок тележки вверху.', '«Savatga» tugmasini bosing. Savat — yuqoridagi aravacha belgisi.'],
    ],
  },
  {
    imgs: ['buyer-06-cart'],
    title: ['Оформите заказ', 'Buyurtma bering'],
    points: [
      [0, 'Откройте корзину — значок тележки вверху.', 'Savatni oching — yuqoridagi aravacha belgisi.'],
      [1, 'Выберите юрлицо, на которое выставить счёт.', 'Hisob qaysi yuridik shaxsga yozilishini tanlang.'],
      [2, 'Выберите доставку: «Курьером» — укажите город и адрес, стоимость посчитается сама; или «Самовывоз».', 'Yetkazib berishni tanlang: «Kuryer bilan» — shahar va manzilni kiriting, narx oʻzi hisoblanadi; yoki «Oʻzi olib ketish».'],
      [3, 'Выберите условия оплаты. «Предоплата» доступна всем; «Отсрочка» и «Рассрочка» — после одобрения лимита в разделе «Финансирование».', 'Toʻlov shartlarini tanlang. «Oldindan toʻlov» hammaga ochiq; «Muddatli toʻlov» va «Boʻlib toʻlash» — «Moliyalashtirish» boʻlimida limit tasdiqlangandan soʻng.'],
      [4, 'Проверьте итог и нажмите «Оформить заказ». Поставщик сразу получит уведомление.', 'Jami summani tekshiring va «Buyurtma berish» tugmasini bosing. Yetkazib beruvchi darhol xabar oladi.'],
    ],
    note: ['Если в корзине товары разных поставщиков, у каждого поставщика будет свой счёт.', 'Savatda turli yetkazib beruvchilarning mahsulotlari boʻlsa, har biridan alohida hisob boʻladi.'],
  },
  {
    imgs: ['buyer-07-orders'],
    title: ['Откройте заказ', 'Buyurtmani oching'],
    points: [
      [0, 'Заказ появится в кабинете, в разделе «Мои заказы», со статусом «Новый».', 'Buyurtma kabinetda, «Mening buyurtmalarim» boʻlimida «Yangi» holati bilan paydo boʻladi.'],
      [1, 'Нажмите на номер заказа — откроется его страница с оплатой, документами и статусом.', 'Buyurtma raqamini bosing — toʻlov, hujjatlar va holat koʻrsatilgan sahifa ochiladi.'],
    ],
  },
  {
    imgs: ['buyer-08-pay'],
    title: ['Оплатите по счёту', 'Hisob boʻyicha toʻlang'],
    points: [
      [0, 'На странице заказа есть блок «Оплата переводом по счёту» с реквизитами поставщика.', 'Buyurtma sahifasida yetkazib beruvchi rekvizitlari bilan «Hisob boʻyicha oʻtkazma orqali toʻlov» bloki bor.'],
      [1, 'Скачайте «Счёт № … (PDF)» для бухгалтерии…', 'Buxgalteriya uchun «Hisob № … (PDF)» ni yuklab oling…'],
      [2, '…или скопируйте кнопкой ИНН, расчётный счёт, МФО, сумму и назначение платежа.', '…yoki tugma bilan STIR, hisob raqami, MFO, summa va toʻlov maqsadini nusxalang.'],
      [0, 'Оплатите из банк-клиента на расчётный счёт поставщика. Деньги идут напрямую поставщику — VetHub их не держит.', 'Bank-mijoz orqali yetkazib beruvchining hisob raqamiga toʻlang. Pul toʻgʻridan-toʻgʻri yetkazib beruvchiga boradi — VetHub uni ushlab turmaydi.'],
      [3, 'Нажмите «Приложить платёжку» и выберите PDF или фото платёжного поручения (до 2 МБ).', '«Topshiriqnomani biriktirish» tugmasini bosing va toʻlov topshiriqnomasining PDF yoki suratini tanlang (2 MB gacha).'],
    ],
  },
  {
    imgs: ['buyer-09-paid'],
    title: ['Дождитесь подтверждения оплаты', 'Toʻlov tasdiqlanishini kuting'],
    points: [
      [1, 'Статус станет «Платёжка у продавца — ждём подтверждения».', 'Holat «Topshiriqnoma sotuvchida — tasdiq kutilmoqda» boʻladi.'],
      [0, 'Когда деньги поступят, поставщик нажмёт «Оплата поступила». Вы получите уведомление, статус сменится на «Оплата получена».', 'Pul tushgach, yetkazib beruvchi «Toʻlov tushdi» tugmasini bosadi. Sizga xabar keladi, holat «Toʻlov qabul qilindi» ga oʻzgaradi.'],
    ],
  },
  {
    imgs: ['buyer-10-docs'],
    title: ['Следите за статусом и получите документы', 'Holatni kuzating va hujjatlarni oling'],
    points: [
      [0, 'Статусы заказа: Новый → Подтверждён → В обработке → Отгружен → Доставлен. О каждой смене приходит уведомление.', 'Buyurtma holatlari: Yangi → Tasdiqlangan → Qayta ishlanmoqda → Joʻnatilgan → Yetkazilgan. Har bir oʻzgarish haqida xabar keladi.'],
      [0, 'Поставщик прикладывает счёт-фактуру, акт и накладную в блок «Документы сделки».', 'Yetkazib beruvchi hisob-faktura, dalolatnoma va yuk xatini «Bitim hujjatlari» blokiga biriktiradi.'],
      [1, 'Скачайте документ кнопкой со стрелкой.', 'Hujjatni strelkali tugma bilan yuklab oling.'],
      [0, 'Электронная счёт-фактура, которую поставщик выписал в Didox, приходит и в вашу систему ЭДО — подпишите её там своей ЭЦП.', 'Yetkazib beruvchi Didox da yozgan elektron hisob-faktura sizning EDI tizimingizga ham keladi — uni oʻsha yerda ERI bilan imzolang.'],
    ],
  },
  {
    imgs: ['buyer-11-telegram'],
    title: ['Подключите Telegram', 'Telegramni ulang'],
    points: [
      [1, 'Нажмите на колокольчик вверху.', 'Yuqoridagi qoʻngʻiroqcha belgisini bosing.'],
      [2, 'Нажмите «Подключить Telegram» — откроется бот @vethubuz_bot. Нажмите в нём «Start».', '«Telegramni ulash» ni bosing — @vethubuz_bot ochiladi. Unda «Start» ni bosing.'],
      [0, 'Бот будет присылать статусы заказов, оплату и новые документы.', 'Bot buyurtma holatlari, toʻlov va yangi hujjatlar haqida xabar yuboradi.'],
    ],
  },
];

export const GUIDE_SELLER: GuideStep[] = [
  {
    imgs: ['seller-01-register'],
    title: ['Зарегистрируйтесь как поставщик', 'Yetkazib beruvchi sifatida roʻyxatdan oʻting'],
    points: [
      [0, 'Откройте vethub.uz/register.', 'vethub.uz/register sahifasini oching.'],
      [1, 'Выберите «Поставщик».', '«Yetkazib beruvchi» ni tanlang.'],
      [2, 'Заполните ФИО контактного лица, email, телефон и название компании.', 'Aloqa shaxsining FISH, email, telefon va kompaniya nomini kiriting.'],
      [3, 'Укажите ИНН (СТИР) компании.', 'Kompaniya STIR ini kiriting.'],
      [4, 'Придумайте пароль и отметьте согласие с офертой и офертой для продавцов.', 'Parol oʻylab toping va oferta hamda sotuvchilar uchun oferta bilan roziligingizni belgilang.'],
      [5, 'Нажмите «Создать аккаунт» — откроется кабинет продавца.', '«Hisob yaratish» ni bosing — sotuvchi kabineti ochiladi.'],
    ],
    note: ['Один email — один аккаунт — одна компания. Для второй компании нужен другой email.', 'Bitta email — bitta akkaunt — bitta kompaniya. Ikkinchi kompaniya uchun boshqa email kerak.'],
  },
  {
    imgs: ['seller-02-profile'],
    title: ['Оформите витрину', 'Vitrinani toʻldiring'],
    points: [
      [0, 'В кабинете откройте вкладку «Профиль».', 'Kabinetda «Profil» yorligʻini oching.'],
      [1, 'Загрузите логотип.', 'Logotipni yuklang.'],
      [2, 'Опишите компанию на русском: что поставляете, бренды, склад, доставка.', 'Kompaniyani rus tilida tasvirlang: nimalar yetkazasiz, brendlar, ombor, yetkazib berish.'],
      [3, 'То же — на узбекском, латиницей.', 'Xuddi shuni — oʻzbek tilida, lotin yozuvida.'],
      [4, 'Нажмите «Сохранить витрину».', '«Vitrinani saqlash» tugmasini bosing.'],
    ],
  },
  {
    imgs: ['seller-03-license'],
    title: ['Загрузите лицензию', 'Litsenziyani yuklang'],
    points: [
      [1, 'Там же, в блоке «Лицензии и документы», нажмите «Загрузить документ (PDF или фото)» и приложите лицензию на ветпрепараты.', 'Shu yerda, «Litsenziyalar va hujjatlar» blokida «Hujjat yuklash (PDF yoki foto)» ni bosing va veterinariya preparatlari litsenziyasini biriktiring.'],
      [0, 'Пока администратор не проверит лицензию, покупатели не видят ваши товары. Каталог, прайс и реквизиты можно готовить уже сейчас — после проверки всё появится на витрине само.', 'Administrator litsenziyani tekshirmaguncha xaridorlar mahsulotlaringizni koʻrmaydi. Katalog, narxnoma va rekvizitlarni hozirdanoq tayyorlashingiz mumkin — tekshiruvdan soʻng hammasi vitrinada oʻzi paydo boʻladi.'],
    ],
  },
  {
    imgs: ['seller-04-requisites'],
    title: ['Заполните реквизиты', 'Rekvizitlarni toʻldiring'],
    points: [
      [0, 'Откройте вкладку «Реквизиты».', '«Rekvizitlar» yorligʻini oching.'],
      [1, 'ИНН (СТИР) — 9 цифр.', 'STIR — 9 ta raqam.'],
      [2, 'МФО банка — 5 цифр, ниже — название банка.', 'Bank MFO — 5 ta raqam, pastda — bank nomi.'],
      [3, 'Расчётный счёт в сумах — 20 цифр. На него покупатели будут платить.', 'Soʻmdagi hisob raqami — 20 ta raqam. Xaridorlar shu hisobga toʻlaydi.'],
      [4, 'Отметьте «Плательщик НДС», если вы плательщик: НДС 12 % выделится в счёте.', 'QQS toʻlovchisi boʻlsangiz, «QQS toʻlovchisi» ni belgilang: hisobda QQS 12 % ajratib koʻrsatiladi.'],
      [5, 'Нажмите «Сохранить». Без реквизитов покупатель не сможет оплатить заказ.', '«Saqlash» ni bosing. Rekvizitlarsiz xaridor buyurtmani toʻlay olmaydi.'],
    ],
  },
  {
    imgs: ['seller-05-products'],
    title: ['Добавьте товары', 'Mahsulotlarni qoʻshing'],
    points: [
      [0, 'Вкладка «Товары».', '«Mahsulotlar» yorligʻi.'],
      [1, '«Добавить товар» — название, цена, остаток, фото, сертификат и код ИКПУ. Удобно, когда позиций немного.', '«Mahsulot qoʻshish» — nomi, narxi, qoldiq, foto, sertifikat va MXIK kodi. Pozitsiyalar kam boʻlsa qulay.'],
      [2, 'Если товаров много — откройте «Импорт прайса».', 'Mahsulotlar koʻp boʻlsa — «Narxnoma importi» ni oching.'],
    ],
    note: ['Код ИКПУ (MXIK) нужен у каждого товара — без него нельзя выписать счёт-фактуру.', 'Har bir mahsulotda MXIK kodi kerak — usiz hisob-faktura yozib boʻlmaydi.'],
  },
  {
    imgs: ['seller-06-import'],
    title: ['Загрузите прайс из Excel', 'Narxnomani Excel’dan yuklang'],
    points: [
      [1, 'Скачайте «Шаблон» — или берите свой прайс как есть.', '«Shablon» ni yuklab oling — yoki oʻz narxnomangizni oʻzgarishsiz oling.'],
      [2, 'Нажмите «Выберите файл прайса»: .xlsx, .xls или .csv, до 10 МБ.', '«Narxnoma faylini tanlang» ni bosing: .xlsx, .xls yoki .csv, 10 MB gacha.'],
      [0, 'Колонки сопоставятся сами — проверьте их, нажмите «Проверить», затем «Загрузить».', 'Ustunlar oʻzi moslanadi — ularni tekshiring, «Tekshirish», soʻng «Yuklash» ni bosing.'],
      [0, 'Вакцины: цену указывайте как в прайсе (например, 22 400 за 1000 доз) и добавьте колонки «Единица заказа» = флакон и «Размер упаковки» = 5000 (доз во флаконе) — цену флакона платформа посчитает сама.', 'Vaksinalar: narxni narxnomadagidek kiriting (masalan, 1000 doza uchun 22 400) va «Buyurtma birligi» = flakon hamda «Qadoq hajmi» = 5000 (flakondagi doza) ustunlarini qoʻshing — flakon narxini tizim oʻzi hisoblaydi.'],
    ],
  },
  {
    imgs: ['seller-07-delivery'],
    title: ['Задайте стоимость доставки', 'Yetkazib berish narxini belgilang'],
    points: [
      [0, 'Вкладка «Доставка».', '«Yetkazib berish» yorligʻi.'],
      [1, 'Город — или оставьте пустым, тогда тариф действует для всех городов.', 'Shahar — yoki boʻsh qoldiring, unda tarif barcha shaharlar uchun amal qiladi.'],
      [2, 'Стоимость в сумах. По желанию — «Бесплатно от суммы заказа».', 'Narxi soʻmda. Xohishga koʻra — «Buyurtma summasidan bepul».'],
      [3, 'Нажмите «Сохранить тариф». Покупатель увидит стоимость доставки уже в корзине.', '«Tarifni saqlash» ni bosing. Xaridor yetkazib berish narxini savatdayoq koʻradi.'],
    ],
  },
  {
    imgs: ['seller-11-telegram'],
    title: ['Подключите Telegram, чтобы не пропускать заказы', 'Buyurtmalarni oʻtkazib yubormaslik uchun Telegramni ulang'],
    points: [
      [1, 'Нажмите на колокольчик вверху.', 'Yuqoridagi qoʻngʻiroqcha belgisini bosing.'],
      [2, '«Подключить Telegram» → откроется @vethubuz_bot → нажмите «Start».', '«Telegramni ulash» → @vethubuz_bot ochiladi → «Start» ni bosing.'],
      [0, 'О новом заказе бот пришлёт сообщение с кнопкой «Подтвердить заказ» (для товаров под заказ — «Есть в наличии»). Дальше будут кнопки «Оплата получена», «Отгружен» и «Доставлен» — заказ можно вести прямо из Telegram.', 'Yangi buyurtma haqida bot «Buyurtmani tasdiqlash» tugmasi bilan xabar yuboradi (buyurtma asosidagi mahsulotlar uchun — «Mavjud»). Keyin «Toʻlov olindi», «Joʻnatildi» va «Yetkazildi» tugmalari boʻladi — buyurtmani toʻgʻridan-toʻgʻri Telegramdan boshqarish mumkin.'],
    ],
  },
  {
    imgs: ['seller-08-orders'],
    title: ['Обработайте новый заказ', 'Yangi buyurtmani qayta ishlang'],
    points: [
      [0, 'Вкладка «Заказы»: новые заказы — со статусом «Новый».', '«Buyurtmalar» yorligʻi: yangi buyurtmalar — «Yangi» holatida.'],
      [1, 'Меняйте статус в списке: Подтверждён → В обработке → Отгружен → Доставлен. Покупатель получает уведомление о каждой смене.', 'Holatni roʻyxatda oʻzgartiring: Tasdiqlangan → Qayta ishlanmoqda → Joʻnatilgan → Yetkazilgan. Har bir oʻzgarish haqida xaridorga xabar boradi.'],
      [2, '«Оплата и документы» — страница заказа с платёжкой покупателя и документами.', '«Toʻlov va hujjatlar» — xaridor topshiriqnomasi va hujjatlar bilan buyurtma sahifasi.'],
    ],
  },
  {
    imgs: ['seller-09-confirm'],
    title: ['Подтвердите оплату', 'Toʻlovni tasdiqlang'],
    points: [
      [1, 'Когда покупатель приложит платёжку, статус станет «Платёжка у продавца» и придёт уведомление. Саму платёжку можно скачать в блоке «Документы сделки».', 'Xaridor topshiriqnomani biriktirgach, holat «Topshiriqnoma sotuvchida» boʻladi va xabar keladi. Topshiriqnomaning oʻzini «Bitim hujjatlari» blokidan yuklab olish mumkin.'],
      [0, 'Проверьте поступление денег в своём банке.', 'Pul tushganini bankingizda tekshiring.'],
      [2, 'Нажмите «Оплата поступила» и подтвердите. Покупатель получит уведомление.', '«Toʻlov tushdi» ni bosing va tasdiqlang. Xaridorga xabar boradi.'],
    ],
  },
  {
    imgs: ['seller-10-docs'],
    title: ['Приложите документы по поставке', 'Yetkazib berish hujjatlarini biriktiring'],
    points: [
      [0, 'В блоке «Документы сделки» нажмите «Приложить».', '«Bitim hujjatlari» blokida «Biriktirish» ni bosing.'],
      [1, 'Выберите тип: счёт-фактура, акт, накладная, договор или другой документ. Номер и дату можно указать.', 'Turini tanlang: hisob-faktura, dalolatnoma, yuk xati, shartnoma yoki boshqa hujjat. Raqam va sanani koʻrsatish mumkin.'],
      [2, 'Выберите файл — PDF или фото до 2 МБ.', 'Faylni tanlang — PDF yoki surat, 2 MB gacha.'],
      [3, 'Нажмите «Приложить». Покупатель получит документ и уведомление.', '«Biriktirish» ni bosing. Xaridor hujjatni va xabarni oladi.'],
    ],
  },
];

// Размеры картинок в CSS-пикселях (сняты в 1.5x): ширина задаёт чёткость, пропорции — без скачков вёрстки.
export const GUIDE_DIMS: Record<'ru' | 'uz', Record<string, [number, number]>> = {
  ru: { 'buyer-01-register': [452, 730], 'buyer-02-entity': [1161, 252], 'buyer-03-entity-form': [484, 498], 'buyer-04-search': [1280, 501], 'buyer-05-product': [638, 305], 'buyer-06-cart': [396, 660], 'buyer-07-orders': [1173, 330], 'buyer-08-pay': [386, 962], 'buyer-09-paid': [386, 978], 'buyer-10-docs': [386, 208], 'buyer-11-telegram': [378, 525], 'seller-01-register': [452, 749], 'seller-02-profile': [643, 612], 'seller-03-license': [630, 168], 'seller-04-requisites': [643, 465], 'seller-05-products': [1174, 520], 'seller-06-import': [1179, 378], 'seller-07-delivery': [1157, 254], 'seller-08-orders': [1156, 330], 'seller-09-confirm': [386, 864], 'seller-10-docs': [386, 360], 'seller-11-telegram': [378, 525] },
  uz: { 'buyer-01-register': [452, 758], 'buyer-02-entity': [1161, 252], 'buyer-03-entity-form': [484, 498], 'buyer-04-search': [1280, 501], 'buyer-05-product': [638, 305], 'buyer-06-cart': [396, 660], 'buyer-07-orders': [1173, 330], 'buyer-08-pay': [386, 1042], 'buyer-09-paid': [386, 1058], 'buyer-10-docs': [386, 208], 'buyer-11-telegram': [378, 525], 'seller-01-register': [452, 777], 'seller-02-profile': [643, 612], 'seller-03-license': [630, 168], 'seller-04-requisites': [643, 465], 'seller-05-products': [1174, 520], 'seller-06-import': [1179, 378], 'seller-07-delivery': [1157, 254], 'seller-08-orders': [1156, 330], 'seller-09-confirm': [386, 944], 'seller-10-docs': [386, 360], 'seller-11-telegram': [378, 525] },
};
