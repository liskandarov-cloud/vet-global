// Куда слать оповещение о сбое 5xx.
//
// Свой вебхук (ERROR_WEBHOOK_URL) так и не завели, и сбои оставались видны
// только в логах Render. Без него оповещение идёт в чат команды тем же
// Telegram-ботом, что уже шлёт туда заказы и заявки (TELEGRAM_ADMIN_CHAT_ID).
export function errorAlertTarget(get: (key: string) => string | undefined): { url: string; chatId?: string } | null {
  const hook = get('ERROR_WEBHOOK_URL');
  if (hook) return { url: hook, chatId: get('ERROR_WEBHOOK_CHAT_ID') };
  const token = get('TELEGRAM_BOT_TOKEN');
  const chat = get('TELEGRAM_ADMIN_CHAT_ID');
  if (token && chat) return { url: `https://api.telegram.org/bot${token}/sendMessage`, chatId: chat };
  return null;
}
