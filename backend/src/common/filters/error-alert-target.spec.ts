import { errorAlertTarget } from './error-alert-target';

const env = (o: Record<string, string>) => (k: string) => o[k];

describe('куда слать оповещение о сбое', () => {
  it('свой вебхук важнее', () => {
    expect(errorAlertTarget(env({ ERROR_WEBHOOK_URL: 'https://hooks.example/x', TELEGRAM_BOT_TOKEN: 't', TELEGRAM_ADMIN_CHAT_ID: '-1' }))).toEqual({
      url: 'https://hooks.example/x',
      chatId: undefined,
    });
  });

  it('без вебхука — чат команды тем же ботом', () => {
    expect(errorAlertTarget(env({ TELEGRAM_BOT_TOKEN: '123:abc', TELEGRAM_ADMIN_CHAT_ID: '-100500' }))).toEqual({
      url: 'https://api.telegram.org/bot123:abc/sendMessage',
      chatId: '-100500',
    });
  });

  it('ни того ни другого — молчим', () => {
    expect(errorAlertTarget(env({ TELEGRAM_BOT_TOKEN: '123:abc' }))).toBeNull();
    expect(errorAlertTarget(env({}))).toBeNull();
  });
});
