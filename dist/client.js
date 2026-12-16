window.__ModuleLoader__.load({
  id: "dsh-jingjingbot",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  NapCatSettingsCard: () => NapCatSettingsCard,
  NapCatSettingsSection: () => NapCatSettingsSection,
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/client/card-styles.ts
var NAPCAT_CARD_CSS_ID = "dsh-jingjingbot/card.module.css";
var NAPCAT_CARD_CSS = `
.napcat_card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;list-style:none;margin:0;transition:border-color .16s,background .16s}
.napcat_card:hover{border-color:var(--dsw-alias-label-dimmed)}
.napcat_cardOpen{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-label-dimmed)}
.napcat_header{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:0 0;border:0;border-radius:12px;align-items:center;gap:12px;padding:14px 16px;display:flex}
.napcat_header:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.napcat_headText{flex-direction:column;flex:1;gap:4px;min-width:0;display:flex}
.napcat_name{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:1.4;margin:0}
.napcat_description{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5;margin:0}
.napcat_chevron{color:var(--dsw-alias-label-tertiary);flex:none;transition:transform .16s}
.napcat_chevronOpen{transform:rotate(180deg)}
.napcat_badgePending{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;flex:none;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}
.napcat_body{border-top:1px solid var(--dsw-alias-border-l2);margin:0 16px;padding-bottom:8px}
.napcat_footer{border-top:1px solid var(--dsw-alias-border-l2);justify-content:flex-end;align-items:center;gap:8px;padding:12px 0 4px;display:flex}
.napcat_failed{min-width:0;color:var(--dsw-alias-label-error);flex:1;margin:0;font-size:12px;line-height:1.5}
.napcat_discard,.napcat_save{appearance:none;font:inherit;cursor:pointer;border:1px solid transparent;border-radius:8px;padding:5px 14px;font-size:13px;line-height:1.5;white-space:nowrap;flex-shrink:0}
.napcat_discard{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);background:0 0}
.napcat_discard:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed)}
.napcat_save{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3)}
.napcat_discard:disabled,.napcat_save:disabled{opacity:.4;cursor:default}
.napcat_discard:focus-visible,.napcat_save:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.napcat_field{flex-direction:column;gap:6px;padding:12px 0;display:flex}
.napcat_field+.napcat_field{border-top:1px solid var(--dsw-alias-border-l2)}
.napcat_switchRow{flex-direction:row;align-items:center;justify-content:space-between;gap:8px}
.napcat_fieldHead{align-items:center;gap:8px;display:flex}
.napcat_fieldLabel{min-width:0;color:var(--dsw-alias-label-primary);flex:1;font-size:13px;font-weight:500;line-height:1.5}
.napcat_fieldBadges{align-items:center;gap:8px;display:inline-flex}
.napcat_fieldBadge{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}
.napcat_fieldBadgeMuted{white-space:nowrap;color:var(--dsw-alias-label-tertiary);border-radius:999px;padding:1px 8px;font-size:11px;line-height:17px}
.napcat_fieldReset{font:inherit;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;padding:0;font-size:12px;line-height:1.5}
.napcat_fieldReset:hover:not(:disabled){color:var(--dsw-alias-label-primary)}
.napcat_fieldReset:disabled{cursor:default}
.napcat_input{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);height:34px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:8px;padding:0 12px;font-size:13px;line-height:1.5}
.napcat_textarea{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);min-height:72px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:8px;padding:8px 12px;font-size:13px;line-height:1.5;resize:vertical}
.napcat_input:focus-visible,.napcat_textarea:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-1px}
.napcat_input:disabled,.napcat_textarea:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}
.napcat_inputInvalid{border-color:var(--dsw-alias-label-error)}
.napcat_invalid{color:var(--dsw-alias-label-error);margin:0;font-size:12px;line-height:1.5}
.napcat_hint{color:var(--dsw-alias-label-tertiary);margin:0;font-size:12px;line-height:1.5}
.napcat_checkbox{accent-color:var(--dsw-alias-brand-primary);width:18px;height:18px;cursor:pointer;flex:none}
.napcat_checkbox:disabled{cursor:default;opacity:.4}
.napcat_tabBar{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l2);padding:8px 0 0;margin:0;overflow-x:auto}
.napcat_tab{appearance:none;background:0 0;border:none;border-bottom:2px solid transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;font-weight:500;line-height:1.5;padding:6px 12px 8px;cursor:pointer;border-radius:6px 6px 0 0;transition:color .16s,border-color .16s;white-space:nowrap}
.napcat_tab:hover:not(:disabled){color:var(--dsw-alias-label-primary)}
.napcat_tabActive{color:var(--dsw-alias-label-primary);font-weight:600;border-bottom-color:var(--dsw-alias-brand-primary)}
.napcat_tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-1px}
.napcat_tabPanel{display:flex;flex-direction:column}
.napcat_tabPanelHidden{display:none !important}
.napcat_section{display:flex;flex-direction:column;width:100%;min-height:0;flex:1;padding:4px 0 24px;box-sizing:border-box}
.napcat_sectionHead{margin-bottom:16px;display:flex;flex-direction:column;gap:6px}
.napcat_sectionTitleRow{display:flex;align-items:center;gap:12px}
.napcat_sectionTitle{color:var(--dsw-alias-label-primary);font-size:20px;font-weight:600;line-height:1.4;margin:0}
.napcat_sectionDescription{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5;margin:0}
.napcat_sectionBody{display:flex;flex-direction:column;flex:1}
.napcat_faceUploadBar{display:flex;align-items:center;gap:10px;padding:12px 0;flex-wrap:wrap}
.napcat_faceGallery{margin-top:16px;display:flex;flex-direction:column;gap:12px;border-top:1px solid var(--dsw-alias-border-l2);padding-top:12px}
.napcat_faceGalleryHead{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
.napcat_faceGalleryTitle{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);margin:0}
.napcat_faceGallerySub{font-size:12px;color:var(--dsw-alias-label-tertiary);margin:0}
.napcat_faceGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(115px,1fr));column-gap:12px;row-gap:16px}
.napcat_faceCard{position:relative;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:8px;padding:8px;text-align:center;transition:border-color .16s,background .16s}
.napcat_faceCard:hover{border-color:var(--dsw-alias-label-dimmed);background:var(--dsw-alias-bg-layer-2)}
.napcat_faceCardPreview{height:72px;display:flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-tertiary);overflow:hidden;border-radius:6px;background:var(--dsw-alias-bg-layer-2)}
.napcat_faceCardImg{max-width:100%;max-height:100%;object-fit:contain}
.napcat_faceCardTitle{font-size:12px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:6px}
.napcat_faceCardActions{position:absolute;top:6px;right:6px;display:flex;gap:4px}
.napcat_faceActionBtn{appearance:none;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);border-radius:4px;cursor:pointer;padding:3px;display:inline-flex;align-items:center;justify-content:center;transition:color .16s,border-color .16s}
.napcat_faceActionBtn:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed)}
.napcat_faceActionDelete:hover{color:var(--dsw-alias-label-error);border-color:var(--dsw-alias-label-error)}
.napcat_faceInlineEditor{margin-top:8px;padding:6px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:6px;display:flex;flex-direction:column;gap:6px}
.napcat_faceEmpty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 16px;color:var(--dsw-alias-label-tertiary);gap:8px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}
.napcat_faceEmptyText{font-size:12px;color:var(--dsw-alias-label-tertiary);margin:0}
.napcat_modalOverlay{position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;backdrop-filter:blur(2px)}
.napcat_modalPanel{background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;box-shadow:0 20px 40px rgba(0,0,0,.45);width:100%;max-width:500px;overflow:hidden;display:flex;flex-direction:column}
.napcat_modalHead{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--dsw-alias-border-l2)}
.napcat_modalTitle{font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary);margin:0}
.napcat_modalClose{appearance:none;background:0 0;border:none;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:16px;line-height:1;padding:4px;border-radius:4px}
.napcat_modalClose:hover{color:var(--dsw-alias-label-primary)}
.napcat_modalBody{padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px}
.napcat_modalPreviewBox{width:100%;max-height:220px;height:220px;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-3);border:1px solid var(--dsw-alias-border-l2);border-radius:8px;overflow:hidden;padding:8px;box-sizing:border-box}
.napcat_modalPreviewImg{max-width:100%;max-height:100%;object-fit:contain}
.napcat_modalFooterRow{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:12px 16px;border-top:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);box-sizing:border-box}
`;
function injectCardStyles() {
  if (typeof document === "undefined") return;
  const selector = `style[data-plugin-css=${JSON.stringify(NAPCAT_CARD_CSS_ID)}]`;
  if (document.querySelector(selector) !== null) return;
  const tag = document.createElement("style");
  tag.dataset.pluginCss = NAPCAT_CARD_CSS_ID;
  tag.textContent = NAPCAT_CARD_CSS;
  document.head.appendChild(tag);
}
var cardStyle = {
  card: "napcat_card",
  cardOpen: "napcat_cardOpen",
  header: "napcat_header",
  headText: "napcat_headText",
  name: "napcat_name",
  description: "napcat_description",
  chevron: "napcat_chevron",
  chevronOpen: "napcat_chevronOpen",
  badgePending: "napcat_badgePending",
  body: "napcat_body",
  tabBar: "napcat_tabBar",
  tab: "napcat_tab",
  tabActive: "napcat_tabActive",
  tabPanel: "napcat_tabPanel",
  tabPanelHidden: "napcat_tabPanelHidden",
  footer: "napcat_footer",
  failed: "napcat_failed",
  discard: "napcat_discard",
  save: "napcat_save"
};
var sectionStyle = {
  section: "napcat_section",
  head: "napcat_sectionHead",
  titleRow: "napcat_sectionTitleRow",
  title: "napcat_sectionTitle",
  description: "napcat_sectionDescription",
  body: "napcat_sectionBody",
  tabBar: "napcat_tabBar",
  tab: "napcat_tab",
  tabActive: "napcat_tabActive",
  tabPanel: "napcat_tabPanel",
  tabPanelHidden: "napcat_tabPanelHidden",
  footer: "napcat_footer",
  failed: "napcat_failed",
  discard: "napcat_discard",
  save: "napcat_save",
  badgePending: "napcat_badgePending"
};
var fieldStyle = {
  field: "napcat_field",
  head: "napcat_fieldHead",
  label: "napcat_fieldLabel",
  badges: "napcat_fieldBadges",
  badge: "napcat_fieldBadge",
  badgeMuted: "napcat_fieldBadgeMuted",
  reset: "napcat_fieldReset",
  input: "napcat_input",
  textarea: "napcat_textarea",
  inputInvalid: "napcat_inputInvalid",
  invalid: "napcat_invalid",
  hint: "napcat_hint",
  checkbox: "napcat_checkbox"
};
var faceStyle = {
  uploadBar: "napcat_faceUploadBar",
  gallery: "napcat_faceGallery",
  galleryHead: "napcat_faceGalleryHead",
  galleryTitle: "napcat_faceGalleryTitle",
  gallerySub: "napcat_faceGallerySub",
  grid: "napcat_faceGrid",
  card: "napcat_faceCard",
  cardPreview: "napcat_faceCardPreview",
  cardImg: "napcat_faceCardImg",
  cardTitle: "napcat_faceCardTitle",
  cardActions: "napcat_faceCardActions",
  actionBtn: "napcat_faceActionBtn",
  actionDelete: "napcat_faceActionDelete",
  inlineEditor: "napcat_faceInlineEditor",
  empty: "napcat_faceEmpty",
  emptyText: "napcat_faceEmptyText",
  modalOverlay: "napcat_modalOverlay",
  modalPanel: "napcat_modalPanel",
  modalHead: "napcat_modalHead",
  modalTitle: "napcat_modalTitle",
  modalClose: "napcat_modalClose",
  modalBody: "napcat_modalBody",
  modalPreviewBox: "napcat_modalPreviewBox",
  modalPreviewImg: "napcat_modalPreviewImg",
  modalFooterRow: "napcat_modalFooterRow"
};

// src/client/icons.tsx
var DshPrimitives = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
var import_jsx_runtime = require("react/jsx-runtime");
function IconUpload(props) {
  const size = props.size ?? 14;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" }) });
}
function IconEdit(props) {
  const size = props.size ?? 14;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" }) });
}
function IconPlus(props) {
  const size = props.size ?? 14;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", { x1: "12", y1: "5", x2: "12", y2: "19" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", { x1: "5", y1: "12", x2: "19", y2: "12" })
  ] });
}
function IconTrash(props) {
  const size = props.size ?? 14;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.75", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" }) });
}
function IconBan(props) {
  const size = props.size ?? 32;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "12", cy: "12", r: "10" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", { x1: "4.93", y1: "4.93", x2: "19.07", y2: "19.07" })
  ] });
}
function resolveChevronDownIcon() {
  try {
    const P = DshPrimitives;
    if (typeof P?.IconChevronDownOutlineMedium === "function") return P.IconChevronDownOutlineMedium;
    if (typeof P?.IconChevronDownOutlineRegular === "function") return P.IconChevronDownOutlineRegular;
  } catch {
  }
  return () => null;
}
var SafeIconChevronDown = resolveChevronDownIcon();

// src/client/use-card-state.ts
var import_react = require("react");

// src/client/model.ts
var SettingsConflictError = class extends Error {
  code = "SETTINGS_CONFLICT";
  constructor(message = "Settings revision conflict") {
    super(message);
    this.name = "SettingsConflictError";
  }
};
var NapCatFormModel = class {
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
    if (this.baseDefaults[key] !== void 0) {
      this.draft[key] = this.baseDefaults[key];
    } else {
      delete this.draft[key];
    }
  }
  isOverridden(key) {
    const draftVal = this.draft[key];
    const defaultVal = this.baseDefaults[key];
    if (draftVal === void 0 && defaultVal === void 0) return false;
    return draftVal !== defaultVal;
  }
  isDirty() {
    const keys = Array.from(
      /* @__PURE__ */ new Set([...Object.keys(this.initialValues), ...Object.keys(this.draft)])
    );
    for (const key of keys) {
      const initVal = this.initialValues[key];
      const draftVal = this.draft[key];
      if (Array.isArray(initVal) || Array.isArray(draftVal)) {
        if (JSON.stringify(initVal || []) !== JSON.stringify(draftVal || [])) {
          return true;
        }
      } else if (initVal !== draftVal) {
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
      expectedRevision: this.revision
    });
    if (res && typeof res.revision === "number") {
      this.revision = res.revision;
    }
    this.initialValues = { ...this.draft };
  }
};

// src/client/utils.ts
function formatArrayToString(arr) {
  if (!Array.isArray(arr)) return "";
  return arr.join(", ");
}
function parseStringToArray(str) {
  return str.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean);
}

