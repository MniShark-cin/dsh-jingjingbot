import type { BridgePluginConfig } from '../types/index.js';
export declare class SettingsConflictError extends Error {
    code: string;
    constructor(message?: string);
}
export interface FormModelOptions {
    initialValues?: Partial<BridgePluginConfig>;
    revision?: number;
    baseDefaults?: Partial<BridgePluginConfig>;
}
export declare class NapCatFormModel {
    private initialValues;
    private draft;
    private revision;
    private baseDefaults;
    constructor(options?: FormModelOptions);
    setInitialValues(values: Partial<BridgePluginConfig>): void;
    setBaseDefaults(defaults: Partial<BridgePluginConfig>): void;
    markClean(): void;
    setRevision(revision: number): void;
    getRevision(): number;
    getDraft(): Partial<BridgePluginConfig>;
    setField<K extends keyof BridgePluginConfig>(key: K, value: BridgePluginConfig[K]): void;
    resetField<K extends keyof BridgePluginConfig>(key: K): void;
    isOverridden<K extends keyof BridgePluginConfig>(key: K): boolean;
    isDirty(): boolean;
    discard(): void;
    save(callbacks: {
        saveSettings: (values: Partial<BridgePluginConfig>, options: {
            expectedRevision: number;
        }) => Promise<{
            revision?: number;
        } | void>;
    }): Promise<void>;
}
