export class SettingsConflictError extends Error {
    code = 'SETTINGS_CONFLICT';
    constructor(message = 'Settings revision conflict') {
        super(message);
        this.name = 'SettingsConflictError';
    }
}
export class NapCatFormModel {
    initialValues;
    draft;
    revision;
    baseDefaults;
    constructor(options = {}) {
        this.initialValues = { ...options.initialValues };
        this.draft = { ...options.initialValues };
        this.revision = options.revision ?? 0;
        this.baseDefaults = { ...options.baseDefaults };
    }
    setInitialValues(values) {
        this.initialValues = { ...values };
        this.draft = { ...values };
    }
    setBaseDefaults(defaults) {
        this.baseDefaults = { ...defaults };
    }
    markClean() {
        this.initialValues = { ...this.draft };
    }
    setRevision(revision) {
        this.revision = revision;
    }
    getRevision() {
        return this.revision;
    }
    getDraft() {
        return this.draft;
    }
    setField(key, value) {
        this.draft[key] = value;
    }
    resetField(key) {
        if (this.baseDefaults[key] !== undefined) {
            this.draft[key] = this.baseDefaults[key];
        }
        else {
            delete this.draft[key];
        }
    }
    isOverridden(key) {
        const draftVal = this.draft[key];
        const defaultVal = this.baseDefaults[key];
        if (draftVal === undefined && defaultVal === undefined)
            return false;
        return draftVal !== defaultVal;
    }
    isDirty() {
        const keys = Array.from(new Set([...Object.keys(this.initialValues), ...Object.keys(this.draft)]));
        for (const key of keys) {
            const initVal = this.initialValues[key];
            const draftVal = this.draft[key];
            if (Array.isArray(initVal) || Array.isArray(draftVal)) {
                if (JSON.stringify(initVal || []) !== JSON.stringify(draftVal || [])) {
                    return true;
                }
            }
            else if (initVal !== draftVal) {
                return true;
            }
        }
        return false;
    }
    discard() {
        this.draft = { ...this.initialValues };
    }
    async save(callbacks) {
        const res = await callbacks.saveSettings(this.draft, {
            expectedRevision: this.revision,
        });
        if (res && typeof res.revision === 'number') {
            this.revision = res.revision;
        }
        this.initialValues = { ...this.draft };
    }
}
//# sourceMappingURL=model.js.map