// src/client/use-card-state.ts
function useCardState(props, fallbackBaseDefaults) {
  const isSection = props.layoutMode === "section";
  const [expandedState, setExpandedState] = (0, import_react.useState)(props.initialExpanded ?? false);
  const expanded = isSection ? true : expandedState;
  const setExpanded = (0, import_react.useCallback)(
    (exp) => {
      if (!isSection) setExpandedState(exp);
    },
    [isSection]
  );
  const [activeTabState, setActiveTabState] = (0, import_react.useState)(
    props.initialTab ?? "connection"
  );
  const activeTab = props.activeTab ?? activeTabState;
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [errorMessage, setErrorMessage] = (0, import_react.useState)(null);
  const [, setRerenderKey] = (0, import_react.useState)(0);
  const activeTabRef = (0, import_react.useRef)(activeTab);
  activeTabRef.current = activeTab;
  const errRef = (0, import_react.useRef)(errorMessage);
  errRef.current = errorMessage;
  const savingRef = (0, import_react.useRef)(saving);
  savingRef.current = saving;
  const expandedRef = (0, import_react.useRef)(expanded);
  expandedRef.current = expanded;
  const updateError = (msg) => {
    errRef.current = msg;
    setErrorMessage(msg);
  };
  const model = (0, import_react.useMemo)(() => {
    return new NapCatFormModel({
      initialValues: props.initialConfig || {},
      revision: props.revision ?? 0,
      baseDefaults: props.baseDefaults || fallbackBaseDefaults
    });
  }, [props.initialConfig, props.baseDefaults, fallbackBaseDefaults]);
  const [adminsInput, setAdminsInput] = (0, import_react.useState)(
    () => formatArrayToString(props.initialConfig?.admins)
  );
  const [aliasesInput, setAliasesInput] = (0, import_react.useState)(
    () => formatArrayToString(props.initialConfig?.aliases)
  );
  (0, import_react.useEffect)(() => {
    if (props.revision !== void 0) {
      model.setRevision(props.revision);
    }
  }, [props.revision, model]);
  (0, import_react.useEffect)(() => {
    setAdminsInput(formatArrayToString(props.initialConfig?.admins));
    setAliasesInput(formatArrayToString(props.initialConfig?.aliases));
  }, [props.initialConfig]);
  const forceUpdate = (0, import_react.useCallback)(() => {
    setRerenderKey((k) => k + 1);
  }, []);
  const isExternalControlled = Boolean(
    props.initialConfig && Object.keys(props.initialConfig).length > 0 || props.onSaveSettings
  );
  const [remoteLoaded, setRemoteLoaded] = (0, import_react.useState)(false);
  const [remoteLoading, setRemoteLoading] = (0, import_react.useState)(false);
  const [remoteLoadError, setRemoteLoadError] = (0, import_react.useState)(null);
  const [remoteHasSecret, setRemoteHasSecret] = (0, import_react.useState)(false);
  const loadRemoteConfig = (0, import_react.useCallback)(async () => {
    setRemoteLoading(true);
    setRemoteLoadError(null);
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/config");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data?.ok) {
        if (data.config) {
          model.setInitialValues(data.config);
          setAdminsInput(formatArrayToString(data.config.admins));
          setAliasesInput(formatArrayToString(data.config.aliases));
        }
        if (data.baseDefaults) {
          model.setBaseDefaults(data.baseDefaults);
        }
        setRemoteHasSecret(Boolean(data.hasSecret));
        setRemoteLoaded(true);
        forceUpdate();
      } else {
        throw new Error(data?.error || "Failed to load configuration");
      }
    } catch (err) {
      console.warn("[dsh-jingjingbot] Failed to fetch remote config:", err);
      setRemoteLoadError(err?.message || "\u52A0\u8F7D\u914D\u7F6E\u5931\u8D25");
    } finally {
      setRemoteLoading(false);
    }
  }, [model, forceUpdate]);
  (0, import_react.useEffect)(() => {
    if (!isExternalControlled && !remoteLoaded) {
      void loadRemoteConfig();
    }
  }, [isExternalControlled, remoteLoaded, loadRemoteConfig]);
  const handleTabClick = (tabId) => {
    activeTabRef.current = tabId;
    setActiveTabState(tabId);
    props.onTabChange?.(tabId);
    forceUpdate();
  };
  const handleFieldChange = (key, val) => {
    model.setField(key, val);
    updateError(null);
    forceUpdate();
  };
  const handleAdminsChange = (raw) => {
    setAdminsInput(raw);
    model.setField("admins", parseStringToArray(raw));
    updateError(null);
    forceUpdate();
  };
  const handleAliasesChange = (raw) => {
    setAliasesInput(raw);
    model.setField("aliases", parseStringToArray(raw));
    updateError(null);
    forceUpdate();
  };
  const handleResetField = (key) => {
    model.resetField(key);
    if (key === "admins") setAdminsInput(formatArrayToString(model.getDraft().admins));
    if (key === "aliases") setAliasesInput(formatArrayToString(model.getDraft().aliases));
    forceUpdate();
  };
  const handleDiscard = () => {
    model.discard();
    setAdminsInput(formatArrayToString(model.getDraft().admins));
    setAliasesInput(formatArrayToString(model.getDraft().aliases));
    updateError(null);
    forceUpdate();
  };
  const handleSave = async () => {
    savingRef.current = true;
    setSaving(true);
    updateError(null);
    try {
      if (props.onSaveSettings) {
        await model.save({ saveSettings: props.onSaveSettings });
      } else {
        const dirtyDraft = model.getDraft();
        const res = await fetch("/plugins/dsh-jingjingbot/config", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(dirtyDraft)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!data?.ok) throw new Error(data?.error || "\u4FDD\u5B58\u5931\u8D25");
        if (data.hasSecret !== void 0) setRemoteHasSecret(Boolean(data.hasSecret));
        model.markClean();
      }
      forceUpdate();
    } catch (err) {
      if (err instanceof SettingsConflictError || err?.code === "SETTINGS_CONFLICT") {
        updateError("\u4FDD\u5B58\u51B2\u7A81: \u914D\u7F6E\u5DF2\u88AB\u5176\u4ED6\u6807\u7B7E\u9875\u4FEE\u6539\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002");
      } else {
        updateError(err?.message || "\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u914D\u7F6E");
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const draft = model.getDraft();
  const isDirty = model.isDirty();
  const blocked = !isDirty || saving;
  const hasSecret = Boolean(props.hasSecret ?? remoteHasSecret);
  const controller = {
    get activeTab() {
      return activeTabRef.current;
    },
    setActiveTab: handleTabClick,
    model,
    get expanded() {
      return expandedRef.current;
    },
    setExpanded: (exp) => {
      expandedRef.current = exp;
      setExpanded(exp);
    },
    get isDirty() {
      return model.isDirty();
    },
    get saving() {
      return savingRef.current;
    },
    get errorMessage() {
      return errRef.current;
    },
    handleFieldChange,
    handleAdminsChange,
    handleAliasesChange,
    handleResetField,
    handleDiscard,
    handleSave
  };
  if (props.controllerRef) {
    if (typeof props.controllerRef === "function") {
      props.controllerRef(controller);
    } else {
      props.controllerRef.current = controller;
    }
  }
  return {
    expanded,
    setExpanded,
    activeTab,
    handleTabClick,
    model,
    draft,
    saving,
    errorMessage,
    updateError,
    adminsInput,
    aliasesInput,
    isDirty,
    blocked,
    hasSecret,
    remoteLoading,
    remoteLoadError,
    handleFieldChange,
    handleAdminsChange,
    handleAliasesChange,
    handleResetField,
    handleDiscard,
    handleSave
  };
}

// src/client/error-boundary.tsx
var import_react2 = __toESM(require("react"), 1);
var import_jsx_runtime2 = require("react/jsx-runtime");
var SectionErrorBoundary = class extends import_react2.default.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("[dsh-jingjingbot] Section render error:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { padding: "24px", color: "#ff6b6b" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: "QQ NapCat \u8BBE\u7F6E\u52A0\u8F7D\u5F02\u5E38" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { style: { whiteSpace: "pre-wrap", fontSize: "12px" }, children: this.state.error?.stack || this.state.error?.message || String(this.state.error) })
      ] });
    }
    return this.props.children;
  }
};

// src/client/fields.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function ValueField(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: fieldStyle.field, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: fieldStyle.head, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("label", { htmlFor: props.id, className: fieldStyle.label, children: props.label }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: fieldStyle.badges, children: props.overridden && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }),
        props.onReset && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: fieldStyle.reset,
            disabled: props.disabled,
            onClick: props.onReset,
            children: "\u91CD\u7F6E"
          }
        )
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "input",
      {
        id: props.id,
        type: props.numeric ? "number" : "text",
        className: fieldStyle.input,
        placeholder: props.placeholder,
        value: props.value,
        disabled: props.disabled,
        onChange: (e) => props.onChange(e.target.value)
      }
    ),
    props.hint && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: fieldStyle.hint, children: props.hint })
  ] });
}
function TextAreaField(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: fieldStyle.field, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: fieldStyle.head, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("label", { htmlFor: props.id, className: fieldStyle.label, children: props.label }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: fieldStyle.badges, children: props.overridden && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }),
        props.onReset && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            className: fieldStyle.reset,
            disabled: props.disabled,
            onClick: props.onReset,
            children: "\u91CD\u7F6E"
          }
        )
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "textarea",
      {
        id: props.id,
        className: fieldStyle.textarea,
        placeholder: props.placeholder,
        value: props.value,
        disabled: props.disabled,
        onChange: (e) => props.onChange(e.target.value)
      }
    ),
    props.hint && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: fieldStyle.hint, children: props.hint })
  ] });
}
function SwitchField(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: [fieldStyle.field, "napcat_switchRow"].join(" "), children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { flex: 1, minWidth: 0 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: fieldStyle.head, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("label", { htmlFor: props.id, className: fieldStyle.label, children: props.label }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: fieldStyle.badges, children: props.overridden && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }),
          props.onReset && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              className: fieldStyle.reset,
              disabled: props.disabled,
              onClick: props.onReset,
              children: "\u91CD\u7F6E"
            }
          )
        ] }) })
      ] }),
      props.hint && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: fieldStyle.hint, children: props.hint })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "input",
      {
        id: props.id,
        type: "checkbox",
        className: fieldStyle.checkbox,
        checked: props.checked,
        disabled: props.disabled,
        onChange: (e) => props.onChange(e.target.checked)
      }
    )
  ] });
}

// src/constants/index.ts
var DEFAULT_WS_PORT = 8080;
var DEFAULT_MEMORY_GUIDANCE = "\u8BB0\u5FC6\u5DE5\u5177\u89C4\u5219\uFF1A\u65E5\u5E38\u5BF9\u8BDD\u4E0D\u5FC5\u6BCF\u8F6E\u90FD\u8C03\u7528\u8BB0\u5FC6\u5DE5\u5177\uFF08create_memory\u3001edit_memory\uFF09\uFF0C\u4F46\u5728\u7528\u6237\u660E\u786E\u8981\u6C42\u8BB0\u4F4F/\u4FEE\u6539\u8BBE\u5B9A\uFF0C\u6216\u4EA4\u6D41\u4E2D\u63D0\u70BC\u51FA\u957F\u671F\u7A33\u5B9A\u4E8B\u5B9E\u4E0E\u504F\u597D\u65F6\uFF0C\u5E94\u5F53\u8C03\u7528\uFF1B\u4E25\u7981\u8BB0\u5F55\u7410\u788E\u6D41\u6C34\u8D26\uFF1B\u82E5\u4E0A\u4E0B\u6587\u5FEB\u7167\u63D0\u793A\u753B\u50CF\u672A\u5B8C\u5168\u5C55\u793A\uFF0C\u53EF\u6309\u9700\u4F7F\u7528 read_memory \u67E5\u8BE2\u3002";
var DEFAULT_BEHAVIOR = "## \u4EA4\u4E92\u4E0E\u8F93\u51FA\u89C4\u8303\n- \u6D88\u606F\u6392\u7248\uFF1AQQ \u4E0D\u652F\u6301\u590D\u6742\u7684 Markdown \u683C\u5F0F\uFF0C\u8BF7\u4E25\u683C\u4F7F\u7528\u6E05\u6670\u7684\u7EAF\u6587\u672C\u7ED3\u6784\u6392\u7248\uFF0C\u907F\u514D\u8F93\u51FA\u591A\u4F59\u7684 Markdown \u6807\u8BB0\u8BED\u6CD5\u3002\n- \u6D88\u606F\u4E0B\u53D1\uFF1A\u5411\u7528\u6237\u56DE\u590D\u6D88\u606F\u3001\u544A\u77E5\u7ED3\u8BBA\u6216\u540C\u6B65\u957F\u4EFB\u52A1\u8FDB\u5C55\u65F6\uFF0C\u5FC5\u987B\u8C03\u7528 send_qq_message \u5DE5\u5177\u3002\u8BF7\u5C06\u6B63\u6587\u5B8C\u6574\u4F20\u5165 text \u53C2\u6570\uFF0C\u5E76\u6839\u636E\u9700\u8981\u663E\u5F0F\u4F20\u5165 reply_to\uFF08\u5F15\u7528\u76EE\u6807\u6D88\u606F ID\uFF09\u4E0E at_user\uFF08\u827E\u7279\u76EE\u6807 QQ\uFF09\u3002\u4E25\u7981\u5728\u76F4\u63A5\u56DE\u590D\u4E2D\u91CD\u590D\u8F93\u51FA\u5DF2\u53D1\u9001\u7684\u6B63\u6587\u5185\u5BB9\u3002\n- \u7528\u6237\u63D0\u95EE\u4E0E\u6289\u62E9\uFF1A\u82E5\u9700\u8981\u7528\u6237\u6F84\u6E05\u9700\u6C42\u3001\u63D0\u4F9B\u7F3A\u5931\u4FE1\u606F\u6216\u5728\u591A\u9009\u9879\u4E2D\u8FDB\u884C\u6289\u62E9\u786E\u8BA4\uFF0C\u53EF\u8C03\u7528\u5B98\u65B9 ask_user_question \u5DE5\u5177\u53D1\u8D77\u7ED3\u6784\u5316\u4EA4\u4E92\u3002\n- \u6587\u4EF6\u4E0E\u8868\u60C5\uFF1A\u751F\u6210\u6216\u9700\u53D1\u9001\u7ED9\u7528\u6237\u7684\u6587\u4EF6/\u56FE\u7247\u5FC5\u987B\u4FDD\u5B58\u5230\u672C\u5730\u6301\u4E45\u5316\u8DEF\u5F84\u6216\u5171\u4EAB\u76EE\u5F55\uFF0C\u5E76\u8C03\u7528 send_file \u4E0B\u53D1\uFF1B\u53D1\u9001\u8868\u60C5\u5305\u8BF7\u8C03\u7528 send_face\u3002\n- \u6D88\u606F\u64A4\u56DE\uFF1A\u82E5\u53D1\u73B0\u53D1\u9519\u5185\u5BB9\u3001\u4EA7\u751F\u5E7B\u89C9\uFF0C\u6216\u88AB\u7528\u6237\u6307\u51FA\u8981\u6C42\u64A4\u56DE\uFF0C\u6216\u5728\u5177\u5907\u7BA1\u7406\u5458\u6743\u9650\u65F6\u9700\u8981\u5904\u7F6E\u8FDD\u89C4\u53D1\u8A00\uFF0C\u53EF\u8C03\u7528 recall_message \u64A4\u56DE\u6307\u5B9A\u6D88\u606F\uFF08\u4F20\u5165 message_id\uFF09\u3002\u53D7 QQ \u5E73\u53F0\u65F6\u9650\uFF08\u5982\u666E\u901A\u6D88\u606F 2 \u5206\u949F\uFF09\u4E0E\u6743\u9650\u9650\u5236\uFF0C\u82E5\u8D85\u8FC7\u65F6\u9650\u6216\u65E0\u6743\u64A4\u56DE\u5C06\u5982\u5B9E\u62A5\u9519\u3002\n- " + DEFAULT_MEMORY_GUIDANCE;

