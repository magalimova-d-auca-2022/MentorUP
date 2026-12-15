// The catalog and diary links share these module identifiers and titles.
export const learning = [
  ['Deposit Expert · DemirBank', 'Обучение по депозитным продуктам DemirBank. Изучите условия, расчёты и консультацию клиента.'],
  ['Customer service', 'Listen first, confirm the issue, and agree on a clear next step.'],
  ['Information security', 'Never share passwords. Verify identity and use approved secure channels.'],
  ['Working in CRM', 'Record customer requests promptly using the approved workflow.'],
];
const moduleIds = ['products', 'service', 'security', 'crm'];
export const trainingModules = learning.map(([title], index) => ({ id: moduleIds[index], title }));
