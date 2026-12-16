import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { cardStyle, fieldStyle, faceStyle } from '../../card-styles.js';
import { IconPlus, IconTrash } from '../../icons.js';
export function SessionPermissionSection(props) {
    const { draft, saving, onFieldChange } = props;
    const [isAddingPrivatePermOverride, setIsAddingPrivatePermOverride] = useState(false);
    const [newPrivatePermOverrideId, setNewPrivatePermOverrideId] = useState('');
    const [newPrivatePermOverrideLevel, setNewPrivatePermOverrideLevel] = useState('workspace-write');
    const [isAddingGroupPermOverride, setIsAddingGroupPermOverride] = useState(false);
    const [newGroupPermOverrideId, setNewGroupPermOverrideId] = useState('');
    const [newGroupPermOverrideLevel, setNewGroupPermOverrideLevel] = useState('workspace-write');
    return (_jsxs("div", { style: { padding: '12px 0', borderTop: '1px solid var(--dsw-alias-border-l2)' }, children: [_jsx("h4", { style: { margin: '4px 0 6px', fontSize: '14px', fontWeight: 600, color: 'var(--dsw-alias-label-primary)' }, children: "\u65B0\u5EFA\u4F1A\u8BDD\u6743\u9650\u6A21\u5F0F" }), _jsx("p", { className: fieldStyle.hint, style: { margin: '0 0 12px' }, children: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD (agents.create \u6216 /\u65B0\u5EFA \u6307\u4EE4) \u7684\u521D\u59CB DSH \u6743\u9650\u9884\u8BBE\u3002\u5DF2\u6709\u4F1A\u8BDD\u70ED\u6062\u590D\u4E0D\u5F3A\u884C\u8986\u76D6\u3002" }), _jsxs("div", { className: fieldStyle.field, children: [_jsx("label", { htmlFor: "napcat-session-permission-private-default", className: fieldStyle.label, children: "\u79C1\u804A\u65B0\u5EFA\u4F1A\u8BDD\u9ED8\u8BA4\u6743\u9650 (session_permission_private_default)" }), _jsxs("select", { id: "napcat-session-permission-private-default", className: fieldStyle.input, disabled: saving, value: draft.session_permission_private_default || 'workspace-write', onChange: (e) => onFieldChange('session_permission_private_default', e.target.value), children: [_jsx("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199 (workspace-write) [\u9ED8\u8BA4]" }), _jsx("option", { value: "read-only", children: "\u53EA\u8BFB (read-only)" }), _jsx("option", { value: "danger-full-access", children: "\u5B8C\u5168 (danger-full-access)" })] })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: "\u79C1\u804A\u6743\u9650\u4F8B\u5916\u8986\u76D6" }), _jsx("button", { type: "button", className: `napcat-security-add-private-perm-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u79C1\u804A\u6743\u9650\u4F8B\u5916", disabled: isAddingPrivatePermOverride, onClick: () => {
                                    setIsAddingPrivatePermOverride(true);
                                    setNewPrivatePermOverrideId('');
                                    setNewPrivatePermOverrideLevel('workspace-write');
                                }, children: _jsx(IconPlus, { size: 12 }) })] }), isAddingPrivatePermOverride && (_jsxs("div", { style: {
                            padding: '8px 10px',
                            border: '1px solid var(--dsw-alias-border-l2)',
                            borderRadius: '8px',
                            background: 'var(--dsw-alias-bg-layer-2)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                        }, children: [_jsx("input", { type: "text", placeholder: "QQ \u53F7 (\u5982: 1000000003)", value: newPrivatePermOverrideId, onChange: (e) => setNewPrivatePermOverrideId(e.target.value), className: fieldStyle.input, style: { flex: 1, height: '30px', fontSize: '12px' }, autoFocus: true }), _jsxs("select", { value: newPrivatePermOverrideLevel, onChange: (e) => setNewPrivatePermOverrideLevel(e.target.value), className: fieldStyle.input, style: { width: '130px', height: '30px', fontSize: '12px', flexShrink: 0 }, children: [_jsx("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199" }), _jsx("option", { value: "read-only", children: "\u53EA\u8BFB" }), _jsx("option", { value: "danger-full-access", children: "\u5B8C\u5168" })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexShrink: 0 }, children: [_jsx("button", { type: "button", className: cardStyle.discard, style: { height: '30px', padding: '0 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            setIsAddingPrivatePermOverride(false);
                                            setNewPrivatePermOverrideId('');
                                        }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, style: { height: '30px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            const id = newPrivatePermOverrideId.trim();
                                            if (!id)
                                                return;
                                            const list = [...(draft.session_permission_overrides || [])];
                                            const existingIdx = list.findIndex((i) => i.id === id && i.type === 'user');
                                            const item = { id, type: 'user', permission: newPrivatePermOverrideLevel };
                                            if (existingIdx >= 0) {
                                                list[existingIdx] = item;
                                            }
                                            else {
                                                list.push(item);
                                            }
                                            onFieldChange('session_permission_overrides', list);
                                            setIsAddingPrivatePermOverride(false);
                                            setNewPrivatePermOverrideId('');
                                        }, children: "\u4FDD\u5B58" })] })] })), ((draft.session_permission_overrides || []).filter((i) => i.type === 'user')).length > 0 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' }, children: (draft.session_permission_overrides || [])
                            .filter((i) => i.type === 'user')
                            .map((item, idx) => (_jsxs("div", { style: {
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px 10px',
                                border: '1px solid var(--dsw-alias-border-l2)',
                                borderRadius: '8px',
                                background: 'var(--dsw-alias-bg-layer-2)',
                                fontSize: '12px',
                            }, children: [_jsxs("div", { children: [_jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: item.id }), _jsx("span", { style: { marginLeft: '8px', color: 'var(--dsw-alias-brand-primary)' }, children: item.permission })] }), _jsx("button", { type: "button", className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u79FB\u9664\u6743\u9650\u4F8B\u5916", onClick: () => {
                                        const list = (draft.session_permission_overrides || []).filter((i) => !(i.id === item.id && i.type === 'user'));
                                        onFieldChange('session_permission_overrides', list);
                                    }, children: _jsx(IconTrash, { size: 12 }) })] }, item.id + '-user-' + idx))) })) : !isAddingPrivatePermOverride ? (_jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' }, children: "\u6682\u65E0\u79C1\u804A\u6743\u9650\u4F8B\u5916" })) : null] }), _jsxs("div", { className: fieldStyle.field, children: [_jsx("label", { htmlFor: "napcat-session-permission-group-default", className: fieldStyle.label, children: "\u7FA4\u804A\u65B0\u5EFA\u4F1A\u8BDD\u9ED8\u8BA4\u6743\u9650 (session_permission_group_default)" }), _jsxs("select", { id: "napcat-session-permission-group-default", className: fieldStyle.input, disabled: saving, value: draft.session_permission_group_default || 'read-only', onChange: (e) => onFieldChange('session_permission_group_default', e.target.value), children: [_jsx("option", { value: "read-only", children: "\u53EA\u8BFB (read-only) [\u9ED8\u8BA4\uFF0C\u5B89\u5168\u63A8\u8350]" }), _jsx("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199 (workspace-write)" }), _jsx("option", { value: "danger-full-access", children: "\u5B8C\u5168 (danger-full-access)" })] })] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: "\u7FA4\u804A\u6743\u9650\u4F8B\u5916\u8986\u76D6" }), _jsx("button", { type: "button", className: `napcat-security-add-group-perm-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u7FA4\u804A\u6743\u9650\u4F8B\u5916", disabled: isAddingGroupPermOverride, onClick: () => {
                                    setIsAddingGroupPermOverride(true);
                                    setNewGroupPermOverrideId('');
                                    setNewGroupPermOverrideLevel('workspace-write');
                                }, children: _jsx(IconPlus, { size: 12 }) })] }), isAddingGroupPermOverride && (_jsxs("div", { style: {
                            padding: '8px 10px',
                            border: '1px solid var(--dsw-alias-border-l2)',
                            borderRadius: '8px',
                            background: 'var(--dsw-alias-bg-layer-2)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                        }, children: [_jsx("input", { type: "text", placeholder: "\u7FA4\u53F7 (\u5982: 8000000001)", value: newGroupPermOverrideId, onChange: (e) => setNewGroupPermOverrideId(e.target.value), className: fieldStyle.input, style: { flex: 1, height: '30px', fontSize: '12px' }, autoFocus: true }), _jsxs("select", { value: newGroupPermOverrideLevel, onChange: (e) => setNewGroupPermOverrideLevel(e.target.value), className: fieldStyle.input, style: { width: '130px', height: '30px', fontSize: '12px', flexShrink: 0 }, children: [_jsx("option", { value: "workspace-write", children: "\u5DE5\u4F5C\u533A\u8BFB\u5199" }), _jsx("option", { value: "read-only", children: "\u53EA\u8BFB" }), _jsx("option", { value: "danger-full-access", children: "\u5B8C\u5168" })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexShrink: 0 }, children: [_jsx("button", { type: "button", className: cardStyle.discard, style: { height: '30px', padding: '0 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            setIsAddingGroupPermOverride(false);
                                            setNewGroupPermOverrideId('');
                                        }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, style: { height: '30px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            const id = newGroupPermOverrideId.trim();
                                            if (!id)
                                                return;
                                            const list = [...(draft.session_permission_overrides || [])];
                                            const existingIdx = list.findIndex((i) => i.id === id && i.type === 'group');
                                            const item = { id, type: 'group', permission: newGroupPermOverrideLevel };
                                            if (existingIdx >= 0) {
                                                list[existingIdx] = item;
                                            }
                                            else {
                                                list.push(item);
                                            }
                                            onFieldChange('session_permission_overrides', list);
                                            setIsAddingGroupPermOverride(false);
                                            setNewGroupPermOverrideId('');
                                        }, children: "\u4FDD\u5B58" })] })] })), ((draft.session_permission_overrides || []).filter((i) => i.type === 'group')).length > 0 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' }, children: (draft.session_permission_overrides || [])
                            .filter((i) => i.type === 'group')
                            .map((item, idx) => (_jsxs("div", { style: {
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '8px 10px',
                                border: '1px solid var(--dsw-alias-border-l2)',
                                borderRadius: '8px',
                                background: 'var(--dsw-alias-bg-layer-2)',
                                fontSize: '12px',
                            }, children: [_jsxs("div", { children: [_jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: item.id }), _jsx("span", { style: { marginLeft: '8px', color: 'var(--dsw-alias-brand-primary)' }, children: item.permission })] }), _jsx("button", { type: "button", className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u79FB\u9664\u6743\u9650\u4F8B\u5916", onClick: () => {
                                        const list = (draft.session_permission_overrides || []).filter((i) => !(i.id === item.id && i.type === 'group'));
                                        onFieldChange('session_permission_overrides', list);
                                    }, children: _jsx(IconTrash, { size: 12 }) })] }, item.id + '-group-' + idx))) })) : !isAddingGroupPermOverride ? (_jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' }, children: "\u6682\u65E0\u7FA4\u804A\u6743\u9650\u4F8B\u5916" })) : null] })] }));
}
//# sourceMappingURL=SessionPermissionSection.js.map