// src/client/tabs/ConnectionTab.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function ConnectionTab(props) {
  const {
    active,
    draft,
    model,
    saving,
    hasSecret,
    adminsInput,
    aliasesInput,
    onFieldChange,
    onResetField,
    onAdminsChange,
    onAliasesChange
  } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-connection",
      "data-testid": "napcat-tabpanel-connection",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-connection",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ValueField,
          {
            id: "napcat-ws-port",
            label: "WebSocket \u76D1\u542C\u7AEF\u53E3 (ws_port)",
            hint: "NapCat \u8FDE\u63A5\u7684\u53CD\u5411 WebSocket \u670D\u52A1\u7AEF\u7AEF\u53E3 (\u9ED8\u8BA4 8080)",
            placeholder: "8080",
            numeric: true,
            value: String(draft.ws_port ?? DEFAULT_WS_PORT),
            disabled: saving,
            overridden: model.isOverridden("ws_port"),
            onReset: () => onResetField("ws_port"),
            onChange: (val) => onFieldChange("ws_port", parseInt(val, 10) || DEFAULT_WS_PORT)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ValueField,
          {
            id: "napcat-ws-token",
            label: "WebSocket \u9274\u6743 Token (ws_token) *",
            hint: hasSecret ? "\u5F53\u524D\u5DF2\u914D\u7F6E\u9274\u6743 Token\uFF1B\u7559\u7A7A\u4FDD\u5B58\u5C06\u4FDD\u7559\u73B0\u6709 Token\uFF0C\u8F93\u5165\u65B0\u503C\u5C06\u8986\u76D6\u66F4\u65B0" : "NapCat \u8BF7\u6C42 Authorization \u5934 Bearer Token \u9274\u6743 (\u5FC5\u586B\uFF0C\u7A7A\u7740\u76F4\u63A5\u62D2\u7EDD\u8FDE\u63A5)",
            placeholder: hasSecret ? "\u5DF2\u914D\u7F6E\uFF08\u5DF2\u8131\u654F\uFF0C\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8\uFF09" : "\u5FC5\u586B\uFF0C\u8BF7\u8F93\u5165\u4E0E NapCat \u4E00\u81F4\u7684 Token",
            value: draft.ws_token || "",
            disabled: saving,
            overridden: model.isOverridden("ws_token"),
            onReset: () => onResetField("ws_token"),
            onChange: (val) => onFieldChange("ws_token", val)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ValueField,
          {
            id: "napcat-bot-qq",
            label: "Bot \u81EA\u8EAB QQ \u53F7 (bot_qq)",
            hint: "\u673A\u5668\u4EBA\u7684 QQ \u53F7\uFF0C\u7528\u4E8E\u8FC7\u6EE4\u81EA\u6211\u6D88\u606F\u5FAA\u73AF\u4E0E At \u5524\u9192\u7CBE\u51C6\u6BD4\u5BF9",
            placeholder: "\u4F8B\u5982: 3889001234",
            value: draft.bot_qq || "",
            disabled: saving,
            overridden: model.isOverridden("bot_qq"),
            onReset: () => onResetField("bot_qq"),
            onChange: (val) => onFieldChange("bot_qq", val)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ValueField,
          {
            id: "napcat-admins",
            label: "\u7BA1\u7406\u5458 QQ \u767D\u540D\u5355 (admins)",
            hint: "\u62E5\u6709\u659C\u6760\u547D\u4EE4\u6267\u884C\u6743\u9650\u7684 QQ \u53F7\u5217\u8868\uFF08\u652F\u6301\u82F1\u6587\u9017\u53F7\u3001\u4E2D\u6587\u9017\u53F7\u6216\u7A7A\u683C\u5206\u9694\uFF09",
            placeholder: "\u4F8B\u5982: 10001, 10002",
            value: adminsInput,
            disabled: saving,
            overridden: model.isOverridden("admins"),
            onReset: () => onResetField("admins"),
            onChange: onAdminsChange
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ValueField,
          {
            id: "napcat-aliases",
            label: "Bot \u5524\u9192\u522B\u540D\u5217\u8868 (aliases)",
            hint: "\u7FA4\u804A\u4E2D\u524D\u7F00\u70B9\u540D\u5524\u9192\u673A\u5668\u4EBA\u7684\u522B\u540D\u5217\u8868\uFF08\u652F\u6301\u82F1\u6587\u9017\u53F7\u3001\u4E2D\u6587\u9017\u53F7\u6216\u7A7A\u683C\u5206\u9694\uFF09",
            placeholder: "\u4F8B\u5982: \u52A9\u624B, bot, \u5C0F\u660E",
            value: aliasesInput,
            disabled: saving,
            overridden: model.isOverridden("aliases"),
            onReset: () => onResetField("aliases"),
            onChange: onAliasesChange
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          ValueField,
          {
            id: "napcat-image-ttl",
            label: "\u591A\u5A92\u4F53\u6587\u4EF6\u7F13\u5B58 TTL \u5929\u6570 (image_ttl_days)",
            hint: "\u63A5\u6536\u4E0E\u751F\u6210\u7684\u56FE\u7247/\u6587\u4EF6\u5728\u672C\u5730\u7684\u4FDD\u7559\u5929\u6570\uFF0C\u8FC7\u671F\u5B9A\u65F6\u81EA\u52A8\u6E05\u7406 (\u9ED8\u8BA4 7)",
            placeholder: "7",
            numeric: true,
            value: String(draft.image_ttl_days ?? 7),
            disabled: saving,
            overridden: model.isOverridden("image_ttl_days"),
            onReset: () => onResetField("image_ttl_days"),
            onChange: (val) => onFieldChange("image_ttl_days", parseInt(val, 10) || 7)
          }
        )
      ]
    }
  );
}

// src/client/tabs/PersonaTab.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
function PersonaTab(props) {
  const { active, draft, model, saving, onFieldChange, onResetField } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-persona",
      "data-testid": "napcat-tabpanel-persona",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-persona",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          TextAreaField,
          {
            id: "napcat-persona",
            label: "\u52A9\u624B\u4EBA\u683C\u8BBE\u5B9A (persona)",
            hint: "\u6CE8\u5165 Agent \u52A8\u6001 System Prompt \u7684\u89D2\u8272\u8BBE\u5B9A (\u4FDD\u62A4\u9759\u6001 KV \u7F13\u5B58)",
            placeholder: "\u4F8B\u5982: \u4F60\u662F\u4E00\u4E2A\u8FD0\u884C\u5728 QQ \u7FA4\u5185\u7684\u667A\u80FD\u7F16\u7A0B\u52A9\u7406...",
            value: draft.persona || "",
            disabled: saving,
            overridden: model.isOverridden("persona"),
            onReset: () => onResetField("persona"),
            onChange: (val) => onFieldChange("persona", val)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          TextAreaField,
          {
            id: "napcat-behavior",
            label: "\u884C\u4E3A\u51C6\u5219 (behavior)",
            hint: "\u6CE8\u5165 Agent \u52A8\u6001 System Prompt \u7684\u884C\u4E3A\u51C6\u5219\u4E0E\u56DE\u7B54\u98CE\u683C\u8981\u6C42",
            placeholder: "\u4F8B\u5982: \u56DE\u7B54\u8BF7\u7B80\u6D01\u6709\u529B\uFF0C\u907F\u514D\u5197\u957F\u4EE3\u7801\uFF0C\u5FC5\u8981\u65F6\u4E3B\u52A8\u8C03\u7528 read_chat_history...",
            value: draft.behavior || "",
            disabled: saving,
            overridden: model.isOverridden("behavior"),
            onReset: () => onResetField("behavior"),
            onChange: (val) => onFieldChange("behavior", val)
          }
        )
      ]
    }
  );
}

