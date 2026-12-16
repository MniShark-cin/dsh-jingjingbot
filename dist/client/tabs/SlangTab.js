import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useCallback } from 'react';
import { SwitchField, ValueField } from '../fields.js';
import { cardStyle, fieldStyle, faceStyle } from '../card-styles.js';
import { IconPlus, IconEdit, IconTrash } from '../icons.js';
export function SlangTab(props) {
    const { active, draft, model, saving, onFieldChange, onResetField, onError } = props;
    const [slangEntries, setSlangEntries] = useState([]);
    const [slangTotal, setSlangTotal] = useState(0);
    const [slangLoading, setSlangLoading] = useState(false);
    const [editingSlangTerm, setEditingSlangTerm] = useState(null);
    const [editingSlangNewTerm, setEditingSlangNewTerm] = useState('');
    const [editingSlangTags, setEditingSlangTags] = useState('');
    const [editingSlangDef, setEditingSlangDef] = useState('');
    const [editingSlangEx, setEditingSlangEx] = useState('');
    const [isAddingSlang, setIsAddingSlang] = useState(false);
    const [newSlangTerm, setNewSlangTerm] = useState('');
    const [newSlangTags, setNewSlangTags] = useState('');
    const [newSlangDef, setNewSlangDef] = useState('');
    const [newSlangEx, setNewSlangEx] = useState('');
    const [addingSlangLoading, setAddingSlangLoading] = useState(false);
    const loadSlang = useCallback(async () => {
        setSlangLoading(true);
        try {
            const res = await fetch('/plugins/dsh-napcat-bridge/slang');
            if (!res.ok)
                return;
            const data = await res.json();
            if (data?.ok && Array.isArray(data.entries)) {
                setSlangEntries(data.entries);
                setSlangTotal(data.total !== undefined ? data.total : data.entries.length);
            }
        }
        catch {
            // 离线或加载静默
        }
        finally {
            setSlangLoading(false);
        }
    }, []);
    useEffect(() => {
        if (active) {
            void loadSlang();
        }
    }, [active, loadSlang]);
    const handleDeleteSlang = async (term) => {
        try {
            const res = await fetch('/plugins/dsh-napcat-bridge/slang/delete', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ term }),
            });
            if (res.ok) {
                void loadSlang();
            }
        }
        catch { }
    };
    const handleSaveEditSlang = async (term) => {
        try {
            const res = await fetch('/plugins/dsh-napcat-bridge/slang/edit', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    term,
                    new_term: editingSlangNewTerm.trim() || undefined,
                    tags: editingSlangTags.trim() || undefined,
                    definition: editingSlangDef.trim() || undefined,
                    example: editingSlangEx.trim() || undefined,
                }),
            });
            if (res.ok) {
                setEditingSlangTerm(null);
                void loadSlang();
            }
        }
        catch { }
    };
    const handleAddSlangSubmit = async () => {
        if (!newSlangTerm.trim()) {
            onError?.('词条名称不能为空');
            return;
        }
        if (!newSlangTags.trim()) {
            onError?.('词条标签（简要概述）不能为空');
            return;
        }
        if (!newSlangDef.trim()) {
            onError?.('核心释义不能为空');
            return;
        }
        if (!newSlangEx.trim()) {
            onError?.('典型例句不能为空');
            return;
        }
        setAddingSlangLoading(true);
        try {
            const res = await fetch('/plugins/dsh-napcat-bridge/slang', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    term: newSlangTerm.trim(),
                    tags: newSlangTags.trim(),
                    definition: newSlangDef.trim(),
                    example: newSlangEx.trim(),
                }),
            });
            const data = await res.json();
            if (res.ok && data?.ok) {
                setIsAddingSlang(false);
                setNewSlangTerm('');
                setNewSlangTags('');
                setNewSlangDef('');
                setNewSlangEx('');
                void loadSlang();
            }
            else {
                onError?.(data?.error || '添加黑话词条失败');
            }
        }
        catch (err) {
            onError?.(err?.message || '添加黑话词条失败');
        }
        finally {
            setAddingSlangLoading(false);
        }
    };
    return (_jsxs("div", { id: "napcat-tabpanel-slang", "data-testid": "napcat-tabpanel-slang", role: "tabpanel", "aria-labelledby": "napcat-tab-slang", hidden: !active, className: [
            cardStyle.tabPanel,
            !active ? cardStyle.tabPanelHidden : '',
        ].filter(Boolean).join(' '), style: !active ? { display: 'none' } : undefined, children: [_jsx(SwitchField, { id: "napcat-slang-enabled", label: "\u88C5\u8F7D\u9ED1\u8BDD\u5B66\u4E60\u5957\u4EF6 (slang_enabled)", hint: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u5728\u9884\u8BBE\u4E2D\u5305\u542B\u9ED1\u8BDD\u5B66\u4E60\u5DE5\u5177\u96C6\u4E0E\u52A8\u6001\u4E0A\u4E0B\u6587\uFF0C\u4FDD\u5B58\u540E\u5BF9\u540E\u7EED\u65B0\u4F1A\u8BDD\u751F\u6548", checked: Boolean(draft.slang_enabled ?? true), disabled: saving, overridden: model.isOverridden('slang_enabled'), onReset: () => onResetField('slang_enabled'), onChange: (checked) => onFieldChange('slang_enabled', checked) }), (draft.slang_enabled ?? true) && (_jsxs(_Fragment, { children: [_jsx(ValueField, { id: "napcat-slang-max-entries", label: "\u9ED1\u8BDD\u6761\u6570\u5BB9\u91CF\u4E0A\u9650 (slang_max_entries)", hint: "\u9ED1\u8BDD\u77E5\u8BC6\u5E93\u6700\u5927\u5141\u8BB8\u6536\u5F55\u6761\u6570 (\u9ED8\u8BA4 300 \u6761)", placeholder: "300", numeric: true, value: String(draft.slang_max_entries ?? 300), disabled: saving, overridden: model.isOverridden('slang_max_entries'), onReset: () => onResetField('slang_max_entries'), onChange: (val) => onFieldChange('slang_max_entries', parseInt(val, 10) || 300) }), _jsxs("div", { className: fieldStyle.field, children: [_jsxs("div", { className: fieldStyle.head, children: [_jsx("label", { htmlFor: "napcat-slang-evict-policy", className: fieldStyle.label, children: "\u6EE1\u989D\u6DD8\u6C70\u7B56\u7565 (slang_evict_policy)" }), model.isOverridden('slang_evict_policy') && (_jsxs("div", { className: fieldStyle.badges, children: [_jsx("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }), _jsx("button", { type: "button", className: fieldStyle.reset, onClick: () => onResetField('slang_evict_policy'), children: "\u91CD\u7F6E" })] }))] }), _jsxs("select", { id: "napcat-slang-evict-policy", className: fieldStyle.input, disabled: saving, value: draft.slang_evict_policy || 'reject', onChange: (e) => onFieldChange('slang_evict_policy', e.target.value), children: [_jsx("option", { value: "reject", children: "\u62D2\u7EDD\u65B0\u589E (reject) - \u6EE1\u989D\u540E\u505C\u6B62\u6536\u5F55\uFF0C\u63D0\u793A\u624B\u52A8\u6E05\u7406" }), _jsx("option", { value: "evict_lru", children: "\u6DD8\u6C70\u67E5\u9605\u6700\u5C11\u8BCD\u6761 (evict_lru) - \u6EE1\u989D\u540E\u6839\u636E\u6A21\u578B\u67E5\u8BE2\u6B21\u6570\u81EA\u52A8\u6DD8\u6C70\u6700\u51B7\u95E8\u8BCD\u6761" })] }), _jsx("p", { className: fieldStyle.hint, children: "\u8FBE\u5230\u6761\u6570\u4E0A\u9650\u540E\u7684\u884C\u4E3A\u7B56\u7565\u3002\u6DD8\u6C70\u4F9D\u636E\u4E3A\u6A21\u578B\u8C03\u7528\u5DE5\u5177\u67E5\u8BE2\u9ED1\u8BDD\u7684\u6B21\u6570\u4E0E\u6D3B\u8DC3\u5EA6\u3002" })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0 8px', borderTop: '1px solid var(--dsw-alias-border-l2)', fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' }, children: [_jsxs("div", { children: ["\u5BB9\u91CF\u72B6\u6001: ", _jsx("strong", { style: { color: 'var(--dsw-alias-label-primary)' }, children: slangTotal }), " / ", draft.slang_max_entries ?? 300, " \u6761 (\u7B56\u7565: ", draft.slang_evict_policy || 'reject', ")"] }), _jsx("div", { style: { display: 'flex', alignItems: 'center', gap: '8px' }, children: _jsx("button", { type: "button", className: `napcat-slang-add-btn ${faceStyle.actionBtn}`, title: "\u6DFB\u52A0\u9ED1\u8BDD\u8BCD\u6761", disabled: isAddingSlang, onClick: () => {
                                        setIsAddingSlang(true);
                                        setNewSlangTerm('');
                                        setNewSlangTags('');
                                        setNewSlangDef('');
                                        setNewSlangEx('');
                                    }, children: _jsx(IconPlus, { size: 12 }) }) })] }), slangLoading ? (_jsx("div", { className: faceStyle.empty, children: _jsx("p", { className: faceStyle.emptyText, children: "\u6B63\u5728\u52A0\u8F7D\u9ED1\u8BDD\u5E93..." }) })) : slangEntries.length === 0 && !isAddingSlang ? (_jsx("div", { className: faceStyle.empty, children: _jsx("p", { className: faceStyle.emptyText, children: "\u6682\u65E0\u5DF2\u6536\u5F55\u9ED1\u8BDD\u8BCD\u6761\uFF0C\u804A\u5929\u4E2D Agent \u4F1A\u81EA\u52A8\u5B66\u4E60\u6216\u53EF\u624B\u52A8\u901A\u8FC7 record_slang \u5DE5\u5177\u6DFB\u52A0\u3002" }) })) : (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }, children: [isAddingSlang && (_jsx("div", { style: {
                                    padding: '10px 12px',
                                    border: '1px solid var(--dsw-alias-border-l2)',
                                    borderRadius: '8px',
                                    background: 'var(--dsw-alias-bg-layer-2)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px',
                                }, children: _jsxs("div", { className: faceStyle.inlineEditor, children: [_jsx("input", { type: "text", value: newSlangTerm, onChange: (e) => setNewSlangTerm(e.target.value), placeholder: "\u8BCD\u6761\u540D\u79F0\uFF08\u5FC5\u586B\uFF0C\u5982\uFF1A\u5F00\u9999\u69DF\u3001\u7262\u5927\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' }, autoFocus: true }), _jsx("input", { type: "text", value: newSlangTags, onChange: (e) => setNewSlangTags(e.target.value), placeholder: "\u7B80\u8981\u6982\u8FF0\u6807\u7B7E\uFF08\u5FC5\u586B\uFF0C\u5982\uFF1A\u63D0\u524D\u5E86\u795D\u3001\u53CD\u8F6C\u88AB\u6253\u8138\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsx("input", { type: "text", value: newSlangDef, onChange: (e) => setNewSlangDef(e.target.value), placeholder: "\u6838\u5FC3\u91CA\u4E49\uFF08\u5FC5\u586B\uFF0C\u4E00\u4E24\u53E5\u8BDD\u6982\u62EC\u672C\u8D28\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsx("input", { type: "text", value: newSlangEx, onChange: (e) => setNewSlangEx(e.target.value), placeholder: "\u5178\u578B\u4F8B\u53E5\uFF08\u5FC5\u586B\uFF0C\u5982\uFF1A\u4F18\u52BF\u5F88\u5927\uFF0C\u4F46\u5148\u522B\u5F00\u9999\u69DF\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsxs("div", { style: { display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '4px' }, children: [_jsx("button", { type: "button", className: cardStyle.discard, onClick: () => {
                                                        setIsAddingSlang(false);
                                                        setNewSlangTerm('');
                                                        setNewSlangDef('');
                                                        setNewSlangEx('');
                                                    }, style: { height: '24px', padding: '0 8px', fontSize: '11px' }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: `napcat-slang-save-add-btn ${cardStyle.save}`, disabled: addingSlangLoading, onClick: handleAddSlangSubmit, style: { height: '24px', padding: '0 10px', fontSize: '11px' }, children: addingSlangLoading ? '保存中...' : '保存' })] })] }) })), slangEntries.map((item) => {
                                const isEditing = editingSlangTerm === item.term;
                                return (_jsxs("div", { style: {
                                        padding: '10px 12px',
                                        border: '1px solid var(--dsw-alias-border-l2)',
                                        borderRadius: '8px',
                                        background: 'var(--dsw-alias-bg-layer-2)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '6px',
                                    }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsx("div", { style: { fontWeight: 600, color: 'var(--dsw-alias-label-primary)', fontSize: '13px' }, children: item.term }), _jsxs("div", { style: { display: 'flex', gap: '4px' }, children: [_jsx("button", { type: "button", className: `napcat-slang-edit-btn ${faceStyle.actionBtn}`, title: "\u7F16\u8F91\u8BCD\u6761", onClick: () => {
                                                                if (isEditing) {
                                                                    setEditingSlangTerm(null);
                                                                }
                                                                else {
                                                                    setEditingSlangTerm(item.term);
                                                                    setEditingSlangNewTerm(item.term);
                                                                    setEditingSlangTags(item.tags || '');
                                                                    setEditingSlangDef(item.definition);
                                                                    setEditingSlangEx(item.example || '');
                                                                }
                                                            }, children: _jsx(IconEdit, { size: 12 }) }), _jsx("button", { type: "button", className: `napcat-slang-delete-btn ${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u5220\u9664\u8BCD\u6761", onClick: () => handleDeleteSlang(item.term), children: _jsx(IconTrash, { size: 12 }) })] })] }), !isEditing ? (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }, children: [item.tags && (_jsxs("span", { style: { fontSize: '11px', background: 'var(--dsw-alias-bg-layer-3)', padding: '2px 6px', borderRadius: '4px', color: 'var(--dsw-alias-label-primary)' }, children: ["\uD83C\uDFF7\uFE0F ", item.tags] })), item.query_count !== undefined && item.query_count > 0 && (_jsxs("span", { style: { fontSize: '10px', color: 'var(--dsw-alias-label-tertiary)', marginLeft: 'auto' }, children: ["\u67E5\u9605 ", item.query_count, " \u6B21"] }))] }), _jsx("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.5 }, children: item.definition }), item.example && (_jsxs("div", { style: { fontSize: '11px', color: 'var(--dsw-alias-label-tertiary)', fontStyle: 'italic' }, children: ["\u4F8B\uFF1A", item.example] }))] })) : (_jsxs("div", { className: faceStyle.inlineEditor, children: [_jsx("input", { type: "text", value: editingSlangNewTerm, onChange: (e) => setEditingSlangNewTerm(e.target.value), placeholder: "\u8BCD\u6761\u540D\u79F0\uFF08\u5FC5\u586B\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsx("input", { type: "text", value: editingSlangTags, onChange: (e) => setEditingSlangTags(e.target.value), placeholder: "\u7B80\u8981\u6982\u8FF0\u6807\u7B7E\uFF08\u5FC5\u586B\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsx("input", { type: "text", value: editingSlangDef, onChange: (e) => setEditingSlangDef(e.target.value), placeholder: "\u6838\u5FC3\u91CA\u4E49\uFF08\u5FC5\u586B\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsx("input", { type: "text", value: editingSlangEx, onChange: (e) => setEditingSlangEx(e.target.value), placeholder: "\u5178\u578B\u4F8B\u53E5\uFF08\u5FC5\u586B\uFF09", className: fieldStyle.input, style: { height: '28px', fontSize: '12px', padding: '0 8px' } }), _jsxs("div", { style: { display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '4px' }, children: [_jsx("button", { type: "button", className: cardStyle.discard, onClick: () => setEditingSlangTerm(null), style: { height: '24px', padding: '0 8px', fontSize: '11px' }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: cardStyle.save, onClick: () => handleSaveEditSlang(item.term), style: { height: '24px', padding: '0 10px', fontSize: '11px' }, children: "\u4FDD\u5B58" })] })] }))] }, item.term));
                            })] }))] }))] }));
}
//# sourceMappingURL=SlangTab.js.map