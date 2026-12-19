import type { StateCreator } from 'zustand';
import type { AppState } from '../useAppStore';

export interface AlertState {
	errors: string[];
	warnings: string[];
	success: string[];
	infos: string[];
}

export interface AlertsSlice {
	alerts: AlertState;
	addError: (message: string) => void;
	addWarning: (message: string) => void;
	addSuccess: (message: string) => void;
	addInfo: (message: string) => void;
}

// Helper to remove message after timeout
// In Zustand, we can just use setTimeout in the action
const removeMessageAfterTimeout = (
	set: any,
	type: keyof AlertState,
	timeout = 3000
) => {
	setTimeout(() => {
		set((state: AppState) => {
			// We need to match the logic of removing the *first* item or similar
			// Legacy app used queue (push, shift).
			// Here we remove the oldest message (index 0)
			const newState = [...state.alerts[type]];
			if (newState.length > 0) {
				newState.shift();
			}
			return { alerts: { ...state.alerts, [type]: newState } };
		});
	}, timeout);
};

export const createAlertsSlice: StateCreator<
	AppState,
	[],
	[],
	AlertsSlice
> = (set) => ({
	alerts: {
		errors: [],
		warnings: [],
		success: [],
		infos: [],
	},
	addError: (message) => {
		set((state) => ({
			alerts: { ...state.alerts, errors: [...state.alerts.errors, message] },
		}));
		removeMessageAfterTimeout(set, 'errors');
	},
	addWarning: (message) => {
		set((state) => ({
			alerts: {
				...state.alerts,
				warnings: [...state.alerts.warnings, message],
			},
		}));
		removeMessageAfterTimeout(set, 'warnings');
	},
	addSuccess: (message) => {
		set((state) => ({
			alerts: { ...state.alerts, success: [...state.alerts.success, message] },
		}));
		removeMessageAfterTimeout(set, 'success');
	},
	addInfo: (message) => {
		set((state) => ({
			alerts: { ...state.alerts, infos: [...state.alerts.infos, message] },
		}));
		removeMessageAfterTimeout(set, 'infos');
	},
});