// src/client/tabs/ProactiveTab.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function ProactiveTab(props) {
  const { active, draft, model, saving, onFieldChange, onResetField } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-proactive",
      "data-testid": "napcat-tabpanel-proactive",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-proactive",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          ValueField,
          {
            id: "napcat-proactive-buffer-size",
            label: "\u6ED1\u52A8\u7A97\u53E3\u4FDD\u7559\u6761\u6570 (proactive_buffer_size)",
            hint: "\u7FA4\u804A\u6D88\u606F\u6ED1\u52A8\u7A97\u53E3\u961F\u5217\u6700\u5927\u4FDD\u7559\u6761\u6570 (\u9ED8\u8BA4 10 \u6761)\uFF0C\u4E3A\u88AB\u52A8\u5524\u9192\u4E0E\u4E3B\u52A8\u56DE\u590D\u5171\u540C\u63D0\u4F9B\u77ED\u7A0B\u524D\u5E8F\u4E0A\u4E0B\u6587",
            placeholder: "10",
            numeric: true,
            value: String(draft.proactive_buffer_size ?? 10),
            disabled: saving,
            overridden: model.isOverridden("proactive_buffer_size"),
            onReset: () => onResetField("proactive_buffer_size"),
            onChange: (val) => onFieldChange("proactive_buffer_size", parseInt(val, 10) || 10)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: fieldStyle.field, children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: fieldStyle.head, children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "napcat-new-message-behavior", className: fieldStyle.label, children: "\u65B0\u6D88\u606F\u884C\u4E3A (new_message_behavior)" }),
            model.isOverridden("new_message_behavior") && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: fieldStyle.badges, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                "button",
                {
                  type: "button",
                  className: fieldStyle.reset,
                  onClick: () => onResetField("new_message_behavior"),
                  children: "\u91CD\u7F6E"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
            "select",
            {
              id: "napcat-new-message-behavior",
              className: fieldStyle.input,
              disabled: saving,
              value: draft.new_message_behavior || "steer",
              onChange: (e) => onFieldChange("new_message_behavior", e.target.value),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "steer", children: "\u53CA\u65F6\u63D2\u8BDD (steer) - \u7B49\u5F85\u5F53\u524D Step \u5B8C\u6210\u540E\u7ACB\u5373\u63A5\u7EB3\u65B0\u6D88\u606F\u5E76\u8C03\u6574\u884C\u52A8" }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "queue", children: "\u52A0\u5165\u961F\u5217 (queue) - \u7B49\u5F85\u5F53\u524D\u8F6E\u6B21\uFF08Turn\uFF09\u5B8C\u5168\u7ED3\u675F\u540E\u4F9D\u6B21\u6392\u961F\u6267\u884C" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: fieldStyle.hint, children: "\u4E00\u8F6E Agent \u5FAA\u73AF\u6B63\u5728\u8FDB\u884C\u65F6\u6536\u5230\u65B0\u6D88\u606F\u7684\u5904\u7406\u884C\u4E3A\u3002\u5728\u5373\u65F6\u804A\u5929\u573A\u666F\u4E0B\u63A8\u8350\u201C\u53CA\u65F6\u63D2\u8BDD\u201D\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          SwitchField,
          {
            id: "napcat-proactive-reply-enabled",
            label: "\u542F\u7528\u7FA4\u804A\u4E3B\u52A8\u56DE\u590D (proactive_reply_enabled)",
            hint: "\u7FA4\u804A\u4E3B\u52A8\u56DE\u590D\u603B\u5F00\u5173\u3002\u5173\u95ED\u65F6\uFF0C\u666E\u901A\u6D88\u606F\u6982\u7387\u63D2\u8BDD\u4E0E\u6F5C\u6C34\u8D85\u65F6\u5524\u9192\u5168\u90E8\u505C\u7528",
            checked: draft.proactive_reply_enabled ?? false,
            disabled: saving,
            overridden: model.isOverridden("proactive_reply_enabled"),
            onReset: () => onResetField("proactive_reply_enabled"),
            onChange: (checked) => onFieldChange("proactive_reply_enabled", checked)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          ValueField,
          {
            id: "napcat-proactive-interval-mins",
            label: "\u4E3B\u52A8\u56DE\u590D\u8F6E\u8BE2\u95F4\u9694 (proactive_interval_mins)",
            hint: "\u5B9A\u671F\u5DE1\u68C0\u7FA4\u804A\u6D88\u606F\u7684\u7A97\u53E3\u671F\u65F6\u957F (\u5355\u4F4D: \u5206\u949F\uFF0C\u9ED8\u8BA4 3)",
            placeholder: "3",
            numeric: true,
            value: String(draft.proactive_interval_mins ?? 3),
            disabled: saving || !draft.proactive_reply_enabled,
            overridden: model.isOverridden("proactive_interval_mins"),
            onReset: () => onResetField("proactive_interval_mins"),
            onChange: (val) => onFieldChange("proactive_interval_mins", parseInt(val, 10) || 3)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          SwitchField,
          {
            id: "napcat-proactive-only-text",
            label: "\u4EC5\u56DE\u590D\u6587\u672C\u5185\u5BB9 (proactive_only_text)",
            hint: draft.proactive_reply_enabled ? "\u5F00\u542F\u540E\uFF08\u7EAF\u6587\u672C\u6A21\u578B\u90E8\u7F72\uFF09\uFF1A\u53EA\u6709\u7EAF\u6587\u672C\u6D88\u606F\u4F1A\u89E6\u53D1\u4E3B\u52A8\u56DE\u590D\uFF1B\u89C6\u9891/\u56FE\u7247/\u8868\u60C5\u5305\u7B49\u591A\u6A21\u6001\u6D88\u606F\u4E00\u5F8B\u4E0D\u4E3B\u52A8\u56DE\u590D" : "\u9700\u5148\u5F00\u542F\u4E0A\u65B9\u7684\u300C\u542F\u7528\u7FA4\u804A\u4E3B\u52A8\u56DE\u590D\u300D\u603B\u5F00\u5173",
            checked: draft.proactive_only_text ?? false,
            disabled: saving || !draft.proactive_reply_enabled,
            overridden: model.isOverridden("proactive_only_text"),
            onReset: () => onResetField("proactive_only_text"),
            onChange: (checked) => onFieldChange("proactive_only_text", checked)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          SwitchField,
          {
            id: "napcat-proactive-idle-enabled",
            label: "\u6F5C\u6C34\u8D85\u65F6\u4E3B\u52A8\u5524\u9192 (proactive_idle_enabled)",
            hint: draft.proactive_reply_enabled ? "\u7FA4\u804A\u957F\u65F6\u95F4\u6CA1\u6709\u65B0\u6D88\u606F\u65F6\uFF0C\u4E3B\u52A8\u5524\u9192 Agent \u5728\u7FA4\u5185\u53D1\u8A00" : "\u9700\u5148\u5F00\u542F\u4E0A\u65B9\u7684\u300C\u542F\u7528\u7FA4\u804A\u4E3B\u52A8\u56DE\u590D\u300D\u603B\u5F00\u5173",
            checked: draft.proactive_idle_enabled ?? false,
            disabled: saving || !draft.proactive_reply_enabled,
            overridden: model.isOverridden("proactive_idle_enabled"),
            onReset: () => onResetField("proactive_idle_enabled"),
            onChange: (checked) => onFieldChange("proactive_idle_enabled", checked)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          ValueField,
          {
            id: "napcat-proactive-idle-timeout",
            label: "\u6F5C\u6C34\u65F6\u957F\u9608\u503C (proactive_idle_timeout_mins)",
            hint: "\u7FA4\u804A\u8FDE\u7EED\u65E0\u4EBA\u53D1\u8A00\u8FBE\u5230\u8BE5\u5206\u949F\u6570\u540E\u89E6\u53D1\u4E3B\u52A8\u5524\u9192 (\u5355\u4F4D: \u5206\u949F\uFF0C\u9ED8\u8BA4 120)",
            placeholder: "120",
            numeric: true,
            value: String(draft.proactive_idle_timeout_mins ?? 120),
            disabled: saving || !draft.proactive_reply_enabled || !draft.proactive_idle_enabled,
            overridden: model.isOverridden("proactive_idle_timeout_mins"),
            onReset: () => onResetField("proactive_idle_timeout_mins"),
            onChange: (val) => onFieldChange("proactive_idle_timeout_mins", parseInt(val, 10) || 120)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          SwitchField,
          {
            id: "napcat-proactive-night-dnd",
            label: "\u591C\u95F4\u514D\u6253\u6270\u6A21\u5F0F (proactive_night_dnd)",
            hint: "\u6BCF\u65E5 23:00 \u81F3\u6B21\u65E5 08:00 \u671F\u95F4\u6682\u505C\u4E00\u5207\u4E3B\u52A8\u56DE\u590D\u4E0E\u6F5C\u6C34\u5192\u6CE1",
            checked: draft.proactive_night_dnd ?? true,
            disabled: saving || !draft.proactive_reply_enabled,
            overridden: model.isOverridden("proactive_night_dnd"),
            onReset: () => onResetField("proactive_night_dnd"),
            onChange: (checked) => onFieldChange("proactive_night_dnd", checked)
          }
        )
      ]
    }
  );
}

// src/client/tabs/SecurityTab/BlacklistSection.tsx
var import_react3 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
function BlacklistSection(props) {
  const { draft, onFieldChange } = props;
  const [isAddingPrivateBlacklist, setIsAddingPrivateBlacklist] = (0, import_react3.useState)(false);
  const [newPrivateBlacklistId, setNewPrivateBlacklistId] = (0, import_react3.useState)("");
  const [isAddingGroupBlacklist, setIsAddingGroupBlacklist] = (0, import_react3.useState)(false);
  const [newGroupBlacklistId, setNewGroupBlacklistId] = (0, import_react3.useState)("");
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { padding: "8px 0 12px" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h4", { style: { margin: "4px 0 6px", fontSize: "14px", fontWeight: 600, color: "var(--dsw-alias-label-primary)" }, children: "\u53D1\u8A00\u9ED1\u540D\u5355" }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: fieldStyle.hint, style: { margin: "0 0 12px" }, children: "\u88AB\u62C9\u9ED1\u7684\u79C1\u804A\u7528\u6237\u6216\u7FA4\u804A\uFF0C\u6D88\u606F\u6B63\u5E38\u5165\u5E93\u8BB0\u5F55\u4F9B\u5F52\u6863\u5BA1\u8BA1\uFF0C\u4F46\u6C38\u8FDC\u963B\u65AD\u5524\u9192\u4E0E\u6240\u6709\u56DE\u590D\uFF08\u7BA1\u7406\u5458\u4EA6\u4E0D\u8C41\u514D\uFF09\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { fontSize: "13px", fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: "\u79C1\u804A\u9ED1\u540D\u5355" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "button",
          {
            type: "button",
            className: `napcat-security-add-private-blacklist-btn ${faceStyle.actionBtn}`,
            title: "\u6DFB\u52A0\u79C1\u804A\u9ED1\u540D\u5355",
            disabled: isAddingPrivateBlacklist,
            onClick: () => {
              setIsAddingPrivateBlacklist(true);
              setNewPrivateBlacklistId("");
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(IconPlus, { size: 12 })
          }
        )
      ] }),
      isAddingPrivateBlacklist && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
        "div",
        {
          style: {
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "input",
              {
                type: "text",
                placeholder: "QQ \u53F7 (\u5982: 1000000003)",
                value: newPrivateBlacklistId,
                onChange: (e) => setNewPrivateBlacklistId(e.target.value),
                className: fieldStyle.input,
                style: { flex: 1, height: "30px", fontSize: "12px" },
                autoFocus: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", flexShrink: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  style: { height: "30px", padding: "0 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    setIsAddingPrivateBlacklist(false);
                    setNewPrivateBlacklistId("");
                  },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.save,
                  style: { height: "30px", padding: "0 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    const id = newPrivateBlacklistId.trim();
                    if (!id) return;
                    const list = [...draft.private_blacklist || []];
                    if (!list.some((item) => (typeof item === "string" ? item : item.id) === id)) {
                      list.push({ id });
                      onFieldChange("private_blacklist", list);
                    }
                    setIsAddingPrivateBlacklist(false);
                    setNewPrivateBlacklistId("");
                  },
                  children: "\u4FDD\u5B58"
                }
              )
            ] })
          ]
        }
      ),
      (draft.private_blacklist || []).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: "6px" }, children: (draft.private_blacklist || []).map((item, idx) => {
        const id = typeof item === "string" ? item : item.id;
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 10px",
              border: "1px solid var(--dsw-alias-border-l2)",
              borderRadius: "8px",
              background: "var(--dsw-alias-bg-layer-2)",
              fontSize: "12px"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: id }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                  title: "\u79FB\u9664\u9ED1\u540D\u5355",
                  onClick: () => {
                    const list = (draft.private_blacklist || []).filter((i) => (typeof i === "string" ? i : i.id) !== id);
                    onFieldChange("private_blacklist", list);
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(IconTrash, { size: 12 })
                }
              )
            ]
          },
          id + "-" + idx
        );
      }) }) : !isAddingPrivateBlacklist ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" }, children: "\u6682\u65E0\u79C1\u804A\u9ED1\u540D\u5355" }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { fontSize: "13px", fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: "\u7FA4\u804A\u9ED1\u540D\u5355" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "button",
          {
            type: "button",
            className: `napcat-security-add-group-blacklist-btn ${faceStyle.actionBtn}`,
            title: "\u6DFB\u52A0\u7FA4\u804A\u9ED1\u540D\u5355",
            disabled: isAddingGroupBlacklist,
            onClick: () => {
              setIsAddingGroupBlacklist(true);
              setNewGroupBlacklistId("");
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(IconPlus, { size: 12 })
          }
        )
      ] }),
      isAddingGroupBlacklist && /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
        "div",
        {
          style: {
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "input",
              {
                type: "text",
                placeholder: "\u7FA4\u53F7 (\u5982: 8000000001)",
                value: newGroupBlacklistId,
                onChange: (e) => setNewGroupBlacklistId(e.target.value),
                className: fieldStyle.input,
                style: { flex: 1, height: "30px", fontSize: "12px" },
                autoFocus: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", flexShrink: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  style: { height: "30px", padding: "0 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    setIsAddingGroupBlacklist(false);
                    setNewGroupBlacklistId("");
                  },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.save,
                  style: { height: "30px", padding: "0 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    const id = newGroupBlacklistId.trim();
                    if (!id) return;
                    const list = [...draft.group_blacklist || []];
                    if (!list.some((item) => (typeof item === "string" ? item : item.id) === id)) {
                      list.push({ id });
                      onFieldChange("group_blacklist", list);
                    }
                    setIsAddingGroupBlacklist(false);
                    setNewGroupBlacklistId("");
                  },
                  children: "\u4FDD\u5B58"
                }
              )
            ] })
          ]
        }
      ),
      (draft.group_blacklist || []).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: "6px" }, children: (draft.group_blacklist || []).map((item, idx) => {
        const id = typeof item === "string" ? item : item.id;
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 10px",
              border: "1px solid var(--dsw-alias-border-l2)",
              borderRadius: "8px",
              background: "var(--dsw-alias-bg-layer-2)",
              fontSize: "12px"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: id }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "button",
                {
                  type: "button",
                  className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                  title: "\u79FB\u9664\u9ED1\u540D\u5355",
                  onClick: () => {
                    const list = (draft.group_blacklist || []).filter((i) => (typeof i === "string" ? i : i.id) !== id);
                    onFieldChange("group_blacklist", list);
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(IconTrash, { size: 12 })
                }
              )
            ]
          },
          id + "-" + idx
        );
      }) }) : !isAddingGroupBlacklist ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" }, children: "\u6682\u65E0\u7FA4\u804A\u9ED1\u540D\u5355" }) : null
    ] })
  ] });
}

// src/client/tabs/SecurityTab/SessionPermissionSection.tsx
var import_react4 = require("react");
var import_jsx_runtime8 = require("react/jsx-runtime");
function SessionPermissionSection(props) {
  const { draft, saving, onFieldChange } = props;
  const [isAddingPrivatePermOverride, setIsAddingPrivatePermOverride] = (0, import_react4.useState)(false);
  const [newPrivatePermOverrideId, setNewPrivatePermOverrideId] = (0, import_react4.useState)("");
  const [newPrivatePermOverrideLevel, setNewPrivatePermOverrideLevel] = (0, import_react4.useState)("workspace-write");
  const [isAddingGroupPermOverride, setIsAddingGroupPermOverride] = (0, import_react4.useState)(false);
  const [newGroupPermOverrideId, setNewGroupPermOverrideId] = (0, import_react4.useState)("");
  const [newGroupPermOverrideLevel, setNewGroupPermOverrideLevel] = (0, import_react4.useState)("workspace-write");
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { padding: "12px 0", borderTop: "1px solid var(--dsw-alias-border-l2)" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("h4", { style: { margin: "4px 0 6px", fontSize: "14px", fontWeight: 600, color: "var(--dsw-alias-label-primary)" }, children: "\u65B0\u5EFA\u4F1A\u8BDD\u6743\u9650\u6A21\u5F0F" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("p", { className: fieldStyle.hint, style: { margin: "0 0 12px" }, children: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD (agents.create \u6216 /\u65B0\u5EFA \u6307\u4EE4) \u7684\u521D\u59CB DSH \u6743\u9650\u9884\u8BBE\u3002\u5DF2\u6709\u4F1A\u8BDD\u70ED\u6062\u590D\u4E0D\u5F3A\u884C\u8986\u76D6\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: fieldStyle.field, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "napcat-session-permission-private-default", className: fieldStyle.label, children: "\u79C1\u804A\u65B0\u5EFA\u4F1A\u8BDD\u9ED8\u8BA4\u6743\u9650 (session_permission_private_default)" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "select",
        {
          id: "napcat-session-permission-private-default",
          className: fieldStyle.input,
          disabled: saving,
          value: draft.session_permission_private_default || "workspace-write",
          onChange: (e) => onFieldChange("session_permission_private_default", e.target.value),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199 (workspace-write) [\u9ED8\u8BA4]" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "read-only", children: "\u53EA\u8BFB (read-only)" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "danger-full-access", children: "\u5B8C\u5168 (danger-full-access)" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { fontSize: "13px", fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: "\u79C1\u804A\u6743\u9650\u4F8B\u5916\u8986\u76D6" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          "button",
          {
            type: "button",
            className: `napcat-security-add-private-perm-btn ${faceStyle.actionBtn}`,
            title: "\u6DFB\u52A0\u79C1\u804A\u6743\u9650\u4F8B\u5916",
            disabled: isAddingPrivatePermOverride,
            onClick: () => {
              setIsAddingPrivatePermOverride(true);
              setNewPrivatePermOverrideId("");
              setNewPrivatePermOverrideLevel("workspace-write");
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconPlus, { size: 12 })
          }
        )
      ] }),
      isAddingPrivatePermOverride && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "div",
        {
          style: {
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                type: "text",
                placeholder: "QQ \u53F7 (\u5982: 1000000003)",
                value: newPrivatePermOverrideId,
                onChange: (e) => setNewPrivatePermOverrideId(e.target.value),
                className: fieldStyle.input,
                style: { flex: 1, height: "30px", fontSize: "12px" },
                autoFocus: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
              "select",
              {
                value: newPrivatePermOverrideLevel,
                onChange: (e) => setNewPrivatePermOverrideLevel(e.target.value),
                className: fieldStyle.input,
                style: { width: "130px", height: "30px", fontSize: "12px", flexShrink: 0 },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199" }),
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "read-only", children: "\u53EA\u8BFB" }),
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "danger-full-access", children: "\u5B8C\u5168" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", flexShrink: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  style: { height: "30px", padding: "0 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    setIsAddingPrivatePermOverride(false);
                    setNewPrivatePermOverrideId("");
                  },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.save,
                  style: { height: "30px", padding: "0 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    const id = newPrivatePermOverrideId.trim();
                    if (!id) return;
                    const list = [...draft.session_permission_overrides || []];
                    const existingIdx = list.findIndex((i) => i.id === id && i.type === "user");
                    const item = { id, type: "user", permission: newPrivatePermOverrideLevel };
                    if (existingIdx >= 0) {
                      list[existingIdx] = item;
                    } else {
                      list.push(item);
                    }
                    onFieldChange("session_permission_overrides", list);
                    setIsAddingPrivatePermOverride(false);
                    setNewPrivatePermOverrideId("");
                  },
                  children: "\u4FDD\u5B58"
                }
              )
            ] })
          ]
        }
      ),
      (draft.session_permission_overrides || []).filter((i) => i.type === "user").length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: "6px" }, children: (draft.session_permission_overrides || []).filter((i) => i.type === "user").map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            fontSize: "12px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: item.id }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { style: { marginLeft: "8px", color: "var(--dsw-alias-brand-primary)" }, children: item.permission })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "button",
              {
                type: "button",
                className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                title: "\u79FB\u9664\u6743\u9650\u4F8B\u5916",
                onClick: () => {
                  const list = (draft.session_permission_overrides || []).filter((i) => !(i.id === item.id && i.type === "user"));
                  onFieldChange("session_permission_overrides", list);
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconTrash, { size: 12 })
              }
            )
          ]
        },
        item.id + "-user-" + idx
      )) }) : !isAddingPrivatePermOverride ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" }, children: "\u6682\u65E0\u79C1\u804A\u6743\u9650\u4F8B\u5916" }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: fieldStyle.field, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("label", { htmlFor: "napcat-session-permission-group-default", className: fieldStyle.label, children: "\u7FA4\u804A\u65B0\u5EFA\u4F1A\u8BDD\u9ED8\u8BA4\u6743\u9650 (session_permission_group_default)" }),
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "select",
        {
          id: "napcat-session-permission-group-default",
          className: fieldStyle.input,
          disabled: saving,
          value: draft.session_permission_group_default || "read-only",
          onChange: (e) => onFieldChange("session_permission_group_default", e.target.value),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "read-only", children: "\u53EA\u8BFB (read-only) [\u9ED8\u8BA4\uFF0C\u5B89\u5168\u63A8\u8350]" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199 (workspace-write)" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "danger-full-access", children: "\u5B8C\u5168 (danger-full-access)" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { fontSize: "13px", fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: "\u7FA4\u804A\u6743\u9650\u4F8B\u5916\u8986\u76D6" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          "button",
          {
            type: "button",
            className: `napcat-security-add-group-perm-btn ${faceStyle.actionBtn}`,
            title: "\u6DFB\u52A0\u7FA4\u804A\u6743\u9650\u4F8B\u5916",
            disabled: isAddingGroupPermOverride,
            onClick: () => {
              setIsAddingGroupPermOverride(true);
              setNewGroupPermOverrideId("");
              setNewGroupPermOverrideLevel("workspace-write");
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconPlus, { size: 12 })
          }
        )
      ] }),
      isAddingGroupPermOverride && /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "div",
        {
          style: {
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                type: "text",
                placeholder: "\u7FA4\u53F7 (\u5982: 8000000001)",
                value: newGroupPermOverrideId,
                onChange: (e) => setNewGroupPermOverrideId(e.target.value),
                className: fieldStyle.input,
                style: { flex: 1, height: "30px", fontSize: "12px" },
                autoFocus: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
              "select",
              {
                value: newGroupPermOverrideLevel,
                onChange: (e) => setNewGroupPermOverrideLevel(e.target.value),
                className: fieldStyle.input,
                style: { width: "130px", height: "30px", fontSize: "12px", flexShrink: 0 },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199" }),
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "read-only", children: "\u53EA\u8BFB" }),
                  /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("option", { value: "danger-full-access", children: "\u5B8C\u5168" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", flexShrink: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  style: { height: "30px", padding: "0 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    setIsAddingGroupPermOverride(false);
                    setNewGroupPermOverrideId("");
                  },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.save,
                  style: { height: "30px", padding: "0 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    const id = newGroupPermOverrideId.trim();
                    if (!id) return;
                    const list = [...draft.session_permission_overrides || []];
                    const existingIdx = list.findIndex((i) => i.id === id && i.type === "group");
                    const item = { id, type: "group", permission: newGroupPermOverrideLevel };
                    if (existingIdx >= 0) {
                      list[existingIdx] = item;
                    } else {
                      list.push(item);
                    }
                    onFieldChange("session_permission_overrides", list);
                    setIsAddingGroupPermOverride(false);
                    setNewGroupPermOverrideId("");
                  },
                  children: "\u4FDD\u5B58"
                }
              )
            ] })
          ]
        }
      ),
      (draft.session_permission_overrides || []).filter((i) => i.type === "group").length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: "6px" }, children: (draft.session_permission_overrides || []).filter((i) => i.type === "group").map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            fontSize: "12px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: item.id }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { style: { marginLeft: "8px", color: "var(--dsw-alias-brand-primary)" }, children: item.permission })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "button",
              {
                type: "button",
                className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                title: "\u79FB\u9664\u6743\u9650\u4F8B\u5916",
                onClick: () => {
                  const list = (draft.session_permission_overrides || []).filter((i) => !(i.id === item.id && i.type === "group"));
                  onFieldChange("session_permission_overrides", list);
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconTrash, { size: 12 })
              }
            )
          ]
        },
        item.id + "-group-" + idx
      )) }) : !isAddingGroupPermOverride ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" }, children: "\u6682\u65E0\u7FA4\u804A\u6743\u9650\u4F8B\u5916" }) : null
    ] })
  ] });
}

