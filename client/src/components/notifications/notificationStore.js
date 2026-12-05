
const listeners = new Set();
const timers = new Map();
const exitTimers = new Map();

let notifications = [];
let sequence = 0;

const DEFAULT_DURATION = {
  success: 4200,
  error: 6500,
  warning: 5500,
  info: 4200,
  loading: 0,
};

function publish() {
  listeners.forEach((listener) => listener());
}

function getNotifications() {
  return notifications;
}

function subscribe(listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function clearTimer(id) {
  const timer = timers.get(id);

  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
}

function dismiss(id) {
  if (id === undefined) {
    [...notifications].forEach((item) => dismiss(item.id));
    return;
  }

  const item = notifications.find((entry) => entry.id === id);

  if (!item || item.exiting) return;

  clearTimer(id);

  notifications = notifications.map((entry) =>
    entry.id === id
      ? { ...entry, exiting: true }
      : entry
  );

  publish();

  const exitTimer = setTimeout(() => {
    notifications = notifications.filter(
      (entry) => entry.id !== id
    );

    exitTimers.delete(id);
    publish();
  }, 260);

  exitTimers.set(id, exitTimer);
}

function scheduleDismiss(id, duration) {
  clearTimer(id);

  if (!duration || duration < 0) return;

  const timer = setTimeout(() => {
    dismiss(id);
  }, duration);

  timers.set(id, timer);
}

function notify(message, options = {}) {
  const type = options.type || "info";
  const id = ++sequence;

  const duration =
    options.duration ?? DEFAULT_DURATION[type] ?? 4200;

  const item = {
    id,
    type,
    title: options.title || "",
    message: String(message || ""),
    action: options.action || null,
    createdAt: Date.now(),
    duration,
  };

  notifications = [...notifications, item].slice(-4);

  publish();
  scheduleDismiss(id, duration);

  return id;
}

function update(id, changes = {}) {
  let updatedItem;

  notifications = notifications.map((item) => {
    if (item.id !== id) return item;

    updatedItem = { ...item, ...changes };
    return updatedItem;
  });

  if (!updatedItem) return;

  publish();

  if (updatedItem.duration === 0) {
    clearTimer(id);
  } else {
    scheduleDismiss(id, updatedItem.duration);
  }
}

function success(message, options = {}) {
  return notify(message, { ...options, type: "success" });
}

function error(message, options = {}) {
  return notify(message, { ...options, type: "error" });
}

function warning(message, options = {}) {
  return notify(message, { ...options, type: "warning" });
}

function info(message, options = {}) {
  return notify(message, { ...options, type: "info" });
}

function loading(message, options = {}) {
  return notify(message, {
    ...options,
    type: "loading",
    duration: 0,
  });
}

async function promise(promiseValue, messages = {}) {
  const id = loading(
    messages.loading || "Processing your request..."
  );

  try {
    const result = await promiseValue;

    update(id, {
      type: "success",
      title: messages.successTitle || "",
      message:
        typeof messages.success === "function"
          ? messages.success(result)
          : messages.success || "Completed successfully.",
      duration: messages.duration ?? DEFAULT_DURATION.success,
      action: messages.action || null,
    });

    return result;
  } catch (err) {
    update(id, {
      type: "error",
      title: messages.errorTitle || "",
      message:
        typeof messages.error === "function"
          ? messages.error(err)
          : messages.error ||
            err?.message ||
            "Something went wrong.",
      duration: messages.errorDuration ?? DEFAULT_DURATION.error,
    });

    throw err;
  }
}

export const toast = Object.assign(notify, {
  success,
  error,
  warning,
  info,
  loading,
  promise,
  dismiss,
});

export { subscribe, getNotifications };
