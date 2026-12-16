import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { TextAreaField } from '../fields.js';
import { cardStyle } from '../card-styles.js';
export function PersonaTab(props) {
    const { active, draft, model, saving, onFieldChange, onResetField } = props;
    return (_jsxs("div", { id: "napcat-tabpanel-persona", "data-testid": "napcat-tabpanel-persona", role: "tabpanel", "aria-labelledby": "napcat-tab-persona", hidden: !active, className: [
            cardStyle.tabPanel,
            !active ? cardStyle.tabPanelHidden : '',
        ].filter(Boolean).join(' '), style: !active ? { display: 'none' } : undefined, children: [_jsx(TextAreaField, { id: "napcat-persona", label: "\u52A9\u624B\u4EBA\u683C\u8BBE\u5B9A (persona)", hint: "\u6CE8\u5165 Agent \u52A8\u6001 System Prompt \u7684\u89D2\u8272\u8BBE\u5B9A (\u4FDD\u62A4\u9759\u6001 KV \u7F13\u5B58)", placeholder: "\u4F8B\u5982: \u4F60\u662F\u4E00\u4E2A\u8FD0\u884C\u5728 QQ \u7FA4\u5185\u7684\u667A\u80FD\u7F16\u7A0B\u52A9\u7406...", value: draft.persona || '', disabled: saving, overridden: model.isOverridden('persona'), onReset: () => onResetField('persona'), onChange: (val) => onFieldChange('persona', val) }), _jsx(TextAreaField, { id: "napcat-behavior", label: "\u884C\u4E3A\u51C6\u5219 (behavior)", hint: "\u6CE8\u5165 Agent \u52A8\u6001 System Prompt \u7684\u884C\u4E3A\u51C6\u5219\u4E0E\u56DE\u7B54\u98CE\u683C\u8981\u6C42", placeholder: "\u4F8B\u5982: \u56DE\u7B54\u8BF7\u7B80\u6D01\u6709\u529B\uFF0C\u907F\u514D\u5197\u957F\u4EE3\u7801\uFF0C\u5FC5\u8981\u65F6\u4E3B\u52A8\u8C03\u7528 read_chat_history...", value: draft.behavior || '', disabled: saving, overridden: model.isOverridden('behavior'), onReset: () => onResetField('behavior'), onChange: (val) => onFieldChange('behavior', val) })] }));
}
//# sourceMappingURL=PersonaTab.js.map