// src/client/tabs/SecurityTab/CodingToolsSection.tsx
var import_react5 = require("react");
var import_jsx_runtime9 = require("react/jsx-runtime");
function CodingToolsSection(props) {
  const { draft, model, saving, onFieldChange, onResetField } = props;
  const [isAddingPrivateCodingOverride, setIsAddingPrivateCodingOverride] = (0, import_react5.useState)(false);
  const [newPrivateCodingOverrideId, setNewPrivateCodingOverrideId] = (0, import_react5.useState)("");
  const [newPrivateCodingOverrideEnabled, setNewPrivateCodingOverrideEnabled] = (0, import_react5.useState)(true);
  const [isAddingGroupCodingOverride, setIsAddingGroupCodingOverride] = (0, import_react5.useState)(false);
  const [newGroupCodingOverrideId, setNewGroupCodingOverrideId] = (0, import_react5.useState)("");
  const [newGroupCodingOverrideEnabled, setNewGroupCodingOverrideEnabled] = (0, import_react5.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { padding: "12px 0 8px", borderTop: "1px solid var(--dsw-alias-border-l2)" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h4", { style: { margin: "4px 0 6px", fontSize: "14px", fontWeight: 600, color: "var(--dsw-alias-label-primary)" }, children: "Coding \u5DE5\u5177\u7EC4\u88C5\u8F7D" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: fieldStyle.hint, style: { margin: "0 0 12px" }, children: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u88C5\u8F7D 5 \u4E2A\u5DE5\u7A0B\u7F16\u7801\u5DE5\u5177 (bash/pwsh/read/write/edit)\u3002\u5173\u95ED\u53EF\u5F7B\u5E95\u9694\u79BB\u9AD8\u5371\u64CD\u4F5C\u5E76\u5927\u5E45\u8282\u7701 Token\uFF08\u89C6\u89C9\u8BC6\u56FE read_image \u4E0E\u76EE\u5F55\u611F\u77E5 working_directory \u4F5C\u4E3A\u53EA\u8BFB\u5DE5\u5177\u59CB\u7EC8\u4FDD\u7559\uFF09\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      SwitchField,
      {
        id: "napcat-coding-tools-private-default",
        label: "\u79C1\u804A\u9ED8\u8BA4\u88C5\u8F7D Coding \u5DE5\u5177\u7EC4 (coding_tools_private_default)",
        hint: "\u79C1\u804A\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u9ED8\u8BA4\u5305\u542B\u5DE5\u7A0B\u4E0E\u7EC8\u7AEF\u5DE5\u5177 (\u9ED8\u8BA4\u5F00\u542F)",
        checked: Boolean(draft.coding_tools_private_default ?? true),
        disabled: saving,
        overridden: model.isOverridden("coding_tools_private_default"),
        onReset: () => onResetField("coding_tools_private_default"),
        onChange: (checked) => onFieldChange("coding_tools_private_default", checked)
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px", marginTop: "8px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { fontSize: "13px", fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: "\u79C1\u804A Coding \u5DE5\u5177\u4F8B\u5916\u8986\u76D6" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          "button",
          {
            type: "button",
            className: `napcat-security-add-private-coding-btn ${faceStyle.actionBtn}`,
            title: "\u6DFB\u52A0\u79C1\u804A\u5DE5\u5177\u4F8B\u5916",
            disabled: isAddingPrivateCodingOverride,
            onClick: () => {
              setIsAddingPrivateCodingOverride(true);
              setNewPrivateCodingOverrideId("");
              setNewPrivateCodingOverrideEnabled(true);
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconPlus, { size: 12 })
          }
        )
      ] }),
      isAddingPrivateCodingOverride && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
        "div",
        {
          style: {
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "input",
              {
                type: "text",
                placeholder: "QQ \u53F7 (\u5982: 1000000003)",
                value: newPrivateCodingOverrideId,
                onChange: (e) => setNewPrivateCodingOverrideId(e.target.value),
                className: fieldStyle.input,
                style: { flex: 1, height: "30px", fontSize: "12px" },
                autoFocus: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
              "select",
              {
                value: newPrivateCodingOverrideEnabled ? "true" : "false",
                onChange: (e) => setNewPrivateCodingOverrideEnabled(e.target.value === "true"),
                className: fieldStyle.input,
                style: { width: "90px", height: "30px", fontSize: "12px", flexShrink: 0 },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("option", { value: "true", children: "\u5F00\u542F" }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("option", { value: "false", children: "\u5173\u95ED" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", flexShrink: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  style: { height: "30px", padding: "0 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    setIsAddingPrivateCodingOverride(false);
                    setNewPrivateCodingOverrideId("");
                  },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.save,
                  style: { height: "30px", padding: "0 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    const id = newPrivateCodingOverrideId.trim();
                    if (!id) return;
                    const list = [...draft.coding_tools_overrides || []];
                    const existingIdx = list.findIndex((i) => i.id === id && i.type === "user");
                    const item = { id, type: "user", enabled: newPrivateCodingOverrideEnabled };
                    if (existingIdx >= 0) {
                      list[existingIdx] = item;
                    } else {
                      list.push(item);
                    }
                    onFieldChange("coding_tools_overrides", list);
                    setIsAddingPrivateCodingOverride(false);
                    setNewPrivateCodingOverrideId("");
                  },
                  children: "\u4FDD\u5B58"
                }
              )
            ] })
          ]
        }
      ),
      (draft.coding_tools_overrides || []).filter((i) => i.type === "user").length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: "6px" }, children: (draft.coding_tools_overrides || []).filter((i) => i.type === "user").map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            fontSize: "12px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: item.id }),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { style: { marginLeft: "8px", color: item.enabled ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-label-error)" }, children: item.enabled ? "\u5DF2\u5F00\u542F" : "\u5DF2\u5173\u95ED" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "button",
              {
                type: "button",
                className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                title: "\u79FB\u9664\u5DE5\u5177\u4F8B\u5916",
                onClick: () => {
                  const list = (draft.coding_tools_overrides || []).filter((i) => !(i.id === item.id && i.type === "user"));
                  onFieldChange("coding_tools_overrides", list);
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconTrash, { size: 12 })
              }
            )
          ]
        },
        item.id + "-user-" + idx
      )) }) : !isAddingPrivateCodingOverride ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" }, children: "\u6682\u65E0\u79C1\u804A Coding \u5DE5\u5177\u4F8B\u5916" }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      SwitchField,
      {
        id: "napcat-coding-tools-group-default",
        label: "\u7FA4\u804A\u9ED8\u8BA4\u88C5\u8F7D Coding \u5DE5\u5177\u7EC4 (coding_tools_group_default)",
        hint: "\u7FA4\u804A\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u9ED8\u8BA4\u5305\u542B\u5DE5\u7A0B\u4E0E\u7EC8\u7AEF\u5DE5\u5177 (\u9ED8\u8BA4\u5173\u95ED\uFF0C\u5B89\u5168\u63A8\u8350)",
        checked: Boolean(draft.coding_tools_group_default ?? false),
        disabled: saving,
        overridden: model.isOverridden("coding_tools_group_default"),
        onReset: () => onResetField("coding_tools_group_default"),
        onChange: (checked) => onFieldChange("coding_tools_group_default", checked)
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { fontSize: "13px", fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: "\u7FA4\u804A Coding \u5DE5\u5177\u4F8B\u5916\u8986\u76D6" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
          "button",
          {
            type: "button",
            className: `napcat-security-add-group-coding-btn ${faceStyle.actionBtn}`,
            title: "\u6DFB\u52A0\u7FA4\u804A\u5DE5\u5177\u4F8B\u5916",
            disabled: isAddingGroupCodingOverride,
            onClick: () => {
              setIsAddingGroupCodingOverride(true);
              setNewGroupCodingOverrideId("");
              setNewGroupCodingOverrideEnabled(false);
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconPlus, { size: 12 })
          }
        )
      ] }),
      isAddingGroupCodingOverride && /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
        "div",
        {
          style: {
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "input",
              {
                type: "text",
                placeholder: "\u7FA4\u53F7 (\u5982: 8000000001)",
                value: newGroupCodingOverrideId,
                onChange: (e) => setNewGroupCodingOverrideId(e.target.value),
                className: fieldStyle.input,
                style: { flex: 1, height: "30px", fontSize: "12px" },
                autoFocus: true
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
              "select",
              {
                value: newGroupCodingOverrideEnabled ? "true" : "false",
                onChange: (e) => setNewGroupCodingOverrideEnabled(e.target.value === "true"),
                className: fieldStyle.input,
                style: { width: "90px", height: "30px", fontSize: "12px", flexShrink: 0 },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("option", { value: "true", children: "\u5F00\u542F" }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("option", { value: "false", children: "\u5173\u95ED" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto", flexShrink: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  style: { height: "30px", padding: "0 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    setIsAddingGroupCodingOverride(false);
                    setNewGroupCodingOverrideId("");
                  },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.save,
                  style: { height: "30px", padding: "0 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", justifyContent: "center" },
                  onClick: () => {
                    const id = newGroupCodingOverrideId.trim();
                    if (!id) return;
                    const list = [...draft.coding_tools_overrides || []];
                    const existingIdx = list.findIndex((i) => i.id === id && i.type === "group");
                    const item = { id, type: "group", enabled: newGroupCodingOverrideEnabled };
                    if (existingIdx >= 0) {
                      list[existingIdx] = item;
                    } else {
                      list.push(item);
                    }
                    onFieldChange("coding_tools_overrides", list);
                    setIsAddingGroupCodingOverride(false);
                    setNewGroupCodingOverrideId("");
                  },
                  children: "\u4FDD\u5B58"
                }
              )
            ] })
          ]
        }
      ),
      (draft.coding_tools_overrides || []).filter((i) => i.type === "group").length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: "6px" }, children: (draft.coding_tools_overrides || []).filter((i) => i.type === "group").map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
        "div",
        {
          style: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 10px",
            border: "1px solid var(--dsw-alias-border-l2)",
            borderRadius: "8px",
            background: "var(--dsw-alias-bg-layer-2)",
            fontSize: "12px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: item.id }),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { style: { marginLeft: "8px", color: item.enabled ? "var(--dsw-alias-brand-primary)" : "var(--dsw-alias-label-error)" }, children: item.enabled ? "\u5DF2\u5F00\u542F" : "\u5DF2\u5173\u95ED" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
              "button",
              {
                type: "button",
                className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                title: "\u79FB\u9664\u5DE5\u5177\u4F8B\u5916",
                onClick: () => {
                  const list = (draft.coding_tools_overrides || []).filter((i) => !(i.id === item.id && i.type === "group"));
                  onFieldChange("coding_tools_overrides", list);
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconTrash, { size: 12 })
              }
            )
          ]
        },
        item.id + "-group-" + idx
      )) }) : !isAddingGroupCodingOverride ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" }, children: "\u6682\u65E0\u7FA4\u804A Coding \u5DE5\u5177\u4F8B\u5916" }) : null
    ] })
  ] });
}

