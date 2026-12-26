const RULES = [
  {
    match: ['rate limit', 'throttle', 'ddos', 'firewall', 'cors', 'csp'],
    title: 'Platform Protection Upgrade',
    action: 'Added safeguards to prevent traffic spikes and unauthorized requests from slowing down the platform',
  },
  {
    match: ['loop', 'crash', 'freeze', 'hang', 'memory leak', 'infinite'],
    title: 'Stability Fix',
    action: 'Fixed a loading issue that could cause the screen to stall or become unresponsive',
  },
  {
    match: ['auth', 'jwt', 'login', 'logout', 'session', 'oauth', 'password', 'token', 'signup'],
    title: 'Login Security Update',
    action: 'Upgraded security and user login reliability so signing in stays fast and safe',
  },
  {
    match: ['stripe', 'payment', 'checkout', 'billing', 'invoice', 'subscription', 'charge'],
    title: 'Checkout Experience Update',
    action: 'Enhanced the billing and checkout experience to keep payments smooth and reliable',
  },
  {
    match: ['redis', 'cache', 'caching', 'database', 'sql', 'sqlite', 'postgres', 'query', 'index', 'latency', 'performance', 'speed'],
    title: 'Speed Optimization',
    action: 'Optimized how the platform handles data behind the scenes so pages load noticeably faster',
  },
  {
    match: ['ui', 'ux', 'css', 'design', 'layout', 'responsive', 'mobile', 'theme', 'dark mode', 'frontend', 'accessibility', 'a11y'],
    title: 'Interface Polish',
    action: 'Refined the visual layout and usability so the product feels cleaner across devices',
  },
  {
    match: ['ci/cd', 'github actions', 'github', 'pipeline', 'docker', 'deploy', 'devops', 'build', 'workflow'],
    title: 'Automated Deployment',
    action: 'Streamlined how new updates are tested and released so improvements reach users faster',
  },
  {
    match: ['email', 'notification', 'alert', 'slack', 'sms', 'push', 'webhook'],
    title: 'Notifications Update',
    action: 'Improved automated updates and alerts so key changes reach the right people on time',
  },
  {
    match: ['search', 'filter', 'analytics', 'dashboard', 'report', 'export', 'csv'],
    title: 'Insights & Search Update',
    action: 'Made it easier to find information and track key project numbers at a glance',
  },
  {
    match: ['api', 'endpoint', 'graphql', 'rest', 'integration', 'sync', 'middleware'],
    title: 'Connected Systems Update',
    action: 'Improved background connections so data stays synced reliably across services',
  },
  {
    match: ['fix', 'bug', 'error', 'issue', 'patch', 'hotfix'],
    title: 'Platform Stabilization',
    action: 'Resolved underlying technical issues to keep everything running smoothly',
  },
];

function findRule(taskTitle) {
  const lower = String(taskTitle || '').toLowerCase();
  return RULES.find((rule) => rule.match.some((kw) => lower.includes(kw))) || null;
}

export function generateDemoClientTitle(taskTitle) {
  const rule = findRule(taskTitle);
  if (rule) return rule.title;

  const cleaned = String(taskTitle || '')
    .replace(/\b(refactor|implement|setup|configure|fix|add|update|migrate|optimize|debug|create|remove)\b/gi, '')
    .replace(/\b(controller|endpoint|api|jwt|redis|ci\/cd|github|pipeline|middleware|payload|sql|orm|config)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'Platform Improvement';
  const words = cleaned.split(' ').slice(0, 4).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function translateDemoForClient(taskTitle, status) {
  const rule = findRule(taskTitle);
  const action = rule
    ? rule.action
    : 'Improved a core part of the platform to make everyday workflows smoother and more dependable';

  if (status === 'done') {
    return `${action}. This update is now complete and live for your users.`;
  }
  if (status === 'in-progress') {
    return `${action}. This work is actively underway, and we will share another update as soon as it wraps up.`;
  }
  return `${action}. This item is scheduled on the roadmap and lined up for upcoming work.`;
}
