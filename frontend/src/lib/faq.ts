// Вопросы и ответы (/faq). Ответы — по публичной оферте, оферте для продавцов и
// тому, как работает сайт; при изменении правил менять вместе с документами.
type L = [ru: string, uz: string];
export interface FaqItem { q: L; a: L; link?: { href: string; label: L } }

const PAY = '/blog/kak-oplatit-zakaz-na-vethub-perevod-po-schetu-i-dokumenty-sdelki';
const BUY = '/blog/kak-zakupat-vetpreparaty-na-vethub-poisk-sravnenie-tsen-zapros-i-zakaz';
const SELL = '/blog/kak-prodavat-na-vethub-instruktsiya-dlya-postavschikov-vetpreparatov';
const MORE: L = ['Подробнее', 'Batafsil'];

export const FAQ_BUYERS: FaqItem[] = [
  {
    q: ['Что такое VetHub?', 'VetHub nima?'],
    a: [
      'VetHub — B2B-маркетплейс ветеринарных препаратов, вакцин, дезсредств и кормовых добавок в Узбекистане. Проверенные поставщики выкладывают товары с ценами и условиями, а фермы, птицефабрики, ветаптеки и клиники сравнивают предложения и заказывают у нескольких поставщиков в одной корзине.',
      'VetHub — Oʻzbekistondagi veterinariya preparatlari, vaksinalar, dezinfeksiya vositalari va ozuqa qoʻshimchalarining B2B marketpleysi. Tekshirilgan yetkazib beruvchilar mahsulotlarni narx va shartlari bilan joylashtiradi, fermalar, parrandachilik fabrikalari, veterinariya dorixonalari va klinikalar esa takliflarni solishtirib, bitta savatda bir nechta yetkazib beruvchidan buyurtma beradi.',
    ],
  },
  {
    q: ['Как найти нужный препарат?', 'Kerakli preparatni qanday topish mumkin?'],
    a: [
      'Ищите по названию или действующему веществу — латиницей или кириллицей: «La Sota», «Ла-Сота», «тилмикозин». В каталоге есть фильтры по категории, производителю, виду животных и наличию.',
      'Nomi yoki taʼsir etuvchi moddasi boʻyicha — lotin yoki kirill yozuvida qidiring: «La Sota», «tilmikozin». Katalogda toifa, ishlab chiqaruvchi, hayvon turi va mavjudlik boʻyicha filtrlar bor.',
    ],
    link: { href: BUY, label: MORE },
  },
  {
    q: ['Цена указана «по запросу» — что делать?', 'Narx «soʻrov boʻyicha» deb koʻrsatilgan — nima qilish kerak?'],
    a: [
      'Нажмите «Запросить у поставщика», укажите количество и контакты — поставщик назовёт цену и срок. Чтобы закупить сразу много позиций, создайте запрос цен (RFQ): поставщики пришлют котировки, вы выберете лучшую.',
      '«Yetkazib beruvchidan soʻrash» tugmasini bosing, miqdor va kontaktlarni koʻrsating — yetkazib beruvchi narx va muddatni aytadi. Birdaniga koʻp pozitsiya xarid qilish uchun narx soʻrovi (RFQ) yarating: yetkazib beruvchilar kotirovka yuboradi, siz eng yaxshisini tanlaysiz.',
    ],
  },
  {
    q: ['Как оплатить заказ?', 'Buyurtmani qanday toʻlash mumkin?'],
    a: [
      'Переводом из банк-клиента напрямую на расчётный счёт поставщика. На странице заказа — реквизиты, сумма (с НДС, если поставщик его плательщик), готовое назначение платежа и счёт на оплату в PDF. Оплатили — приложите платёжку, поставщик подтвердит поступление.',
      'Bank-mijoz orqali toʻgʻridan-toʻgʻri yetkazib beruvchining hisob raqamiga oʻtkazma bilan. Buyurtma sahifasida — rekvizitlar, summa (yetkazib beruvchi QQS toʻlovchisi boʻlsa, QQS bilan), tayyor toʻlov maqsadi va PDF toʻlov hisobi. Toʻlagach, toʻlov topshiriqnomasini biriktiring — yetkazib beruvchi tushumni tasdiqlaydi.',
    ],
    link: { href: PAY, label: MORE },
  },
  {
    q: ['Можно ли заказать у нескольких поставщиков сразу?', 'Bir vaqtda bir nechta yetkazib beruvchidan buyurtma berish mumkinmi?'],
    a: [
      'Да. В одной корзине могут быть товары разных поставщиков: каждый получает свою часть заказа, выставляет свой счёт и отгружает сам.',
      'Ha. Bitta savatda turli yetkazib beruvchilarning mahsulotlari boʻlishi mumkin: har biri buyurtmaning oʻz qismini oladi, oʻz hisobini beradi va oʻzi joʻnatadi.',
    ],
  },
  {
    q: ['Как работает доставка?', 'Yetkazib berish qanday ishlaydi?'],
    a: [
      'Способы, стоимость и сроки доставки — курьер, транспортная компания или самовывоз — устанавливает поставщик. Стоимость считается по его тарифам и показывается в заказе отдельно, срок поставки согласуется при подтверждении заказа.',
      'Yetkazib berish usullari, narxi va muddatlarini — kuryer, transport kompaniyasi yoki oʻzi olib ketish — yetkazib beruvchi belgilaydi. Narx uning tariflari boʻyicha hisoblanib, buyurtmada alohida koʻrsatiladi, yetkazib berish muddati buyurtma tasdiqlanganda kelishiladi.',
    ],
  },
  {
    q: ['Какие документы я получу?', 'Qanday hujjatlar olaman?'],
    a: [
      'Счёт на оплату (PDF) — сразу на странице заказа, на ваше юрлицо и ИНН. Счёт-фактуру (ЭСФ) поставщик выписывает на ИНН вашей компании в своей системе электронного документооборота (Didox, Faktura.uz и др.): вы подписываете её там же ЭЦП, а копию поставщик прикладывает к заказу вместе с актом, накладной или договором — вы получаете уведомление. Чтобы документы выписали без задержек, до оформления заказа добавьте в кабинете юрлицо с ИНН. Файлы видят только участники заказа.',
      'Toʻlov hisobi (PDF) — darhol buyurtma sahifasida, yuridik shaxsingiz va STIR ingizga. Hisob-fakturani (EHF) yetkazib beruvchi kompaniyangiz STIR iga oʻzining elektron hujjat aylanishi tizimida (Didox, Faktura.uz va boshqalar) yozadi: siz uni oʻsha yerda ERI bilan imzolaysiz, nusxasini esa yetkazib beruvchi dalolatnoma, yuk xati yoki shartnoma bilan birga buyurtmaga biriktiradi — sizga xabar keladi. Hujjatlar kechikmasligi uchun buyurtma berishdan oldin kabinetda STIR li yuridik shaxsni qoʻshing. Fayllarni faqat buyurtma ishtirokchilari koʻradi.',
    ],
  },
  {
    q: ['Как VetHub проверяет поставщиков?', 'VetHub yetkazib beruvchilarni qanday tekshiradi?'],
    a: [
      'До публикации товаров продавец предоставляет регистрационные документы и лицензию на реализацию ветпрепаратов, если она требуется для его деятельности. Для препаратов указываются регистрационный номер, серия и срок годности, рецептурные препараты и товары холодовой цепи отмечаются отдельно.',
      'Mahsulotlar eʼlon qilinishidan oldin sotuvchi roʻyxatdan oʻtish hujjatlarini va, agar faoliyati uchun talab qilinsa, veterinariya preparatlarini sotish litsenziyasini taqdim etadi. Preparatlar uchun roʻyxat raqami, seriya va yaroqlilik muddati koʻrsatiladi, retseptli preparatlar va sovuq zanjir mahsulotlari alohida belgilanadi.',
    ],
  },
  {
    q: ['Что делать, если товар пришёл с недостатками?', 'Mahsulot nuqson bilan kelsa, nima qilish kerak?'],
    a: [
      'Претензии по количеству и внешнему виду заявляются при приёмке, по скрытым недостаткам — в пределах срока годности, но не позднее 10 дней с момента обнаружения. Претензия направляется продавцу через платформу с копией на info@vethub.uz. Продавец рассматривает её в течение 10 дней и по вашему выбору заменяет товар, допоставляет недостающее или возвращает деньги.',
      'Miqdor va tashqi koʻrinish boʻyicha eʼtirozlar qabul qilishda bildiriladi, yashirin nuqsonlar boʻyicha — yaroqlilik muddati ichida, lekin aniqlangandan keyin 10 kundan kechiktirmay. Eʼtiroz platforma orqali sotuvchiga info@vethub.uz manziliga nusxasi bilan yuboriladi. Sotuvchi uni 10 kun ichida koʻrib chiqadi va tanlovingizga koʻra mahsulotni almashtiradi, yetishmayotganini yetkazib beradi yoki pulni qaytaradi.',
    ],
    link: { href: '/legal/terms', label: ['Публичная оферта', 'Ommaviy oferta'] },
  },
  {
    q: ['Что такое VetPoints?', 'VetPoints nima?'],
    a: [
      'Бонусные баллы за доставленные заказы: сейчас 1 % от суммы заказа. Пока площадка не берёт комиссию с поставщиков, оплата баллами приостановлена — баллы копятся и сохраняются, а после окончания бесплатного периода ими можно будет оплатить до 10 % заказа. Баллы не обмениваются на деньги и не передаются другим лицам.',
      'Yetkazilgan buyurtmalar uchun bonus ballar: hozir buyurtma summasining 1 %. Platforma yetkazib beruvchilardan komissiya olmayotgan davrda ballar bilan toʻlash toʻxtatilgan — ballar yigʻiladi va saqlanadi, bepul davr tugagach esa ular bilan buyurtmaning 10 % gacha qismini toʻlash mumkin boʻladi. Ballar pulga almashtirilmaydi va boshqa shaxslarga berilmaydi.',
    ],
  },
  {
    q: ['Можно ли закупать от имени компании с несколькими сотрудниками?', 'Bir nechta xodimli kompaniya nomidan xarid qilish mumkinmi?'],
    a: [
      'Да. В разделе «Организация» владелец приглашает сотрудников, назначает им роли и лимиты закупок. Заказ сверх лимита уходит поставщику только после согласования.',
      'Ha. «Tashkilot» boʻlimida egasi xodimlarni taklif qiladi, ularga rol va xarid limitlarini belgilaydi. Limitdan oshgan buyurtma yetkazib beruvchiga faqat kelishilgandan keyin ketadi.',
    ],
  },
  {
    q: ['Где следить за заказами и новинками?', 'Buyurtmalar va yangiliklarni qayerda kuzatish mumkin?'],
    a: [
      'Уведомления о заказах приходят на сайте и в Telegram — подключите бота @vethubuz_bot через колокольчик уведомлений. Новинки, акции и полезные статьи — в канале @vethub_uz.',
      'Buyurtmalar haqidagi xabarlar saytda va Telegram da keladi — @vethubuz_bot botini xabarnomalar qoʻngʻirogʻchasi orqali ulang. Yangi mahsulotlar, aksiyalar va foydali maqolalar — @vethub_uz kanalida.',
    ],
  },
];