// src/client/tabs/SecurityTab/index.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function SecurityTab(props) {
  const { active, draft, model, saving, onFieldChange, onResetField } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-security",
      "data-testid": "napcat-tabpanel-security",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-security",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(BlacklistSection, { draft, onFieldChange }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(SessionPermissionSection, { draft, saving, onFieldChange }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          CodingToolsSection,
          {
            draft,
            model,
            saving,
            onFieldChange,
            onResetField
          }
        )
      ]
    }
  );
}

// src/client/tabs/MemoryTab.tsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function MemoryTab(props) {
  const { active, draft, model, saving, onFieldChange, onResetField } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-memory",
      "data-testid": "napcat-tabpanel-memory",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-memory",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          ValueField,
          {
            id: "napcat-memory-storage-dir",
            label: "\u8BB0\u5FC6\u5B58\u50A8\u76EE\u5F55 (memory_storage_dir)",
            hint: "Session \u8BB0\u5FC6\u4E0E\u7528\u6237\u753B\u50CF Markdown \u5B58\u50A8\u6839\u76EE\u5F55 (\u9ED8\u8BA4 .dsh/JINGJINGbot/jingjing_memory)",
            placeholder: ".dsh/JINGJINGbot/jingjing_memory",
            value: draft.memory_storage_dir || ".dsh/JINGJINGbot/jingjing_memory",
            disabled: saving,
            overridden: model.isOverridden("memory_storage_dir"),
            onReset: () => onResetField("memory_storage_dir"),
            onChange: (val) => onFieldChange("memory_storage_dir", val)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          ValueField,
          {
            id: "napcat-user-profile-budget-chars",
            label: "\u7528\u6237\u753B\u50CF\u5B57\u7B26\u9884\u7B97\u4E0A\u9650 (user_profile_budget_chars)",
            hint: "\u5355\u4E2A\u7528\u6237\u753B\u50CF\u6587\u4EF6\u7684\u5199\u5165\u4E0A\u9650\uFF0C\u8DE8\u7FA4\u804A/\u79C1\u804A\u901A\u7528 (\u9ED8\u8BA4 2200)",
            placeholder: "2200",
            numeric: true,
            value: String(draft.user_profile_budget_chars ?? 2200),
            disabled: saving,
            overridden: model.isOverridden("user_profile_budget_chars"),
            onReset: () => onResetField("user_profile_budget_chars"),
            onChange: (val) => onFieldChange("user_profile_budget_chars", parseInt(val, 10) || 2200)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          ValueField,
          {
            id: "napcat-session-memory-budget-chars",
            label: "Session \u89C4\u5219\u5B57\u7B26\u9884\u7B97\u4E0A\u9650 (session_memory_budget_chars)",
            hint: "\u5355\u4E2A\u4F1A\u8BDD\u89C4\u5219\u6587\u4EF6\u7684\u5199\u5165\u4E0A\u9650\uFF0C\u7FA4\u804A\u4E0E\u79C1\u804A\u7EDF\u4E00 (\u9ED8\u8BA4 2200)",
            placeholder: "2200",
            numeric: true,
            value: String(draft.session_memory_budget_chars ?? 2200),
            disabled: saving,
            overridden: model.isOverridden("session_memory_budget_chars"),
            onReset: () => onResetField("session_memory_budget_chars"),
            onChange: (val) => onFieldChange("session_memory_budget_chars", parseInt(val, 10) || 2200)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          ValueField,
          {
            id: "napcat-group-memory-total-budget-chars",
            label: "\u7FA4\u804A\u7528\u6237\u753B\u50CF\u603B\u9884\u7B97\u4E0A\u9650 (group_memory_total_budget_chars)",
            hint: "\u7FA4\u804A\u6CE8\u5165\u65F6\u6240\u6709\u6D3B\u8DC3\u7FA4\u53CB\u753B\u50CF\u5408\u8BA1\u7684\u5B57\u7B26\u9884\u7B97\uFF0CSession \u89C4\u5219\u4E0D\u8BA1\u5165 (\u9ED8\u8BA4 8000)",
            placeholder: "8000",
            numeric: true,
            value: String(draft.group_memory_total_budget_chars ?? 8e3),
            disabled: saving,
            overridden: model.isOverridden("group_memory_total_budget_chars"),
            onReset: () => onResetField("group_memory_total_budget_chars"),
            onChange: (val) => onFieldChange("group_memory_total_budget_chars", parseInt(val, 10) || 8e3)
          }
        )
      ]
    }
  );
}

// src/client/tabs/FaceTab.tsx
var import_react6 = require("react");
var import_jsx_runtime12 = require("react/jsx-runtime");
function FaceTab(props) {
  const { active, draft, model, saving, onFieldChange, onResetField, onError } = props;
  const fileInputRef = (0, import_react6.useRef)(null);
  const [faces, setFaces] = (0, import_react6.useState)([]);
  const [facesLoading, setFacesLoading] = (0, import_react6.useState)(false);
  const [pendingUpload, setPendingUpload] = (0, import_react6.useState)(null);
  const [uploading, setUploading] = (0, import_react6.useState)(false);
  const [uploadTags, setUploadTags] = (0, import_react6.useState)("");
  const [uploadMood, setUploadMood] = (0, import_react6.useState)("");
  const [editingFaceId, setEditingFaceId] = (0, import_react6.useState)(null);
  const [editingTags, setEditingTags] = (0, import_react6.useState)("");
  const [editingMood, setEditingMood] = (0, import_react6.useState)("");
  const loadFaces = (0, import_react6.useCallback)(async () => {
    setFacesLoading(true);
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/faces");
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.faces)) {
        setFaces(data.faces);
      }
    } catch {
    } finally {
      setFacesLoading(false);
    }
  }, []);
  (0, import_react6.useEffect)(() => {
    if (active) {
      void loadFaces();
    }
  }, [active, loadFaces]);
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (result) {
        setPendingUpload({
          file,
          previewUrl: result,
          base64Data: result,
          format: ext
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };
  const submitPendingUpload = async () => {
    if (!pendingUpload) return;
    setUploading(true);
    onError?.(null);
    try {
      const parsedTags = parseStringToArray(uploadTags);
      const res = await fetch("/plugins/dsh-jingjingbot/faces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          data: pendingUpload.base64Data,
          format: pendingUpload.format,
          tags: parsedTags,
          mood: uploadMood.trim() || void 0
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "\u4E0A\u4F20\u8868\u60C5\u5305\u5931\u8D25");
      }
      setPendingUpload(null);
      setUploadTags("");
      setUploadMood("");
      void loadFaces();
    } catch (err) {
      onError?.(err?.message || "\u4E0A\u4F20\u8868\u60C5\u5931\u8D25");
    } finally {
      setUploading(false);
    }
  };
  const handleDeleteFace = async (id) => {
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/faces/delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data?.ok) {
        void loadFaces();
      }
    } catch {
    }
  };
  const handleSaveEditFace = async (id) => {
    try {
      const parsedTags = parseStringToArray(editingTags);
      const res = await fetch("/plugins/dsh-jingjingbot/faces/edit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id,
          tags: parsedTags,
          mood: editingMood.trim() || void 0
        })
      });
      const data = await res.json();
      if (data?.ok) {
        setEditingFaceId(null);
        void loadFaces();
      }
    } catch {
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-face",
      "data-testid": "napcat-tabpanel-face",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-face",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          SwitchField,
          {
            id: "napcat-face-enabled",
            label: "\u88C5\u8F7D\u8868\u60C5\u5305\u5DE5\u5177\u96C6 (face_enabled)",
            hint: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u5728\u9884\u8BBE\u4E2D\u5305\u542B\u8868\u60C5\u5305\u5DE5\u5177\u96C6\uFF0C\u4FDD\u5B58\u540E\u5BF9\u540E\u7EED\u65B0\u4F1A\u8BDD\u751F\u6548",
            checked: Boolean(draft.face_enabled),
            disabled: saving,
            overridden: model.isOverridden("face_enabled"),
            onReset: () => onResetField("face_enabled"),
            onChange: (checked) => onFieldChange("face_enabled", checked)
          }
        ),
        draft.face_enabled && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            ValueField,
            {
              id: "napcat-face-store-max",
              label: "\u8868\u60C5\u5E93\u5BB9\u91CF\u4E0A\u9650 (face_store_max)",
              hint: "\u672C\u5730\u8868\u60C5\u5E93\u6700\u591A\u4FDD\u5B58\u591A\u5C11\u5F20\u53EF\u7528\u8868\u60C5\uFF08\u9ED8\u8BA4 100 \u5F20\uFF09",
              placeholder: "100",
              numeric: true,
              value: String(draft.face_store_max ?? 100),
              disabled: saving,
              overridden: model.isOverridden("face_store_max"),
              onReset: () => onResetField("face_store_max"),
              onChange: (val) => onFieldChange("face_store_max", parseInt(val, 10) || 100)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: fieldStyle.field, children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: fieldStyle.head, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("label", { htmlFor: "napcat-face-evict-policy", className: fieldStyle.label, children: "\u6EE1\u989D\u6DD8\u6C70\u7B56\u7565 (face_evict_policy)" }),
              model.isOverridden("face_evict_policy") && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: fieldStyle.badges, children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  "button",
                  {
                    type: "button",
                    className: fieldStyle.reset,
                    onClick: () => onResetField("face_evict_policy"),
                    children: "\u91CD\u7F6E"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
              "select",
              {
                id: "napcat-face-evict-policy",
                className: fieldStyle.input,
                disabled: saving,
                value: draft.face_evict_policy || "reject",
                onChange: (e) => onFieldChange("face_evict_policy", e.target.value),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "reject", children: "\u62D2\u7EDD\u65B0\u589E (reject) - \u6EE1\u989D\u540E\u505C\u6B62\u6536\u5F55\uFF0C\u4E0D\u5220\u65E7\u8868\u60C5" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "evict_lru", children: "\u6DD8\u6C70\u6700\u4E45\u672A\u7528 (evict_lru) - \u6EE1\u989D\u540E\u81EA\u52A8\u6DD8\u6C70\u6700\u4E45\u672A\u4F7F\u7528\u7684\u8868\u60C5" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: fieldStyle.hint, children: "\u8FBE\u5230\u5BB9\u91CF\u4E0A\u9650\u540E\u7684\u884C\u4E3A\u7B56\u7565\u3002\u6DD8\u6C70\u7684\u8868\u60C5\u5728\u786C\u76D8\u4E0A\u4FDD\u7559 7 \u5929\u540E\u6094\u671F\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            ValueField,
            {
              id: "napcat-face-store-dir",
              label: "\u8868\u60C5\u5E93\u5B58\u50A8\u76EE\u5F55 (face_store_dir)",
              hint: "\u672C\u5730\u8868\u60C5\u56FE\u7247\u539F\u56FE\u843D\u76D8\u5B58\u50A8\u76EE\u5F55 (\u9ED8\u8BA4 .dsh/JINGJINGbot/faces)",
              placeholder: ".dsh/JINGJINGbot/faces",
              value: draft.face_store_dir || ".dsh/JINGJINGbot/faces",
              disabled: saving,
              overridden: model.isOverridden("face_store_dir"),
              onReset: () => onResetField("face_store_dir"),
              onChange: (val) => onFieldChange("face_store_dir", val)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            "input",
            {
              ref: fileInputRef,
              type: "file",
              accept: "image/*",
              style: { display: "none" },
              onChange: handleFileSelect
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: `napcat-face-upload-bar ${faceStyle.uploadBar}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
              "button",
              {
                type: "button",
                className: `napcat-face-upload-btn ${cardStyle.discard}`,
                onClick: () => fileInputRef.current?.click(),
                style: { display: "inline-flex", alignItems: "center", gap: "6px" },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(IconUpload, { size: 14 }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: "\u4E0A\u4F20\u8868\u60C5" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: fieldStyle.hint, style: { margin: 0 }, children: "\u652F\u6301 PNG / JPG / GIF / WEBP \u683C\u5F0F\uFF08\u9009\u62E9\u56FE\u7247\u540E\u5F39\u51FA\u786E\u8BA4\u4E0E\u6253\u6807\u5F39\u7A97\uFF0C\u514D\u5F3A\u5236\u6253\u6807\uFF09" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: `napcat-face-gallery ${faceStyle.gallery}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: faceStyle.galleryHead, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("h4", { className: faceStyle.galleryTitle, children: [
                "\u5DF2\u6536\u5F55\u8868\u60C5\u5305\u8D44\u4EA7 (",
                faces.length,
                ")"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: faceStyle.gallerySub, children: "\u514D\u4EBA\u5DE5\u5BA1\u6279 \xB7 \u5373\u5077\u5373\u7528 \xB7 \u70B9\u51FB\u94C5\u7B14\u56FE\u6807\u53EF\u76F4\u63A5\u4E8C\u6B21\u7F16\u8F91\u6807\u7B7E \xB7 \u6DD8\u6C70\u8868\u60C5\u4FDD\u7559 7 \u5929\u540E\u6094\u671F" })
            ] }),
            faces.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: `napcat-face-empty ${faceStyle.empty}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(IconBan, { size: 36 }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: faceStyle.emptyText, children: facesLoading ? "\u6B63\u5728\u52A0\u8F7D\u8868\u60C5\u5E93..." : "\u6682\u672A\u6536\u5F55\u8868\u60C5\u5305\uFF0C\u70B9\u51FB\u4E0A\u65B9\u300C\u4E0A\u4F20\u8868\u60C5\u300D\u5373\u53EF\u6DFB\u52A0" })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: `napcat-face-grid ${faceStyle.grid}`, children: faces.map((f) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: faceStyle.card, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: faceStyle.cardPreview, children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("img", { src: f.preview_url, className: faceStyle.cardImg, alt: f.id }) }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: faceStyle.cardTitle, title: f.tags.join(", ") || f.id, children: f.tags.length > 0 ? f.tags.join(", ") : f.id }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: faceStyle.cardActions, children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  "button",
                  {
                    type: "button",
                    className: `napcat-face-edit-btn ${faceStyle.actionBtn}`,
                    title: "\u7F16\u8F91\u8868\u60C5\u6807\u7B7E\u4E0E\u60C5\u7EEA",
                    onClick: () => {
                      if (editingFaceId === f.id) {
                        setEditingFaceId(null);
                      } else {
                        setEditingFaceId(f.id);
                        setEditingTags(f.tags.join(", "));
                        setEditingMood(f.mood || "");
                      }
                    },
                    children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(IconEdit, { size: 12 })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  "button",
                  {
                    type: "button",
                    className: `napcat-face-delete-btn ${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                    title: "\u5220\u9664\u8868\u60C5\u5305 (\u4FDD\u7559 7 \u5929\u540E\u6094\u671F)",
                    onClick: () => handleDeleteFace(f.id),
                    children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(IconTrash, { size: 12 })
                  }
                )
              ] }),
              editingFaceId === f.id && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: `napcat-face-inline-editor ${faceStyle.inlineEditor}`, children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  "input",
                  {
                    type: "text",
                    className: fieldStyle.input,
                    value: editingTags,
                    onChange: (e) => setEditingTags(e.target.value),
                    placeholder: "\u65B0\u6807\u7B7E (\u9017\u53F7\u5206\u9694)",
                    style: {
                      height: "24px",
                      fontSize: "11px",
                      padding: "2px 6px",
                      width: "100%",
                      boxSizing: "border-box"
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  "input",
                  {
                    type: "text",
                    className: fieldStyle.input,
                    value: editingMood,
                    onChange: (e) => setEditingMood(e.target.value),
                    placeholder: "\u65B0\u60C5\u7EEA (\u9009\u586B)",
                    style: {
                      height: "24px",
                      fontSize: "11px",
                      padding: "2px 6px",
                      width: "100%",
                      boxSizing: "border-box"
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { style: { display: "flex", gap: "4px", marginTop: "2px" }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                    "button",
                    {
                      type: "button",
                      className: `napcat-face-save-edit-btn ${cardStyle.save}`,
                      onClick: () => handleSaveEditFace(f.id),
                      style: {
                        flex: 1,
                        height: "24px",
                        padding: "0 4px",
                        fontSize: "11px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center"
                      },
                      children: "\u4FDD\u5B58"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                    "button",
                    {
                      type: "button",
                      className: cardStyle.discard,
                      onClick: () => setEditingFaceId(null),
                      style: {
                        height: "24px",
                        padding: "0 6px",
                        fontSize: "11px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center"
                      },
                      children: "\u53D6\u6D88"
                    }
                  )
                ] })
              ] })
            ] }, f.id)) })
          ] }),
          pendingUpload && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: faceStyle.modalOverlay, onClick: () => setPendingUpload(null), children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: faceStyle.modalPanel, onClick: (e) => e.stopPropagation(), children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: faceStyle.modalHead, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h3", { className: faceStyle.modalTitle, children: "\u4E0A\u4F20\u65B0\u8868\u60C5\u5305" }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                "button",
                {
                  type: "button",
                  className: faceStyle.modalClose,
                  onClick: () => setPendingUpload(null),
                  title: "\u5173\u95ED",
                  children: "\u2715"
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: faceStyle.modalBody, children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: faceStyle.modalPreviewBox, children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              "img",
              {
                src: pendingUpload.previewUrl,
                className: faceStyle.modalPreviewImg,
                alt: "\u8868\u60C5\u5927\u56FE\u9884\u89C8"
              }
            ) }) }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: faceStyle.modalFooterRow, children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                "input",
                {
                  type: "text",
                  className: fieldStyle.input,
                  placeholder: "\u6807\u7B7E (\u9009\u586B\uFF0C\u9017\u53F7\u5206\u9694\uFF0C\u5982: \u732B\u732B, \u53F9\u6C14)",
                  value: uploadTags,
                  onChange: (e) => setUploadTags(e.target.value),
                  style: { flex: 1, minWidth: "120px", height: "32px", fontSize: "12px" }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                "input",
                {
                  type: "text",
                  className: fieldStyle.input,
                  placeholder: "\u60C5\u7EEA (\u9009\u586B)",
                  value: uploadMood,
                  onChange: (e) => setUploadMood(e.target.value),
                  style: { width: "80px", flexShrink: 0, height: "32px", fontSize: "12px" }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                "button",
                {
                  type: "button",
                  className: cardStyle.discard,
                  onClick: () => setPendingUpload(null),
                  style: { height: "32px", padding: "0 12px", fontSize: "12px", whiteSpace: "nowrap", flexShrink: 0 },
                  children: "\u53D6\u6D88"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                "button",
                {
                  type: "button",
                  className: `napcat-face-modal-submit-btn ${cardStyle.save}`,
                  onClick: submitPendingUpload,
                  disabled: uploading,
                  style: { height: "32px", padding: "0 14px", fontSize: "12px", whiteSpace: "nowrap", flexShrink: 0 },
                  children: uploading ? "\u4E0A\u4F20\u4E2D..." : "\u63D0\u4EA4\u8868\u60C5"
                }
              )
            ] })
          ] }) })
        ] })
      ]
    }
  );
}

