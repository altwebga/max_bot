// ─── Пользователь MAX ─────────────────────────────────────────────────────────

export interface MaxUser {
  user_id: number;
  name: string;
  username: string;
  is_bot: boolean;
  last_activity_time: number;
}

// ─── Воронка бота ─────────────────────────────────────────────────────────────

export type Step = "service" | "details" | "budget" | "contacts" | "done";

export interface UserState {
  step: Step;
  service?: string;
  details?: string;
  budget?: string;
  contacts?: string;
}

// ─── Кнопки ───────────────────────────────────────────────────────────────────

export interface ButtonItem {
  label: string;
  payload: string;
}

// ─── Контекст (упрощённый, до появления типов от maxhub) ─────────────────────

export interface BotContext {
  user?: MaxUser;
  message?: {
    body?: {
      text?: string;
    };
  };
  match?: RegExpMatchArray;
  reply: (text: string, options?: ReplyOptions) => Promise<unknown>;
}

export interface ReplyOptions {
  format?: "markdown" | "html";
  attachments?: unknown[];
}