export const FAQ_SELLERS: FaqItem[] = [
  {
    q: ['Как начать продавать на VetHub?', 'VetHub da qanday sotishni boshlash mumkin?'],
    a: [
      'Зарегистрируйтесь с ролью «Поставщик», пройдите проверку, заполните реквизиты и загрузите прайс из Excel по шаблону. Товары появятся в каталоге после проверки.',
      '«Yetkazib beruvchi» roli bilan roʻyxatdan oʻting, tekshiruvdan oʻting, rekvizitlarni toʻldiring va narxnomani shablon boʻyicha Excel dan yuklang. Mahsulotlar tekshiruvdan keyin katalogda paydo boʻladi.',
    ],
    link: { href: SELL, label: MORE },
  },
  {
    q: ['Как поставщик получает оплату?', 'Yetkazib beruvchi toʻlovni qanday oladi?'],
    a: [
      'Покупатель платит по вашему счёту напрямую на ваш расчётный счёт и прикладывает платёжку. Вы проверяете поступление и отмечаете «Оплата поступила» на сайте или кнопкой в Telegram.',
      'Xaridor sizning hisobingiz boʻyicha toʻgʻridan-toʻgʻri hisob raqamingizga toʻlaydi va toʻlov topshiriqnomasini biriktiradi. Siz tushumni tekshirasiz va saytda yoki Telegram dagi tugma orqali «Toʻlov tushdi» deb belgilaysiz.',
    ],
  },
  {
    q: ['Кто выписывает покупателю счёт-фактуру?', 'Xaridorga hisob-fakturani kim yozadi?'],
    a: [
      'Вы, как продавец, — в своей системе электронного документооборота (Didox, Faktura.uz и др.), на ИНН покупателя из блока «Покупатель» в карточке заказа. Счёт на оплату площадка формирует сама по вашим реквизитам с вкладки «Реквизиты»; если вы плательщик НДС, отметьте это — в счёте будет выделен НДС 12 %. Копию ЭСФ, акт и накладную приложите к заказу в разделе «Документы сделки».',
      'Siz, sotuvchi sifatida, — oʻz elektron hujjat aylanishi tizimingizda (Didox, Faktura.uz va boshqalar), buyurtma kartasidagi «Xaridor» blokida koʻrsatilgan xaridor STIR iga. Toʻlov hisobini platforma «Rekvizitlar» boʻlimidagi rekvizitlaringiz boʻyicha oʻzi tuzadi; QQS toʻlovchisi boʻlsangiz, buni belgilang — hisobda QQS 12 % ajratib koʻrsatiladi. EHF nusxasi, dalolatnoma va yuk xatini «Bitim hujjatlari» boʻlimida buyurtmaga biriktiring.',
    ],
  },
  {
    q: ['Сколько стоит размещение?', 'Joylashtirish qancha turadi?'],
    a: [
      'Сейчас бесплатно. По Оферте для продавцов комиссия площадки — 12 % от стоимости товаров без доставки, но на период запуска действует скидка 100 %: комиссия не начисляется ни по одному заказу, счета на неё не выставляются. Об окончании скидки предупредим минимум за 30 дней.',
      'Hozir bepul. Sotuvchilar uchun ofertaga koʻra platforma komissiyasi — yetkazib berishsiz tovarlar qiymatining 12 % i, lekin ishga tushirish davrida 100 % chegirma amal qiladi: hech bir buyurtma boʻyicha komissiya hisoblanmaydi va unga hisob chiqarilmaydi. Chegirma tugashi haqida kamida 30 kun oldin ogohlantiramiz.',
    ],
    link: { href: '/legal/sellers', label: ['Оферта для продавцов', 'Sotuvchilar uchun oferta'] },
  },
];
