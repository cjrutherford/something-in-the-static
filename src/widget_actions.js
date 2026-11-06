// Pure action vocabulary shared by the Konfabulator desklet, mobile bubble,
// service-worker notification actions, and legacy care calls.
export const WIDGET_ACTION_MAP = {
  feed: 'feed_meat',
  feed_meat: 'feed_meat',
  feed_berry: 'feed_berry',
  clean: 'clean',
  train: 'train',
  bond: 'bond',
  sleep: 'sleep',
  heal: 'heal',
  evolve: 'evolve',
  status: 'status',
  system: 'system',
  pet_tap: 'pet_tap',
  hw_a: 'status',
  hw_b: 'evolve',
  hw_c: 'system'
};

export function normalizeWidgetAction(actionId) {
  if (typeof actionId !== 'string') return '';
  return WIDGET_ACTION_MAP[actionId] || actionId;
}
