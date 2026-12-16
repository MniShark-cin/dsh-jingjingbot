import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { cardStyle, fieldStyle, faceStyle } from '../../card-styles.js';
import { IconPlus, IconTrash } from '../../icons.js';
export function BlacklistSection(props) {
    const { draft, onFieldChange } = props;
    const [isAddingPrivateBlacklist, setIsAddingPrivateBlacklist] = useState(false);
    const [newPrivateBlacklistId, setNewPrivateBlacklistId] = useState('');
    const [isAddingGroupBlacklist, setIsAddingGroupBlacklist] = useState(false);
    const [newGroupBlacklistId, setNewGroupBlacklistId] = useState('');
    return (_jsxs("div", { style: { padding: '8px 0 12px' }, children: [_jsx("h4", { style: { margin: '4px 0 6px', fontSize: '14px', fontWeight: 600, color: 'var(--dsw-alias-label-primary)' }, children: "\u53D1\u8A00\u9ED1\u540D\u5355" }), _jsx("p", { className: fieldStyle.hint, style: { margin: '0 0 12px' }, children: "\u88AB\u62C9\u9ED1\u7684\u79C1\u804A\u7528\u6237\u6216\u7FA4\u804A\uFF0C\u6D88\u606F\u6B63\u5E38\u5165\u5E93\u8BB0\u5F55\u4F9B\u5F52\u6863\u5BA1\u8BA1\uFF0C\u4F46\u6C38\u8FDC\u963B\u65AD\u5524\u9192\u4E0E\u6240\u6709\u56DE\u590D\uFF08\u7BA1\u7406\u5458\u4EA6\u4E0D\u8C41\u514D\uFF09\u3002" }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: "\u79C1\u804A\u9ED1\u540D\u5355" }), _jsx("button", { type: "button", className: `napcat-security-add-private-blacklist-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u79C1\u804A\u9ED1\u540D\u5355", disabled: isAddingPrivateBlacklist, onClick: () => {
                                    setIsAddingPrivateBlacklist(true);
                                    setNewPrivateBlacklistId('');
                                }, children: _jsx(IconPlus, { size: 12 }) })] }), isAddingPrivateBlacklist && (_jsxs("div", { style: {
                            padding: '8px 10px',
                            border: '1px solid var(--dsw-alias-border-l2)',
                            borderRadius: '8px',
                            background: 'var(--dsw-alias-bg-layer-2)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                        }, children: [_jsx("input", { type: "text", placeholder: "QQ \u53F7 (\u5982: 1000000003)", value: newPrivateBlacklistId, onChange: (e) => setNewPrivateBlacklistId(e.target.value), className: fieldStyle.input, style: { flex: 1, height: '30px', fontSize: '12px' }, autoFocus: true }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexShrink: 0 }, children: [_jsx("button", { type: "button", className: cardStyle.discard, style: { height: '30px', padding: '0 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            setIsAddingPrivateBlacklist(false);
                                            setNewPrivateBlacklistId('');
                                        }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, style: { height: '30px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            const id = newPrivateBlacklistId.trim();
                                            if (!id)
                                                return;
                                            const list = [...(draft.private_blacklist || [])];
                                            if (!list.some((item) => (typeof item === 'string' ? item : item.id) === id)) {
                                                list.push({ id });
                                                onFieldChange('private_blacklist', list);
                                            }
                                            setIsAddingPrivateBlacklist(false);
                                            setNewPrivateBlacklistId('');
                                        }, children: "\u4FDD\u5B58" })] })] })), (draft.private_blacklist || []).length > 0 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' }, children: (draft.private_blacklist || []).map((item, idx) => {
                            const id = typeof item === 'string' ? item : item.id;
                            return (_jsxs("div", { style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '8px 10px',
                                    border: '1px solid var(--dsw-alias-border-l2)',
                                    borderRadius: '8px',
                                    background: 'var(--dsw-alias-bg-layer-2)',
                                    fontSize: '12px',
                                }, children: [_jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: id }), _jsx("button", { type: "button", className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u79FB\u9664\u9ED1\u540D\u5355", onClick: () => {
                                            const list = (draft.private_blacklist || []).filter((i) => (typeof i === 'string' ? i : i.id) !== id);
                                            onFieldChange('private_blacklist', list);
                                        }, children: _jsx(IconTrash, { size: 12 }) })] }, id + '-' + idx));
                        }) })) : !isAddingPrivateBlacklist ? (_jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' }, children: "\u6682\u65E0\u79C1\u804A\u9ED1\u540D\u5355" })) : null] }), _jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontSize: '13px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: "\u7FA4\u804A\u9ED1\u540D\u5355" }), _jsx("button", { type: "button", className: `napcat-security-add-group-blacklist-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u7FA4\u804A\u9ED1\u540D\u5355", disabled: isAddingGroupBlacklist, onClick: () => {
                                    setIsAddingGroupBlacklist(true);
                                    setNewGroupBlacklistId('');
                                }, children: _jsx(IconPlus, { size: 12 }) })] }), isAddingGroupBlacklist && (_jsxs("div", { style: {
                            padding: '8px 10px',
                            border: '1px solid var(--dsw-alias-border-l2)',
                            borderRadius: '8px',
                            background: 'var(--dsw-alias-bg-layer-2)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                        }, children: [_jsx("input", { type: "text", placeholder: "\u7FA4\u53F7 (\u5982: 8000000001)", value: newGroupBlacklistId, onChange: (e) => setNewGroupBlacklistId(e.target.value), className: fieldStyle.input, style: { flex: 1, height: '30px', fontSize: '12px' }, autoFocus: true }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto', flexShrink: 0 }, children: [_jsx("button", { type: "button", className: cardStyle.discard, style: { height: '30px', padding: '0 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            setIsAddingGroupBlacklist(false);
                                            setNewGroupBlacklistId('');
                                        }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, style: { height: '30px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }, onClick: () => {
                                            const id = newGroupBlacklistId.trim();
                                            if (!id)
                                                return;
                                            const list = [...(draft.group_blacklist || [])];
                                            if (!list.some((item) => (typeof item === 'string' ? item : item.id) === id)) {
                                                list.push({ id });
                                                onFieldChange('group_blacklist', list);
                                            }
                                            setIsAddingGroupBlacklist(false);
                                            setNewGroupBlacklistId('');
                                        }, children: "\u4FDD\u5B58" })] })] })), (draft.group_blacklist || []).length > 0 ? (_jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' }, children: (draft.group_blacklist || []).map((item, idx) => {
                            const id = typeof item === 'string' ? item : item.id;
                            return (_jsxs("div", { style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '8px 10px',
                                    border: '1px solid var(--dsw-alias-border-l2)',
                                    borderRadius: '8px',
                                    background: 'var(--dsw-alias-bg-layer-2)',
                                    fontSize: '12px',
                                }, children: [_jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: id }), _jsx("button", { type: "button", className: `${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u79FB\u9664\u9ED1\u540D\u5355", onClick: () => {
                                            const list = (draft.group_blacklist || []).filter((i) => (typeof i === 'string' ? i : i.id) !== id);
                                            onFieldChange('group_blacklist', list);
                                        }, children: _jsx(IconTrash, { size: 12 }) })] }, id + '-' + idx));
                        }) })) : !isAddingGroupBlacklist ? (_jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' }, children: "\u6682\u65E0\u7FA4\u804A\u9ED1\u540D\u5355" })) : null] })] }));
}
//# sourceMappingURL=BlacklistSection.js.map