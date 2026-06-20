import "dotenv/config";
import { Bot, Keyboard } from "@maxhub/max-bot-api";
import type { BotContext, ButtonItem, UserState } from "./types.js";

// ─── Инициализация ────────────────────────────────────────────────────────────

const botToken = process.env.BOT_TOKEN;
if (!botToken) throw new Error("BOT_TOKEN is not set in .env");

const MANAGER_ID = Number(process.env.MANAGER_ID) || 0;

const bot = new Bot(botToken);

// ─── Состояние пользователей ──────────────────────────────────────────────────

const userStates = new Map<number, UserState>();

// ─── Константы ────────────────────────────────────────────────────────────────

const SERVICES: ButtonItem[] = [
  {
    label: "🌐 Разработка сайтов",
    payload: "action:service:Разработка сайтов",
  },
  {
    label: "🛒 Интернет-магазины",
    payload: "action:service:Интернет-магазины",
  },
  { label: "📈 SEO-продвижение", payload: "action:service:SEO-продвижение" },
  {
    label: "📣 Контекстная реклама",
    payload: "action:service:Контекстная реклама",
  },
  {
    label: "🎨 Дизайн и брендинг",
    payload: "action:service:Дизайн и брендинг",
  },
  {
    label: "📱 Мобильные приложения",
    payload: "action:service:Мобильные приложения",
  },
  {
    label: "🤔 Не знаю подскажите Вы",
    payload: "action:service:Не знаю подскажите Вы",
  },
];

const BUDGETS: ButtonItem[] = [
  { label: "До 50 000 ₽", payload: "action:budget:До 50 000 ₽" },
  { label: "50 000 – 150 000 ₽", payload: "action:budget:50 000 – 150 000 ₽" },
  {
    label: "150 000 – 500 000 ₽",
    payload: "action:budget:150 000 – 500 000 ₽",
  },
  { label: "Более 500 000 ₽", payload: "action:budget:Более 500 000 ₽" },
  {
    label: "Пока не определился",
    payload: "action:budget:Пока не определился",
  },
];

// ─── Хелперы ──────────────────────────────────────────────────────────────────

function getUserId(ctx: BotContext): number {
  return ctx.user?.user_id ?? 0;
}

function getUserName(ctx: BotContext): string {
  return (
    [ctx.user?.name, ctx.user?.username].filter(Boolean).join(" / ") ||
    "Неизвестно"
  );
}

function buildKeyboard(items: ButtonItem[]) {
  return Keyboard.inlineKeyboard(
    items.map((item) => [Keyboard.button.callback(item.label, item.payload)]),
  );
}

// ─── Шаги воронки ─────────────────────────────────────────────────────────────

async function askService(ctx: BotContext): Promise<void> {
  await ctx.reply(
    "👋 Добро пожаловать в **SEOMIX**!\n\nМы помогаем бизнесу расти в интернете. Скажите, какие услуги вас интересуют?",
    { format: "markdown", attachments: [buildKeyboard(SERVICES)] },
  );
}

async function askDetails(ctx: BotContext, service: string): Promise<void> {
  await ctx.reply(
    `Отлично, вы выбрали **${service}** ✅\n\nРасскажите подробнее — что именно нужно сделать? (Опишите задачу своими словами)`,
    { format: "markdown" },
  );
}

async function askBudget(ctx: BotContext): Promise<void> {
  await ctx.reply("💰 Какой бюджет вы рассматриваете на этот проект?", {
    attachments: [buildKeyboard(BUDGETS)],
  });
}

async function askContacts(ctx: BotContext): Promise<void> {
  await ctx.reply(
    "📞 Почти готово! Укажите ваше **имя и телефон** (или любой удобный способ связи) — наш менеджер свяжется с вами в ближайшее время.",
    { format: "markdown" },
  );
}

async function finishAndNotify(
  ctx: BotContext,
  state: UserState,
): Promise<void> {
  const userId = getUserId(ctx);
  const userName = getUserName(ctx);

  await ctx.reply(
    "🎉 Спасибо! Ваша заявка принята.\n\nМенеджер SEOMIX свяжется с вами в ближайшее время.\n\nЕсли хотите начать заново — напишите /start",
    { format: "markdown" },
  );

  if (MANAGER_ID) {
    const notification =
      `📥 **Новая заявка с бота SEOMIX**\n\n` +
      `👤 Клиент: ${userName} (ID: ${userId})\n` +
      `🛠 Услуга: ${state.service}\n` +
      `📝 Задача: ${state.details}\n` +
      `💰 Бюджет: ${state.budget}\n` +
      `📞 Контакты: ${state.contacts}`;

    await bot.api.sendMessageToUser(MANAGER_ID, notification, {
      format: "markdown",
    });
  }
}

// ─── Команды ──────────────────────────────────────────────────────────────────

bot.on("bot_started", async (ctx) => {
  const userId = getUserId(ctx as BotContext);
  userStates.set(userId, { step: "service" });
  await askService(ctx as BotContext);
});

bot.command("start", async (ctx) => {
  const userId = getUserId(ctx as BotContext);
  userStates.set(userId, { step: "service" });
  await askService(ctx as BotContext);
});

bot.command("myid", (ctx) => {
  const userId = getUserId(ctx as BotContext);
  ctx.reply(`Твой user_id: ${userId}`);
});

// ─── Callback-кнопки: выбор услуги ───────────────────────────────────────────

bot.action(/^action:service:(.+)/, async (ctx) => {
  const userId = getUserId(ctx as BotContext);
  const service = ctx.match?.[1] ?? "";

  userStates.set(userId, { step: "details", service });
  await askDetails(ctx as BotContext, service);
});

// ─── Callback-кнопки: выбор бюджета ──────────────────────────────────────────

bot.action(/^action:budget:(.+)/, async (ctx) => {
  const userId = getUserId(ctx as BotContext);
  const state = userStates.get(userId);

  if (!state || state.step !== "budget") {
    await ctx.reply("Пожалуйста, начните сначала: /start");
    return;
  }

  state.budget = ctx.match?.[1] ?? "";
  state.step = "contacts";
  userStates.set(userId, state);

  await askContacts(ctx as BotContext);
});

// ─── Текстовые сообщения ──────────────────────────────────────────────────────

bot.on("message_created", async (ctx) => {
  const userId = getUserId(ctx as BotContext);
  const state = userStates.get(userId);
  const text = (ctx as BotContext).message?.body?.text?.trim();

  if (!text) return;

  if (!state) {
    await ctx.reply("Напишите /start, чтобы начать! 👋");
    return;
  }

  if (state.step === "details") {
    state.details = text;
    state.step = "budget";
    userStates.set(userId, state);
    await askBudget(ctx as BotContext);
    return;
  }

  if (state.step === "contacts") {
    state.contacts = text;
    state.step = "done";
    userStates.set(userId, state);
    await finishAndNotify(ctx as BotContext, state);
    return;
  }

  if (state.step === "done") {
    await ctx.reply(
      "Ваша заявка уже принята 🙌 Хотите оставить новую? Напишите /start",
    );
    return;
  }

  await ctx.reply("Пожалуйста, выберите вариант из кнопок выше 👆");
});

// ─── Запуск ───────────────────────────────────────────────────────────────────

console.log("SEOMIX бот запущен!");
void bot.start().catch((error: unknown) => {
  console.error("Ошибка запуска SEOMIX бота:", error);
  process.exitCode = 1;
});