// src/client/tabs/SlangTab.tsx
var import_react7 = require("react");
var import_jsx_runtime13 = require("react/jsx-runtime");
function SlangTab(props) {
  const { active, draft, model, saving, onFieldChange, onResetField, onError } = props;
  const [slangEntries, setSlangEntries] = (0, import_react7.useState)([]);
  const [slangTotal, setSlangTotal] = (0, import_react7.useState)(0);
  const [slangLoading, setSlangLoading] = (0, import_react7.useState)(false);
  const [editingSlangTerm, setEditingSlangTerm] = (0, import_react7.useState)(null);
  const [editingSlangNewTerm, setEditingSlangNewTerm] = (0, import_react7.useState)("");
  const [editingSlangTags, setEditingSlangTags] = (0, import_react7.useState)("");
  const [editingSlangDef, setEditingSlangDef] = (0, import_react7.useState)("");
  const [editingSlangEx, setEditingSlangEx] = (0, import_react7.useState)("");
  const [isAddingSlang, setIsAddingSlang] = (0, import_react7.useState)(false);
  const [newSlangTerm, setNewSlangTerm] = (0, import_react7.useState)("");
  const [newSlangTags, setNewSlangTags] = (0, import_react7.useState)("");
  const [newSlangDef, setNewSlangDef] = (0, import_react7.useState)("");
  const [newSlangEx, setNewSlangEx] = (0, import_react7.useState)("");
  const [addingSlangLoading, setAddingSlangLoading] = (0, import_react7.useState)(false);
  const loadSlang = (0, import_react7.useCallback)(async () => {
    setSlangLoading(true);
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/slang");
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.entries)) {
        setSlangEntries(data.entries);
        setSlangTotal(data.total !== void 0 ? data.total : data.entries.length);
      }
    } catch {
    } finally {
      setSlangLoading(false);
    }
  }, []);
  (0, import_react7.useEffect)(() => {
    if (active) {
      void loadSlang();
    }
  }, [active, loadSlang]);
  const handleDeleteSlang = async (term) => {
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/slang/delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ term })
      });
      if (res.ok) {
        void loadSlang();
      }
    } catch {
    }
  };
  const handleSaveEditSlang = async (term) => {
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/slang/edit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          term,
          new_term: editingSlangNewTerm.trim() || void 0,
          tags: editingSlangTags.trim() || void 0,
          definition: editingSlangDef.trim() || void 0,
          example: editingSlangEx.trim() || void 0
        })
      });
      if (res.ok) {
        setEditingSlangTerm(null);
        void loadSlang();
      }
    } catch {
    }
  };
  const handleAddSlangSubmit = async () => {
    if (!newSlangTerm.trim()) {
      onError?.("\u8BCD\u6761\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A");
      return;
    }
    if (!newSlangTags.trim()) {
      onError?.("\u8BCD\u6761\u6807\u7B7E\uFF08\u7B80\u8981\u6982\u8FF0\uFF09\u4E0D\u80FD\u4E3A\u7A7A");
      return;
    }
    if (!newSlangDef.trim()) {
      onError?.("\u6838\u5FC3\u91CA\u4E49\u4E0D\u80FD\u4E3A\u7A7A");
      return;
    }
    if (!newSlangEx.trim()) {
      onError?.("\u5178\u578B\u4F8B\u53E5\u4E0D\u80FD\u4E3A\u7A7A");
      return;
    }
    setAddingSlangLoading(true);
    try {
      const res = await fetch("/plugins/dsh-jingjingbot/slang", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          term: newSlangTerm.trim(),
          tags: newSlangTags.trim(),
          definition: newSlangDef.trim(),
          example: newSlangEx.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setIsAddingSlang(false);
        setNewSlangTerm("");
        setNewSlangTags("");
        setNewSlangDef("");
        setNewSlangEx("");
        void loadSlang();
      } else {
        onError?.(data?.error || "\u6DFB\u52A0\u9ED1\u8BDD\u8BCD\u6761\u5931\u8D25");
      }
    } catch (err) {
      onError?.(err?.message || "\u6DFB\u52A0\u9ED1\u8BDD\u8BCD\u6761\u5931\u8D25");
    } finally {
      setAddingSlangLoading(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
    "div",
    {
      id: "napcat-tabpanel-slang",
      "data-testid": "napcat-tabpanel-slang",
      role: "tabpanel",
      "aria-labelledby": "napcat-tab-slang",
      hidden: !active,
      className: [
        cardStyle.tabPanel,
        !active ? cardStyle.tabPanelHidden : ""
      ].filter(Boolean).join(" "),
      style: !active ? { display: "none" } : void 0,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
          SwitchField,
          {
            id: "napcat-slang-enabled",
            label: "\u88C5\u8F7D\u9ED1\u8BDD\u5B66\u4E60\u5957\u4EF6 (slang_enabled)",
            hint: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u5728\u9884\u8BBE\u4E2D\u5305\u542B\u9ED1\u8BDD\u5B66\u4E60\u5DE5\u5177\u96C6\u4E0E\u52A8\u6001\u4E0A\u4E0B\u6587\uFF0C\u4FDD\u5B58\u540E\u5BF9\u540E\u7EED\u65B0\u4F1A\u8BDD\u751F\u6548",
            checked: Boolean(draft.slang_enabled ?? true),
            disabled: saving,
            overridden: model.isOverridden("slang_enabled"),
            onReset: () => onResetField("slang_enabled"),
            onChange: (checked) => onFieldChange("slang_enabled", checked)
          }
        ),
        (draft.slang_enabled ?? true) && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            ValueField,
            {
              id: "napcat-slang-max-entries",
              label: "\u9ED1\u8BDD\u6761\u6570\u5BB9\u91CF\u4E0A\u9650 (slang_max_entries)",
              hint: "\u9ED1\u8BDD\u77E5\u8BC6\u5E93\u6700\u5927\u5141\u8BB8\u6536\u5F55\u6761\u6570 (\u9ED8\u8BA4 300 \u6761)",
              placeholder: "300",
              numeric: true,
              value: String(draft.slang_max_entries ?? 300),
              disabled: saving,
              overridden: model.isOverridden("slang_max_entries"),
              onReset: () => onResetField("slang_max_entries"),
              onChange: (val) => onFieldChange("slang_max_entries", parseInt(val, 10) || 300)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: fieldStyle.field, children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: fieldStyle.head, children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("label", { htmlFor: "napcat-slang-evict-policy", className: fieldStyle.label, children: "\u6EE1\u989D\u6DD8\u6C70\u7B56\u7565 (slang_evict_policy)" }),
              model.isOverridden("slang_evict_policy") && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: fieldStyle.badges, children: [
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }),
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  "button",
                  {
                    type: "button",
                    className: fieldStyle.reset,
                    onClick: () => onResetField("slang_evict_policy"),
                    children: "\u91CD\u7F6E"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
              "select",
              {
                id: "napcat-slang-evict-policy",
                className: fieldStyle.input,
                disabled: saving,
                value: draft.slang_evict_policy || "reject",
                onChange: (e) => onFieldChange("slang_evict_policy", e.target.value),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("option", { value: "reject", children: "\u62D2\u7EDD\u65B0\u589E (reject) - \u6EE1\u989D\u540E\u505C\u6B62\u6536\u5F55\uFF0C\u63D0\u793A\u624B\u52A8\u6E05\u7406" }),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("option", { value: "evict_lru", children: "\u6DD8\u6C70\u67E5\u9605\u6700\u5C11\u8BCD\u6761 (evict_lru) - \u6EE1\u989D\u540E\u6839\u636E\u6A21\u578B\u67E5\u8BE2\u6B21\u6570\u81EA\u52A8\u6DD8\u6C70\u6700\u51B7\u95E8\u8BCD\u6761" })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: fieldStyle.hint, children: "\u8FBE\u5230\u6761\u6570\u4E0A\u9650\u540E\u7684\u884C\u4E3A\u7B56\u7565\u3002\u6DD8\u6C70\u4F9D\u636E\u4E3A\u6A21\u578B\u8C03\u7528\u5DE5\u5177\u67E5\u8BE2\u9ED1\u8BDD\u7684\u6B21\u6570\u4E0E\u6D3B\u8DC3\u5EA6\u3002" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0 8px", borderTop: "1px solid var(--dsw-alias-border-l2)", fontSize: "12px", color: "var(--dsw-alias-label-secondary)" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { children: [
              "\u5BB9\u91CF\u72B6\u6001: ",
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("strong", { style: { color: "var(--dsw-alias-label-primary)" }, children: slangTotal }),
              " / ",
              draft.slang_max_entries ?? 300,
              " \u6761 (\u7B56\u7565: ",
              draft.slang_evict_policy || "reject",
              ")"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { style: { display: "flex", alignItems: "center", gap: "8px" }, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
              "button",
              {
                type: "button",
                className: `napcat-slang-add-btn ${faceStyle.actionBtn}`,
                title: "\u6DFB\u52A0\u9ED1\u8BDD\u8BCD\u6761",
                disabled: isAddingSlang,
                onClick: () => {
                  setIsAddingSlang(true);
                  setNewSlangTerm("");
                  setNewSlangTags("");
                  setNewSlangDef("");
                  setNewSlangEx("");
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(IconPlus, { size: 12 })
              }
            ) })
          ] }),
          slangLoading ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: faceStyle.empty, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: faceStyle.emptyText, children: "\u6B63\u5728\u52A0\u8F7D\u9ED1\u8BDD\u5E93..." }) }) : slangEntries.length === 0 && !isAddingSlang ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: faceStyle.empty, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: faceStyle.emptyText, children: "\u6682\u65E0\u5DF2\u6536\u5F55\u9ED1\u8BDD\u8BCD\u6761\uFF0C\u804A\u5929\u4E2D Agent \u4F1A\u81EA\u52A8\u5B66\u4E60\u6216\u53EF\u624B\u52A8\u901A\u8FC7 record_slang \u5DE5\u5177\u6DFB\u52A0\u3002" }) }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: "8px", marginTop: "4px" }, children: [
            isAddingSlang && /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
              "div",
              {
                style: {
                  padding: "10px 12px",
                  border: "1px solid var(--dsw-alias-border-l2)",
                  borderRadius: "8px",
                  background: "var(--dsw-alias-bg-layer-2)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px"
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: faceStyle.inlineEditor, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                    "input",
                    {
                      type: "text",
                      value: newSlangTerm,
                      onChange: (e) => setNewSlangTerm(e.target.value),
                      placeholder: "\u8BCD\u6761\u540D\u79F0\uFF08\u5FC5\u586B\uFF0C\u5982\uFF1A\u5F00\u9999\u69DF\u3001\u7262\u5927\uFF09",
                      className: fieldStyle.input,
                      style: { height: "28px", fontSize: "12px", padding: "0 8px" },
                      autoFocus: true
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                    "input",
                    {
                      type: "text",
                      value: newSlangTags,
                      onChange: (e) => setNewSlangTags(e.target.value),
                      placeholder: "\u7B80\u8981\u6982\u8FF0\u6807\u7B7E\uFF08\u5FC5\u586B\uFF0C\u5982\uFF1A\u63D0\u524D\u5E86\u795D\u3001\u53CD\u8F6C\u88AB\u6253\u8138\uFF09",
                      className: fieldStyle.input,
                      style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                    "input",
                    {
                      type: "text",
                      value: newSlangDef,
                      onChange: (e) => setNewSlangDef(e.target.value),
                      placeholder: "\u6838\u5FC3\u91CA\u4E49\uFF08\u5FC5\u586B\uFF0C\u4E00\u4E24\u53E5\u8BDD\u6982\u62EC\u672C\u8D28\uFF09",
                      className: fieldStyle.input,
                      style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                    "input",
                    {
                      type: "text",
                      value: newSlangEx,
                      onChange: (e) => setNewSlangEx(e.target.value),
                      placeholder: "\u5178\u578B\u4F8B\u53E5\uFF08\u5FC5\u586B\uFF0C\u5982\uFF1A\u4F18\u52BF\u5F88\u5927\uFF0C\u4F46\u5148\u522B\u5F00\u9999\u69DF\uFF09",
                      className: fieldStyle.input,
                      style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", gap: "6px", justifyContent: "flex-end", marginTop: "4px" }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                      "button",
                      {
                        type: "button",
                        className: cardStyle.discard,
                        onClick: () => {
                          setIsAddingSlang(false);
                          setNewSlangTerm("");
                          setNewSlangDef("");
                          setNewSlangEx("");
                        },
                        style: { height: "24px", padding: "0 8px", fontSize: "11px" },
                        children: "\u53D6\u6D88"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                      "button",
                      {
                        type: "button",
                        className: `napcat-slang-save-add-btn ${cardStyle.save}`,
                        disabled: addingSlangLoading,
                        onClick: handleAddSlangSubmit,
                        style: { height: "24px", padding: "0 10px", fontSize: "11px" },
                        children: addingSlangLoading ? "\u4FDD\u5B58\u4E2D..." : "\u4FDD\u5B58"
                      }
                    )
                  ] })
                ] })
              }
            ),
            slangEntries.map((item) => {
              const isEditing = editingSlangTerm === item.term;
              return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
                "div",
                {
                  style: {
                    padding: "10px 12px",
                    border: "1px solid var(--dsw-alias-border-l2)",
                    borderRadius: "8px",
                    background: "var(--dsw-alias-bg-layer-2)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px"
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { style: { fontWeight: 600, color: "var(--dsw-alias-label-primary)", fontSize: "13px" }, children: item.term }),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", gap: "4px" }, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                          "button",
                          {
                            type: "button",
                            className: `napcat-slang-edit-btn ${faceStyle.actionBtn}`,
                            title: "\u7F16\u8F91\u8BCD\u6761",
                            onClick: () => {
                              if (isEditing) {
                                setEditingSlangTerm(null);
                              } else {
                                setEditingSlangTerm(item.term);
                                setEditingSlangNewTerm(item.term);
                                setEditingSlangTags(item.tags || "");
                                setEditingSlangDef(item.definition);
                                setEditingSlangEx(item.example || "");
                              }
                            },
                            children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(IconEdit, { size: 12 })
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                          "button",
                          {
                            type: "button",
                            className: `napcat-slang-delete-btn ${faceStyle.actionBtn} ${faceStyle.actionDelete}`,
                            title: "\u5220\u9664\u8BCD\u6761",
                            onClick: () => handleDeleteSlang(item.term),
                            children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(IconTrash, { size: 12 })
                          }
                        )
                      ] })
                    ] }),
                    !isEditing ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }, children: [
                        item.tags && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { style: { fontSize: "11px", background: "var(--dsw-alias-bg-layer-3)", padding: "2px 6px", borderRadius: "4px", color: "var(--dsw-alias-label-primary)" }, children: [
                          "\u{1F3F7}\uFE0F ",
                          item.tags
                        ] }),
                        item.query_count !== void 0 && item.query_count > 0 && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("span", { style: { fontSize: "10px", color: "var(--dsw-alias-label-tertiary)", marginLeft: "auto" }, children: [
                          "\u67E5\u9605 ",
                          item.query_count,
                          " \u6B21"
                        ] })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-secondary)", lineHeight: 1.5 }, children: item.definition }),
                      item.example && /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { fontSize: "11px", color: "var(--dsw-alias-label-tertiary)", fontStyle: "italic" }, children: [
                        "\u4F8B\uFF1A",
                        item.example
                      ] })
                    ] }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: faceStyle.inlineEditor, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                        "input",
                        {
                          type: "text",
                          value: editingSlangNewTerm,
                          onChange: (e) => setEditingSlangNewTerm(e.target.value),
                          placeholder: "\u8BCD\u6761\u540D\u79F0\uFF08\u5FC5\u586B\uFF09",
                          className: fieldStyle.input,
                          style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                        "input",
                        {
                          type: "text",
                          value: editingSlangTags,
                          onChange: (e) => setEditingSlangTags(e.target.value),
                          placeholder: "\u7B80\u8981\u6982\u8FF0\u6807\u7B7E\uFF08\u5FC5\u586B\uFF09",
                          className: fieldStyle.input,
                          style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                        "input",
                        {
                          type: "text",
                          value: editingSlangDef,
                          onChange: (e) => setEditingSlangDef(e.target.value),
                          placeholder: "\u6838\u5FC3\u91CA\u4E49\uFF08\u5FC5\u586B\uFF09",
                          className: fieldStyle.input,
                          style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                        "input",
                        {
                          type: "text",
                          value: editingSlangEx,
                          onChange: (e) => setEditingSlangEx(e.target.value),
                          placeholder: "\u5178\u578B\u4F8B\u53E5\uFF08\u5FC5\u586B\uFF09",
                          className: fieldStyle.input,
                          style: { height: "28px", fontSize: "12px", padding: "0 8px" }
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", gap: "6px", justifyContent: "flex-end", marginTop: "4px" }, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                          "button",
                          {
                            type: "button",
                            className: cardStyle.discard,
                            onClick: () => setEditingSlangTerm(null),
                            style: { height: "24px", padding: "0 8px", fontSize: "11px" },
                            children: "\u53D6\u6D88"
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                          "button",
                          {
                            type: "button",
                            className: cardStyle.save,
                            onClick: () => handleSaveEditSlang(item.term),
                            style: { height: "24px", padding: "0 10px", fontSize: "11px" },
                            children: "\u4FDD\u5B58"
                          }
                        )
                      ] })
                    ] })
                  ]
                },
                item.term
              );
            })
          ] })
        ] })
      ]
    }
  );
}

