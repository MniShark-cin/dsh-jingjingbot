import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { cardStyle, sectionStyle, injectCardStyles } from './card-styles.js';
import { SafeIconChevronDown } from './icons.js';
import { useCardState } from './use-card-state.js';
import { SectionErrorBoundary } from './error-boundary.js';
import { ConnectionTab, PersonaTab, ProactiveTab, SecurityTab, MemoryTab, FaceTab, SlangTab } from './tabs/index.js';
import { DEFAULT_WS_PORT } from '../constants/index.js';
import { SETTINGS_TABS } from './types.js';
export { DEFAULT_BASE_CONFIG, SETTINGS_TABS };
const DEFAULT_BASE_CONFIG = {
    ws_port: DEFAULT_WS_PORT,
    ws_token: '',
    bot_qq: '',
    admins: [],
    aliases: [],
    image_ttl_days: 7,
    persona: '',
    behavior: '',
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
    memory_storage_dir: '.dsh/JINGJINGbot/jingjing_memory',
    user_profile_budget_chars: 2200,
    session_memory_budget_chars: 2200,
    group_memory_total_budget_chars: 8000,
    face_enabled: false,
    face_store_max: 100,
    face_store_dir: '.dsh/JINGJINGbot/faces',
    face_sub_type: 1,
    face_evict_policy: 'evict_lru',
    slang_enabled: true,
    slang_max_entries: 300,
    slang_evict_policy: 'reject',
    slang_storage_path: '.dsh/JINGJINGbot/slang/slang.md',
    private_blacklist: [],
    group_blacklist: [],
    session_permission_private_default: 'workspace-write',
    session_permission_group_default: 'read-only',
    session_permission_overrides: [],
    coding_tools_private_default: true,
    coding_tools_group_default: false,
    coding_tools_overrides: [],
    new_message_behavior: 'steer',
};
export function NapCatSettingsCard(props) {
    injectCardStyles();
    const isSection = props.layoutMode === 'section';
    const state = useCardState(props, DEFAULT_BASE_CONFIG);
    const commonTabProps = {
        draft: state.draft,
        model: state.model,
        saving: state.saving,
        onFieldChange: state.handleFieldChange,
        onResetField: state.handleResetField,
    };
    const formContent = (_jsxs(_Fragment, { children: [_jsx("div", { className: cardStyle.tabBar, role: "tablist", "aria-label": "\u8BBE\u7F6E\u5206\u533A", children: SETTINGS_TABS.map((tab) => {
                    const isSelected = state.activeTab === tab.id;
                    return (_jsx("button", { type: "button", role: "tab", id: `napcat-tab-${tab.id}`, "data-testid": `napcat-tab-${tab.id}`, "aria-selected": isSelected, "aria-controls": `napcat-tabpanel-${tab.id}`, tabIndex: isSelected ? 0 : -1, className: [cardStyle.tab, isSelected ? cardStyle.tabActive : ''].filter(Boolean).join(' '), onClick: () => state.handleTabClick(tab.id), children: tab.label }, tab.id));
                }) }), _jsx(ConnectionTab, { ...commonTabProps, active: state.activeTab === 'connection', hasSecret: state.hasSecret, adminsInput: state.adminsInput, aliasesInput: state.aliasesInput, onAdminsChange: state.handleAdminsChange, onAliasesChange: state.handleAliasesChange }), _jsx(PersonaTab, { ...commonTabProps, active: state.activeTab === 'persona' }), _jsx(ProactiveTab, { ...commonTabProps, active: state.activeTab === 'proactive' }), _jsx(SecurityTab, { ...commonTabProps, active: state.activeTab === 'security' }), _jsx(MemoryTab, { ...commonTabProps, active: state.activeTab === 'memory' }), _jsx(FaceTab, { ...commonTabProps, active: state.activeTab === 'face', onError: state.updateError }), _jsx(SlangTab, { ...commonTabProps, active: state.activeTab === 'slang', onError: state.updateError }), _jsxs("div", { className: cardStyle.footer, children: [state.errorMessage && _jsx("p", { className: cardStyle.failed, role: "alert", children: state.errorMessage }), _jsx("button", { type: "button", className: cardStyle.discard, disabled: state.blocked, onClick: state.handleDiscard, children: "\u653E\u5F03\u4FEE\u6539" }), _jsx("button", { type: "button", className: cardStyle.save, disabled: state.blocked, onClick: state.handleSave, children: state.saving ? '保存中...' : '保存更改' })] })] }));
    if (isSection) {
        return (_jsxs("div", { className: sectionStyle.section, "data-testid": "napcat-bridge-section", children: [_jsxs("div", { className: sectionStyle.head, children: [_jsxs("div", { className: sectionStyle.titleRow, children: [_jsx("h2", { className: sectionStyle.title, children: "QQ NapCat \u673A\u5668\u4EBA\u914D\u7F6E" }), state.isDirty && _jsx("span", { className: sectionStyle.badgePending, children: "\u672A\u4FDD\u5B58\u4FEE\u6539" }), state.remoteLoading && _jsx("span", { className: sectionStyle.badgePending, children: "\u52A0\u8F7D\u4E2D..." })] }), _jsx("p", { className: sectionStyle.description, children: "NapCat (OneBot 11) \u53CD\u5411 WebSocket \u63A5\u5165\u3001\u6D88\u606F\u5165\u5E93\u3001Agent \u5DE5\u5177\u4E0E\u7FA4\u804A/\u79C1\u804A\u5BF9\u8BDD\u6865\u63A5" }), state.remoteLoadError && _jsxs("p", { className: cardStyle.failed, role: "alert", children: ["\u914D\u7F6E\u52A0\u8F7D\u5F02\u5E38\uFF1A", state.remoteLoadError] })] }), _jsx("div", { className: sectionStyle.body, children: formContent })] }));
    }
    return (_jsxs("div", { className: [cardStyle.card, state.expanded ? cardStyle.cardOpen : ''].filter(Boolean).join(' '), "data-testid": "napcat-bridge-card", children: [_jsxs("button", { type: "button", className: cardStyle.header, "aria-expanded": state.expanded, "aria-label": `${state.expanded ? '收起' : '展开'}: QQ 机器人桥接 (dsh-napcat-bridge)`, onClick: () => state.setExpanded(!state.expanded), children: [_jsxs("span", { className: cardStyle.headText, children: [_jsx("span", { className: cardStyle.name, children: "QQ \u673A\u5668\u4EBA\u6865\u63A5 (dsh-napcat-bridge)" }), _jsx("span", { className: cardStyle.description, children: "NapCat (OneBot 11) \u53CD\u5411 WebSocket \u63A5\u5165\u3001\u6D88\u606F\u5165\u5E93\u3001Agent \u5DE5\u5177\u4E0E\u7FA4\u804A/\u79C1\u804A\u5BF9\u8BDD\u6865\u63A5" })] }), state.isDirty && _jsx("span", { className: cardStyle.badgePending, children: "\u672A\u4FDD\u5B58\u4FEE\u6539" }), _jsx(SafeIconChevronDown, { className: [cardStyle.chevron, state.expanded ? cardStyle.chevronOpen : ''].filter(Boolean).join(' ') })] }), state.expanded && _jsx("div", { className: cardStyle.body, children: formContent })] }));
}
export function NapCatSettingsSection(props) {
    return (_jsx(SectionErrorBoundary, { children: _jsx(NapCatSettingsCard, { ...props, layoutMode: "section", initialExpanded: true }) }));
}
//# sourceMappingURL=card.js.map