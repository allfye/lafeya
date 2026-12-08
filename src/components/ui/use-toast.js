import * as React from 'react';

const TOAST_LIMIT = 3;
const TOAST_REMOVE_DELAY = 4000;

let count = 0;
function genId() {
    count = (count + 1) % Number.MAX_SAFE_INTEGER;
    return count.toString();
}

const listeners = [];
let memoryState = { toasts: [] };
const toastTimeouts = new Map();

function dispatch(action) {
    switch (action.type) {
        case 'ADD_TOAST': {
            const incomingKey = action.toast.dedupeKey;
            const existing = incomingKey
                ? memoryState.toasts.find((t) => t.open !== false && t.dedupeKey === incomingKey)
                : null;

            if (existing) {
                memoryState = {
                    ...memoryState,
                    toasts: memoryState.toasts.map((t) =>
                        t.id === existing.id ? { ...t, ...action.toast, id: existing.id, open: true } : t
                    ),
                };
            } else {
                memoryState = {
                    ...memoryState,
                    toasts: [action.toast, ...memoryState.toasts].slice(0, TOAST_LIMIT),
                };
            }
            break;
        }
        case 'UPDATE_TOAST':
            memoryState = {
                ...memoryState,
                toasts: memoryState.toasts.map((t) =>
                    t.id === action.toast.id ? { ...t, ...action.toast } : t
                ),
            };
            break;
        case 'DISMISS_TOAST': {
            const { toastId } = action;
            memoryState = {
                ...memoryState,
                toasts: memoryState.toasts.map((t) =>
                    t.id === toastId || toastId === undefined ? { ...t, open: false } : t
                ),
            };
            break;
        }
        case 'DISMISS_ERROR_TOASTS': {
            memoryState = {
                ...memoryState,
                toasts: memoryState.toasts.filter((t) => t.variant !== 'destructive'),
            };
            break;
        }
        case 'REMOVE_TOAST':
            if (action.toastId === undefined) {
                memoryState = { ...memoryState, toasts: [] };
            } else {
                memoryState = {
                    ...memoryState,
                    toasts: memoryState.toasts.filter((t) => t.id !== action.toastId),
                };
            }
            break;
    }

    listeners.forEach((listener) => {
        listener(memoryState);
    });
}

function addToRemoveQueue(toastId) {
    if (toastTimeouts.has(toastId)) {
        clearTimeout(toastTimeouts.get(toastId));
    }
    const timeout = setTimeout(() => {
        toastTimeouts.delete(toastId);
        dispatch({ type: 'REMOVE_TOAST', toastId });
    }, TOAST_REMOVE_DELAY);
    toastTimeouts.set(toastId, timeout);
}

export function toast({ key, ...props }) {
    const dedupeKey = key || `${props.variant || 'default'}::${props.title || ''}::${props.description || ''}`;
    const existing = memoryState.toasts.find((t) => t.open !== false && t.dedupeKey === dedupeKey);
    const id = existing ? existing.id : genId();

    const update = (nextProps) =>
        dispatch({
            type: 'UPDATE_TOAST',
            toast: { ...nextProps, id },
        });

    const dismiss = () => {
        dispatch({ type: 'DISMISS_TOAST', toastId: id });
        setTimeout(() => dispatch({ type: 'REMOVE_TOAST', toastId: id }), 200);
    };

    dispatch({
        type: 'ADD_TOAST',
        toast: {
            ...props,
            dedupeKey,
            id,
            open: true,
        },
    });

    addToRemoveQueue(id);

    return { id, dismiss, update };
}

export function dismissErrorToasts() {
    dispatch({ type: 'DISMISS_ERROR_TOASTS' });
}

export function useToast() {
    const [state, setState] = React.useState(memoryState);

    React.useEffect(() => {
        listeners.push(setState);
        return () => {
            const index = listeners.indexOf(setState);
            if (index > -1) {
                listeners.splice(index, 1);
            }
        };
    }, []);

    return {
        ...state,
        toast,
        dismiss: (toastId) => dispatch({ type: 'DISMISS_TOAST', toastId }),
        dismissErrorToasts,
    };
}
