
export const MESSAGE = {
  SHOW_ALERT: 'SHOW_ALERT',
  HIDE_ALERT: 'HIDE_ALERT',
};

const PubSub = (() => {
  const subscribers = {};

  function unsubscribe(event, callback) {
    const list = subscribers[event];
    if (!list) return;
    subscribers[event] = list.filter((cb) => cb !== callback);
  }

  function subscribe(event, callback) {
    (subscribers[event] ??= []).push(callback);
    return () => unsubscribe(event, callback);
  }

  function publish(event, data) {
    subscribers[event]?.forEach((cb) => cb(data));
  }

  return { subscribe, publish, unsubscribe, messages: MESSAGE };
})();

export default PubSub;
