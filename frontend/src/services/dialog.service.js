
import pubSub from '@/lib/pubsub';

export const literals = {
  closeAccept: ['Cerrar', 'Aceptar'],
  noYes: ['No', 'Sí'],
  cancelYes: ['Cancelar', 'Sí'],
  cancelContinue: ['Cancelar', 'Continuar'],
  cancelDelete: ['Cancelar', 'Eliminar'],
  cancelUpdate: ['Cancelar', 'Actualizar'],
  cancelSave: ['Cancelar', 'Guardar'],
  cancelCreate: ['Cancelar', 'Crear']
  
};

let state = { stack: [], loading: 0 };
let nextId = 0;
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = () => state;

const top = () => state.stack[state.stack.length - 1];
const refresh = () => setState({ stack: [...state.stack] });

function show(options) {
  if(nextId === 0) pubSub.subscribe('auth:expired', () => dialogService.forceClose());
  const entry = {
    id: ++nextId,
    options,
    feedback: '',
    element: null,
    opened: false,
    busy: false,
    previousFocus: document.activeElement,
  };
  let timer;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    // Primero se quita de la pila, por si onClose abre otro diálogo
    setState({ stack: state.stack.filter((e) => e !== entry) });
    options.onClose?.();
  };

  // busy: el diálogo pasa detrás del backdrop y no admite interacción
  const setBusy = (busy) => {
    entry.busy = busy;
    refresh();
  };

  entry.instance = {
    setBusy,
    async runBusy(task) {
      setBusy(true);
      try {
        return await task();
      } finally {
        setBusy(false);
      }
    },
    close,
    canClose: () => !options.disableClose && !entry.busy,
    cancel: () => {
      options.onCancel?.();
      close();
    },
    confirm: async () => {
      if (entry.busy) return;
      entry.feedback = '';

      // texto: error, sigue abierto | false: sigue abierto | resto: cierra
      const finish = (result) => {
        if (typeof result === 'string' && result) entry.instance.setFeedback(result);
        else if (result !== false) close();
      };

      const values = entry.instance.getValues();
      const result = options.onConfirm?.(entry.instance, values);
      if (typeof result?.then !== 'function') return finish(result);

      setBusy(true);
      try {
        finish(await result);
      } catch (error) {
        entry.instance.setFeedback(error.message || String(error));
      } finally {
        setBusy(false);
      }
    },
    getContainer: () => entry.element,
    getValues: () => {
      const values = {};
      entry.element?.querySelectorAll('input[name], select[name], textarea[name]').forEach((el) => {
        if (el.type === 'radio' && !el.checked) return;
        values[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      });
      return values;
    },
    setFeedback: (text) => {
      entry.feedback = text;
      refresh();
    },
  };

  if (options.autoCloseMs) timer = setTimeout(close, options.autoCloseMs);
  setState({ stack: [...state.stack, entry] });
  return entry.instance;
}

function createRef(options) {
  let callback = null;
  const instance = show({
    ...options,
    onAfterOpen: (sender) => {
      options.onAfterOpen?.(sender);
      callback?.(sender);
    },
  });
  return { instance, afterOpen: (cb) => (callback = cb) };
}

const hideProgressBar = () => setState({ loading: Math.max(0, state.loading - 1) });

export const dialogService = {
  showProgressBar(duration) {
    setState({ loading: state.loading + 1 });
    if (duration > 0) setTimeout(hideProgressBar, duration);
  },
  hideProgressBar,
  showDialog: (options) => createRef({ showFooter: true, ...options }),
  showInfo: (message, options) => createRef({ ...options, message, icon: 'info', showFooter: false }),
  showSuccess: (message, options) =>
    createRef({ ...options, message, icon: 'check', showFooter: options?.showFooter || false }),
  showWarning: (message, options) => createRef({ ...options, message, icon: 'warning', showFooter: true }),
  showError: (message, options) => createRef({ ...options, message, icon: 'circle-x', showFooter: true }),
  showLoading: (message, options) =>
    createRef({ ...options, message, loading: true, disableClose: true, size: 'none' }),
  showQuestion: (message, options) =>
    createRef({ ...options, message, icon: 'question', showFooter: true, showConfirmButton: true }),

  confirm(message, options) {
    return new Promise((resolve) => {
      show({
        ...options,
        message,
        icon: 'question',
        showFooter: true,
        showConfirmButton: true,
        confirmButtonVariant: 'destructive',
        onConfirm: () => resolve(true),
        onCancel: () => resolve(false),
        // Escape y clic fuera también resuelven la promesa
        onClose: () => {
          resolve(false);
          options?.onClose?.();
        },
      });
    });
  },

  // Cierra el diálogo superior (aunque tenga disableClose)
  close() {
    const last = top();
    last?.instance.close();
    return last?.instance ?? null;
  },
  forceClose() {
    while (this.close()) { /* vaciar la pila */ }
  },
};
