import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { SwitchField } from '../../fields.js';
import { cardStyle, fieldStyle, faceStyle } from '../../card-styles.js';
import { IconPlus, IconTrash } from '../../icons.js';
export function CodingToolsSection(props) {
    const { draft, model, saving, onFieldChange, onResetField } = props;
    const [isAddingPrivateCodingOverride, setIsAddingPrivateCodingOverride] = useState(false);
    const [newPrivateCodingOverrideId, setNewPrivateCodingOverrideId] = useState('');
    const [newPrivateCodingOverrideEnabled, setNewPrivateCodingOverrideEnabled] = useState(true);
    const [isAddingGroupCodingOverride, setIsAddingGroupCodingOverride] = useState(false);
    const [newGroupCodingOverrideId, setNewGroupCodingOverrideId] = useState('');
    const [newGroupCodingOverrideEnabled, setNewGroupCodingOverrideEnabled] = useState(false);
    return (_jsxs("div", { style: { padding: '12px 0 8px', borderTop: '1px solid var(--dsw-alias-border-l2)' }, children: [_jsx("h4", { style: { margin: '4px 0 6px', fontSize: '14px', fontWeight: 600, color: 'var(--dsw-alias-label-primary)' }, children: "Coding \u5DE5\u5177\u7EC4\u88C5\u8F7D" }), _jsx("p", { className: fieldStyle.hint, style: { margin: '0 0 12px' }, children: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u88C5\u8F7D 5 \u4E2A\u5DE5\u7A0B\u7F16\u7801\u5DE5\u5177 (bash/pwsh/read/write/edit)\u3002\u5173\u95ED\u53EF\u5F7B\u5E95\u9694\u79BB\u9AD8\u5371\u64CD\u4F5C\u5E76\u5927\u5E45\u8282\u7701 Token\uFF08\u89C6\u89C9\u8BC6\u56FE read_image \u4E0E\u76EE\u5F55\u611F\u77E5 working_directory \u4F5C\u4E3A\u53EA\u8BFB\u5DE5\u5177\u59CB\u7EC8\u4FDD\u7559\uFF09\u3002" }), _jsx(SwitchField, { id: "napcat-coding-tools-private-default", label: "\u79C1\u804A\u9ED8\u8BA4\u88C5\u8F7D Coding \u5DE5\u5177\u7EC4 (coding_tools_private_default)", hint: "\u79C1\u804A\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u9ED8\u8BA4\u5305\u542B\u5DE5\u7A0B\u4E0E\u7EC8\u7AEF\u5DE5\u5177 (\u9ED8\u8BA4\u5F00\u542F)", checked: Boolean(draft.coding_tools_private_default ?? true), disabled: saving, overridden: model.isOverridden('coding_tools_private_default'), onReset: () => onResetField('coding_tools_private_default'), onChange: (checked) => onFieldChange('coding_tools_private_default', checked) }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px', marginTop: '8px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: "\u79C1\u804A Coding \u5DE5\u5177\u4F8B\u5916\u8986\u76D6" }), _jsx("button", { type: "button", className: `napcat-security-add-private-coding-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u79C1\u804A\u5DE5\u5177\u4F8B\u5916", disabled: isAddingPrivateCodingOverride, onClick: () => {
                                    setIsAddingPrivateCodingOverride(true);
                                    setNewPrivateCodingOverrideId('');
                                    setNewPrivateCodingOverrideEnabled(true);
                                }, children: _jsx(IconPlus, { size: 12 }) })] }), isAddingPrivateCodingOverride && (_jsxs("div", { style: {
                            padding: '8px 10px',
                            border: '1px solid var(--dsw-alias-border-l2)',
                            borderRadius: '8px',
                            background: 'var(--dsw-alias-bg-layer-2)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                        }, children: [_jsx("input", { type: "text", placeholder: "QQ \u53F7 (\u5982: 1000000003)", value: newPrivateCodingOverrideId, onChange: (e) => setNewPrivateCodingOverrideId(e.target.value), className: fieldStyle.input, style: { flex: 1, height: '30px', fontSize: '12px' }, autoFocus: true }), _jsxs("select", { value: newPrivateCodingOverrideEnabled ? 'true' : 'false', onChange: (e) => setNewPrivateCodingOverrideEnabled(e.target.value === 'true'), className: fieldStyle.input, style: { width: '90px', height: '30px', fontSize: '12px', flexShrink: 0 }, children: [_jsx("option", { value: "true", children: "\u5F00\u542F" }), _jsx("option", { value: "false", children: "\u5173\u95ED" })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexShrink: 0 }, children: [_jsx("button", { type: "button", className: cardStyle.discard, style: { height: '30px', padding: '0 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            setIsAddingPrivateCodingOverride(false);
                                            setNewPrivateCodingOverrideId('');
                                        }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, style: { height: '30px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            const id = newPrivateCodingOverrideId.trim();
                                            if (!id)
                                                return;
                                            const list = [...(draft.coding_tools_overrides || [])];
                                            const existingIdx = list.findIndex((i) => i.id === id && i.type === 'user');
                                            const item = { id, type: 'user', enabled: newPrivateCodingOverrideEnabled };
                                            if (existingIdx >= 0) {
                                                list[existingIdx] = item;
                                            }
                                            else {
                                                list.push(item);
                                            }
                                            onFieldChange('coding_tools_overrides', list);
                                            setIsAddingPrivateCodingOverride(false);
                                            setNewPrivateCodingOverrideId('');
                                        }, children: "\u4FDD\u5B58" })] })] })), ((draft.coding_tools_overrides || []).filter((i) => i.type === 'user')).length > 0 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' }, children: (draft.coding_tools_overrides || [])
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
                            }, children: [_jsxs("div", { children: [_jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: item.id }), _jsx("span", { style: { marginLeft: '8px', color: item.enabled ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-error)' }, children: item.enabled ? '已开启' : '已关闭' })] }), _jsx("button", { type: "button", className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u79FB\u9664\u5DE5\u5177\u4F8B\u5916", onClick: () => {
                                        const list = (draft.coding_tools_overrides || []).filter((i) => !(i.id === item.id && i.type === 'user'));
                                        onFieldChange('coding_tools_overrides', list);
                                    }, children: _jsx(IconTrash, { size: 12 }) })] }, item.id + '-user-' + idx))) })) : !isAddingPrivateCodingOverride ? (_jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' }, children: "\u6682\u65E0\u79C1\u804A Coding \u5DE5\u5177\u4F8B\u5916" })) : null] }), _jsx(SwitchField, { id: "napcat-coding-tools-group-default", label: "\u7FA4\u804A\u9ED8\u8BA4\u88C5\u8F7D Coding \u5DE5\u5177\u7EC4 (coding_tools_group_default)", hint: "\u7FA4\u804A\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u9ED8\u8BA4\u5305\u542B\u5DE5\u7A0B\u4E0E\u7EC8\u7AEF\u5DE5\u5177 (\u9ED8\u8BA4\u5173\u95ED\uFF0C\u5B89\u5168\u63A8\u8350)", checked: Boolean(draft.coding_tools_group_default ?? false), disabled: saving, overridden: model.isOverridden('coding_tools_group_default'), onReset: () => onResetField('coding_tools_group_default'), onChange: (checked) => onFieldChange('coding_tools_group_default', checked) }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: "\u7FA4\u804A Coding \u5DE5\u5177\u4F8B\u5916\u8986\u76D6" }), _jsx("button", { type: "button", className: `napcat-security-add-group-coding-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u7FA4\u804A\u5DE5\u5177\u4F8B\u5916", disabled: isAddingGroupCodingOverride, onClick: () => {
                                    setIsAddingGroupCodingOverride(true);
                                    setNewGroupCodingOverrideId('');
                                    setNewGroupCodingOverrideEnabled(false);
                                }, children: _jsx(IconPlus, { size: 12 }) })] }), isAddingGroupCodingOverride && (_jsxs("div", { style: {
                            padding: '8px 10px',
                            border: '1px solid var(--dsw-alias-border-l2)',
                            borderRadius: '8px',
                            background: 'var(--dsw-alias-bg-layer-2)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                        }, children: [_jsx("input", { type: "text", placeholder: "\u7FA4\u53F7 (\u5982: 8000000001)", value: newGroupCodingOverrideId, onChange: (e) => setNewGroupCodingOverrideId(e.target.value), className: fieldStyle.input, style: { flex: 1, height: '30px', fontSize: '12px' }, autoFocus: true }), _jsxs("select", { value: newGroupCodingOverrideEnabled ? 'true' : 'false', onChange: (e) => setNewGroupCodingOverrideEnabled(e.target.value === 'true'), className: fieldStyle.input, style: { width: '90px', height: '30px', fontSize: '12px', flexShrink: 0 }, children: [_jsx("option", { value: "true", children: "\u5F00\u542F" }), _jsx("option", { value: "false", children: "\u5173\u95ED" })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexShrink: 0 }, children: [_jsx("button", { type: "button", className: cardStyle.discard, style: { height: '30px', padding: '0 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            setIsAddingGroupCodingOverride(false);
                                            setNewGroupCodingOverrideId('');
                                        }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, style: { height: '30px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            const id = newGroupCodingOverrideId.trim();
                                            if (!id)
                                                return;
                                            const list = [...(draft.coding_tools_overrides || [])];
                                            const existingIdx = list.findIndex((i) => i.id === id && i.type === 'group');
                                            const item = { id, type: 'group', enabled: newGroupCodingOverrideEnabled };
                                            if (existingIdx >= 0) {
                                                list[existingIdx] = item;
                                            }
                                            else {
                                                list.push(item);
                                            }
                                            onFieldChange('coding_tools_overrides', list);
                                            setIsAddingGroupCodingOverride(false);
                                            setNewGroupCodingOverrideId('');
                                        }, children: "\u4FDD\u5B58" })] })] })), ((draft.coding_tools_overrides || []).filter((i) => i.type === 'group')).length > 0 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' }, children: (draft.coding_tools_overrides || [])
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
                            }, children: [_jsxs("div", { children: [_jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: item.id }), _jsx("span", { style: { marginLeft: '8px', color: item.enabled ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-error)' }, children: item.enabled ? '已开启' : '已关闭' })] }), _jsx("button", { type: "button", className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u79FB\u9664\u5DE5\u5177\u4F8B\u5916", onClick: () => {
                                        const list = (draft.coding_tools_overrides || []).filter((i) => !(i.id === item.id && i.type === 'group'));
                                        onFieldChange('coding_tools_overrides', list);
                                    }, children: _jsx(IconTrash, { size: 12 }) })] }, item.id + '-group-' + idx))) })) : !isAddingGroupCodingOverride ? (_jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' }, children: "\u6682\u65E0\u7FA4\u804A Coding \u5DE5\u5177\u4F8B\u5916" })) : null] })] }));
}
//# sourceMappingURL=CodingToolsSection.js.map