import { trainingModules } from '../data/learningModules.js';

// The local mentor uses lesson topics only. Assessment banks are never imported.
const topics = [
  { keywords: /deposit|вклад|депозит|процент|interest/i, example: 'Клиент спрашивает о вкладе. Какие потребности и сроки стоит уточнить перед консультацией?', practice: 'Объясните своими словами разницу между сроком вклада и способом выплаты процентов.' },
  { keywords: /service|сервис|клиент|customer|complaint|жалоб/i, example: 'Клиент сообщает о проблеме. Начните с уточнения его запроса и выслушайте ответ.', practice: 'Составьте короткий ответ клиенту, который недоволен обслуживанием.' },
  { keywords: /security|безопасност|парол|password|phishing|фишинг/i, example: 'Коллега просит передать пароль. Проверьте, какой утверждённый канал подходит для рабочего запроса.', practice: 'Перечислите безопасные действия при получении подозрительного сообщения.' },
  { keywords: /crm|запис|record|обращени/i, example: 'После обращения клиента подготовьте запись по утверждённому процессу CRM.', practice: 'Опишите, какие сведения о запросе нужно зафиксировать согласно рабочему регламенту.' },
];
export function learningMentorReply(question, completed = []) {
  const text = String(question || '').trim();
  if (!text) return { type: 'empty' };
  const exam = /exam|test|assessment|экзамен|тест|аттестац/i.test(text);
  const key = /answer|key|correct option|ответ|ключ|правильн|реши|solve|cheat/i.test(text);
  if (exam && key) return { type: 'refusal' };
  const found = topics.findIndex(topic => topic.keywords.test(text));
  const next = trainingModules.findIndex((_, index) => !completed.includes(index));
  const index = found >= 0 ? found : Math.max(0, next);
  const unlocked = index === 0 || completed.includes(index - 1);
  if (!unlocked) return { type: 'locked', index };
  return { type: 'lesson', index, example: topics[index].example, practice: topics[index].practice };
}
