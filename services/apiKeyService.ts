

const API_KEYS_STORAGE_KEY = 'np-ai-api-keys';

interface ApiKeys {
    [provider: string]: string;
}

// Helper function to safely parse JSON from localStorage
const getStoredKeys = (): ApiKeys => {
    if (typeof window === 'undefined') return {};
    try {
        const stored = localStorage.getItem(API_KEYS_STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        console.error('Could not parse API keys from localStorage', e);
        return {};
    }
};

// Helper function to safely stringify and set JSON to localStorage
const saveStoredKeys = (keys: ApiKeys): void => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(API_KEYS_STORAGE_KEY, JSON.stringify(keys));
    } catch (e) {
        console.error('Could not save API keys to localStorage', e);
    }
};

export const getAllApiKeys = (): ApiKeys => {
    return getStoredKeys();
};

export const getApiKey = (provider: string = 'google'): string => {
    const keys = getStoredKeys();
    const key = keys[provider] || '';

    // Fallback for Google AI key specifically
    if (provider === 'google' && !key && process.env.API_KEY) {
        return process.env.API_KEY;
    }

    return key;
};

export const setApiKey = (provider: string, key: string): void => {
    const keys = getStoredKeys();
    if (key) {
        keys[provider] = key;
    } else {
        delete keys[provider]; // Remove key if it's empty
    }
    saveStoredKeys(keys);
};


export const hasApiKey = (provider: string = 'google'): boolean => {
    return !!getApiKey(provider);
};

export const clearApiKey = (provider: string = 'google'): void => {
    const keys = getStoredKeys();
    delete keys[provider];
    saveStoredKeys(keys);
};

export const clearAllApiKeys = (): void => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.removeItem(API_KEYS_STORAGE_KEY);
    } catch (e) {
        console.error('Could not clear API keys from localStorage', e);
    }
};