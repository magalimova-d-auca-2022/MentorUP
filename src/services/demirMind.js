const DEMO_DELAY_MS = 750;

// Demo transport only. Replace this adapter with the bank-approved backend
// integration when its authenticated service contract is available.
export async function requestDemirMindAnswer(message) {
  if (!message?.trim()) throw new Error('A question is required');

  await new Promise((resolve) => window.setTimeout(resolve, DEMO_DELAY_MS));

  return {
    mode: 'demo',
    answerKey: 'Демо-ответ. Интеграция с DemirMind пока не подключена. Для точных сведений обратитесь к утверждённым материалам банка.',
  };
}