// src/client/types.ts
var SETTINGS_TABS = [
  { id: "connection", label: "\u8FDE\u63A5\u8BBE\u7F6E" },
  { id: "persona", label: "\u4EBA\u683C\u4E0E\u51C6\u5219" },
  { id: "proactive", label: "\u56DE\u590D\u914D\u7F6E" },
  { id: "security", label: "\u6743\u9650\u4E0E\u5B89\u5168" },
  { id: "memory", label: "\u8BB0\u5FC6" },
  { id: "face", label: "\u8868\u60C5\u5305" },
  { id: "slang", label: "\u9ED1\u8BDD\u5B66\u4E60" }
];

// src/client/card.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
var DEFAULT_BASE_CONFIG = {
  ws_port: DEFAULT_WS_PORT,
  ws_token: "",
  bot_qq: "",
  admins: [],
  aliases: [],
  image_ttl_days: 7,
  persona: "",
  behavior: "",
  proactive_reply_enabled: false,
  proactive_interval_mins: 3,
  proactive_buffer_size: 10,
  proactive_only_text: false,
  proactive_random_enabled: false,
  proactive_random_probability: 0.05,
  proactive_idle_enabled: false,
  proactive_idle_timeout_mins: 120,
  proactive_cooldown_mins: 10,
  proactive_night_dnd: true,
  memory_storage_dir: ".dsh/JINGJINGbot/jingjing_memory",
  user_profile_budget_chars: 2200,
  session_memory_budget_chars: 2200,
  group_memory_total_budget_chars: 8e3,
  face_enabled: false,
  face_store_max: 100,
  face_store_dir: ".dsh/JINGJINGbot/faces",
  face_sub_type: 1,
  face_evict_policy: "evict_lru",
  slang_enabled: true,
  slang_max_entries: 300,
  slang_evict_policy: "reject",
  slang_storage_path: ".dsh/JINGJINGbot/slang/slang.md",
  private_blacklist: [],
  group_blacklist: [],
  session_permission_private_default: "workspace-write",
  session_permission_group_default: "read-only",
  session_permission_overrides: [],
  coding_tools_private_default: true,
  coding_tools_group_default: false,
  coding_tools_overrides: [],
  new_message_behavior: "steer"
};
function NapCatSettingsCard(props) {
  injectCardStyles();
  const isSection = props.layoutMode === "section";
  const state = useCardState(props, DEFAULT_BASE_CONFIG);
  const commonTabProps = {
    draft: state.draft,
    model: state.model,
    saving: state.saving,
    onFieldChange: state.handleFieldChange,
    onResetField: state.handleResetField
  };
  const formContent = /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: cardStyle.tabBar, role: "tablist", "aria-label": "\u8BBE\u7F6E\u5206\u533A", children: SETTINGS_TABS.map((tab) => {
      const isSelected = state.activeTab === tab.id;
      return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        "button",
        {
          type: "button",
          role: "tab",
          id: `napcat-tab-${tab.id}`,
          "data-testid": `napcat-tab-${tab.id}`,
          "aria-selected": isSelected,
          "aria-controls": `napcat-tabpanel-${tab.id}`,
          tabIndex: isSelected ? 0 : -1,
          className: [cardStyle.tab, isSelected ? cardStyle.tabActive : ""].filter(Boolean).join(" "),
          onClick: () => state.handleTabClick(tab.id),
          children: tab.label
        },
        tab.id
      );
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
      ConnectionTab,
      {
        ...commonTabProps,
        active: state.activeTab === "connection",
        hasSecret: state.hasSecret,
        adminsInput: state.adminsInput,
        aliasesInput: state.aliasesInput,
        onAdminsChange: state.handleAdminsChange,
        onAliasesChange: state.handleAliasesChange
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(PersonaTab, { ...commonTabProps, active: state.activeTab === "persona" }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(ProactiveTab, { ...commonTabProps, active: state.activeTab === "proactive" }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(SecurityTab, { ...commonTabProps, active: state.activeTab === "security" }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(MemoryTab, { ...commonTabProps, active: state.activeTab === "memory" }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(FaceTab, { ...commonTabProps, active: state.activeTab === "face", onError: state.updateError }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(SlangTab, { ...commonTabProps, active: state.activeTab === "slang", onError: state.updateError }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: cardStyle.footer, children: [
      state.errorMessage && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: cardStyle.failed, role: "alert", children: state.errorMessage }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("button", { type: "button", className: cardStyle.discard, disabled: state.blocked, onClick: state.handleDiscard, children: "\u653E\u5F03\u4FEE\u6539" }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("button", { type: "button", className: cardStyle.save, disabled: state.blocked, onClick: state.handleSave, children: state.saving ? "\u4FDD\u5B58\u4E2D..." : "\u4FDD\u5B58\u66F4\u6539" })
    ] })
  ] });
  if (isSection) {
    return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: sectionStyle.section, "data-testid": "napcat-bridge-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: sectionStyle.head, children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: sectionStyle.titleRow, children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { className: sectionStyle.title, children: "QQ NapCat \u673A\u5668\u4EBA\u914D\u7F6E" }),
          state.isDirty && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: sectionStyle.badgePending, children: "\u672A\u4FDD\u5B58\u4FEE\u6539" }),
          state.remoteLoading && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: sectionStyle.badgePending, children: "\u52A0\u8F7D\u4E2D..." })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: sectionStyle.description, children: "NapCat (OneBot 11) \u53CD\u5411 WebSocket \u63A5\u5165\u3001\u6D88\u606F\u5165\u5E93\u3001Agent \u5DE5\u5177\u4E0E\u7FA4\u804A/\u79C1\u804A\u5BF9\u8BDD\u6865\u63A5" }),
        state.remoteLoadError && /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: cardStyle.failed, role: "alert", children: [
          "\u914D\u7F6E\u52A0\u8F7D\u5F02\u5E38\uFF1A",
          state.remoteLoadError
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: sectionStyle.body, children: formContent })
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: [cardStyle.card, state.expanded ? cardStyle.cardOpen : ""].filter(Boolean).join(" "), "data-testid": "napcat-bridge-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
      "button",
      {
        type: "button",
        className: cardStyle.header,
        "aria-expanded": state.expanded,
        "aria-label": `${state.expanded ? "\u6536\u8D77" : "\u5C55\u5F00"}: QQ \u673A\u5668\u4EBA\u6865\u63A5 (dsh-jingjingbot)`,
        onClick: () => state.setExpanded(!state.expanded),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: cardStyle.headText, children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: cardStyle.name, children: "QQ \u673A\u5668\u4EBA\u6865\u63A5 (dsh-jingjingbot)" }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: cardStyle.description, children: "NapCat (OneBot 11) \u53CD\u5411 WebSocket \u63A5\u5165\u3001\u6D88\u606F\u5165\u5E93\u3001Agent \u5DE5\u5177\u4E0E\u7FA4\u804A/\u79C1\u804A\u5BF9\u8BDD\u6865\u63A5" })
          ] }),
          state.isDirty && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: cardStyle.badgePending, children: "\u672A\u4FDD\u5B58\u4FEE\u6539" }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(SafeIconChevronDown, { className: [cardStyle.chevron, state.expanded ? cardStyle.chevronOpen : ""].filter(Boolean).join(" ") })
        ]
      }
    ),
    state.expanded && /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: cardStyle.body, children: formContent })
  ] });
}
function NapCatSettingsSection(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(SectionErrorBoundary, { children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(NapCatSettingsCard, { ...props, layoutMode: "section", initialExpanded: true }) });
}

// src/client/index.tsx
var name = "dsh-jingjingbot";
var inject = ["slots"];
function apply(ctx) {
  if (!ctx?.slots?.inject) return;
  ctx.slots.inject("settings.section", function* () {
    yield ctx.slots.register(
      {
        name: "settings.section",
        id: "napcat",
        order: 55,
        label: () => "QQ NapCat"
      },
      NapCatSettingsSection
    );
  });
}

    return module.exports;
  }
});
