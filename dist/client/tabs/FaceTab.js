import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef, useCallback } from 'react';
import { SwitchField, ValueField } from '../fields.js';
import { cardStyle, fieldStyle, faceStyle } from '../card-styles.js';
import { IconUpload, IconEdit, IconTrash, IconBan } from '../icons.js';
import { parseStringToArray } from '../utils.js';
export function FaceTab(props) {
    const { active, draft, model, saving, onFieldChange, onResetField, onError } = props;
    const fileInputRef = useRef(null);
    const [faces, setFaces] = useState([]);
    const [facesLoading, setFacesLoading] = useState(false);
    const [pendingUpload, setPendingUpload] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadTags, setUploadTags] = useState('');
    const [uploadMood, setUploadMood] = useState('');
    const [editingFaceId, setEditingFaceId] = useState(null);
    const [editingTags, setEditingTags] = useState('');
    const [editingMood, setEditingMood] = useState('');
    const loadFaces = useCallback(async () => {
        setFacesLoading(true);
        try {
            const res = await fetch('/plugins/dsh-napcat-bridge/faces');
            if (!res.ok)
                return;
            const data = await res.json();
            if (data?.ok && Array.isArray(data.faces)) {
                setFaces(data.faces);
            }
        }
        catch {
            // 离线或加载静默
        }
        finally {
            setFacesLoading(false);
        }
    }, []);
    useEffect(() => {
        if (active) {
            void loadFaces();
        }
    }, [active, loadFaces]);
    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result;
            if (result) {
                setPendingUpload({
                    file,
                    previewUrl: result,
                    base64Data: result,
                    format: ext,
                });
            }
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };
    const submitPendingUpload = async () => {
        if (!pendingUpload)
            return;
        setUploading(true);
        onError?.(null);
        try {
            const parsedTags = parseStringToArray(uploadTags);
            const res = await fetch('/plugins/dsh-napcat-bridge/faces', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    data: pendingUpload.base64Data,
                    format: pendingUpload.format,
                    tags: parsedTags,
                    mood: uploadMood.trim() || undefined,
                }),
            });
            const data = await res.json();
            if (!res.ok || !data?.ok) {
                throw new Error(data?.error || '上传表情包失败');
            }
            setPendingUpload(null);
            setUploadTags('');
            setUploadMood('');
            void loadFaces();
        }
        catch (err) {
            onError?.(err?.message || '上传表情失败');
        }
        finally {
            setUploading(false);
        }
    };
    const handleDeleteFace = async (id) => {
        try {
            const res = await fetch('/plugins/dsh-napcat-bridge/faces/delete', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            const data = await res.json();
            if (data?.ok) {
                void loadFaces();
            }
        }
        catch { }
    };
    const handleSaveEditFace = async (id) => {
        try {
            const parsedTags = parseStringToArray(editingTags);
            const res = await fetch('/plugins/dsh-napcat-bridge/faces/edit', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    id,
                    tags: parsedTags,
                    mood: editingMood.trim() || undefined,
                }),
            });
            const data = await res.json();
            if (data?.ok) {
                setEditingFaceId(null);
                void loadFaces();
            }
        }
        catch { }
    };
    return (_jsxs("div", { id: "napcat-tabpanel-face", "data-testid": "napcat-tabpanel-face", role: "tabpanel", "aria-labelledby": "napcat-tab-face", hidden: !active, className: [
            cardStyle.tabPanel,
            !active ? cardStyle.tabPanelHidden : '',
        ].filter(Boolean).join(' '), style: !active ? { display: 'none' } : undefined, children: [_jsx(SwitchField, { id: "napcat-face-enabled", label: "\u88C5\u8F7D\u8868\u60C5\u5305\u5DE5\u5177\u96C6 (face_enabled)", hint: "\u63A7\u5236\u65B0\u5EFA\u4F1A\u8BDD\u662F\u5426\u5728\u9884\u8BBE\u4E2D\u5305\u542B\u8868\u60C5\u5305\u5DE5\u5177\u96C6\uFF0C\u4FDD\u5B58\u540E\u5BF9\u540E\u7EED\u65B0\u4F1A\u8BDD\u751F\u6548", checked: Boolean(draft.face_enabled), disabled: saving, overridden: model.isOverridden('face_enabled'), onReset: () => onResetField('face_enabled'), onChange: (checked) => onFieldChange('face_enabled', checked) }), draft.face_enabled && (_jsxs(_Fragment, { children: [_jsx(ValueField, { id: "napcat-face-store-max", label: "\u8868\u60C5\u5E93\u5BB9\u91CF\u4E0A\u9650 (face_store_max)", hint: "\u672C\u5730\u8868\u60C5\u5E93\u6700\u591A\u4FDD\u5B58\u591A\u5C11\u5F20\u53EF\u7528\u8868\u60C5\uFF08\u9ED8\u8BA4 100 \u5F20\uFF09", placeholder: "100", numeric: true, value: String(draft.face_store_max ?? 100), disabled: saving, overridden: model.isOverridden('face_store_max'), onReset: () => onResetField('face_store_max'), onChange: (val) => onFieldChange('face_store_max', parseInt(val, 10) || 100) }), _jsxs("div", { className: fieldStyle.field, children: [_jsxs("div", { className: fieldStyle.head, children: [_jsx("label", { htmlFor: "napcat-face-evict-policy", className: fieldStyle.label, children: "\u6EE1\u989D\u6DD8\u6C70\u7B56\u7565 (face_evict_policy)" }), model.isOverridden('face_evict_policy') && (_jsxs("div", { className: fieldStyle.badges, children: [_jsx("span", { className: fieldStyle.badge, children: "\u5DF2\u81EA\u5B9A\u4E49" }), _jsx("button", { type: "button", className: fieldStyle.reset, onClick: () => onResetField('face_evict_policy'), children: "\u91CD\u7F6E" })] }))] }), _jsxs("select", { id: "napcat-face-evict-policy", className: fieldStyle.input, disabled: saving, value: draft.face_evict_policy || 'reject', onChange: (e) => onFieldChange('face_evict_policy', e.target.value), children: [_jsx("option", { value: "reject", children: "\u62D2\u7EDD\u65B0\u589E (reject) - \u6EE1\u989D\u540E\u505C\u6B62\u6536\u5F55\uFF0C\u4E0D\u5220\u65E7\u8868\u60C5" }), _jsx("option", { value: "evict_lru", children: "\u6DD8\u6C70\u6700\u4E45\u672A\u7528 (evict_lru) - \u6EE1\u989D\u540E\u81EA\u52A8\u6DD8\u6C70\u6700\u4E45\u672A\u4F7F\u7528\u7684\u8868\u60C5" })] }), _jsx("p", { className: fieldStyle.hint, children: "\u8FBE\u5230\u5BB9\u91CF\u4E0A\u9650\u540E\u7684\u884C\u4E3A\u7B56\u7565\u3002\u6DD8\u6C70\u7684\u8868\u60C5\u5728\u786C\u76D8\u4E0A\u4FDD\u7559 7 \u5929\u540E\u6094\u671F\u3002" })] }), _jsx(ValueField, { id: "napcat-face-store-dir", label: "\u8868\u60C5\u5E93\u5B58\u50A8\u76EE\u5F55 (face_store_dir)", hint: "\u672C\u5730\u8868\u60C5\u56FE\u7247\u539F\u56FE\u843D\u76D8\u5B58\u50A8\u76EE\u5F55 (\u9ED8\u8BA4 .dsh/JINGJINGbot/faces)", placeholder: ".dsh/JINGJINGbot/faces", value: draft.face_store_dir || '.dsh/JINGJINGbot/faces', disabled: saving, overridden: model.isOverridden('face_store_dir'), onReset: () => onResetField('face_store_dir'), onChange: (val) => onFieldChange('face_store_dir', val) }), _jsx("input", { ref: fileInputRef, type: "file", accept: "image/*", style: { display: 'none' }, onChange: handleFileSelect }), _jsxs("div", { className: `napcat-face-upload-bar ${faceStyle.uploadBar}`, children: [_jsxs("button", { type: "button", className: `napcat-face-upload-btn ${cardStyle.discard}`, onClick: () => fileInputRef.current?.click(), style: { display: 'inline-flex', alignItems: 'center', gap: '6px' }, children: [_jsx(IconUpload, { size: 14 }), _jsx("span", { children: "\u4E0A\u4F20\u8868\u60C5" })] }), _jsx("span", { className: fieldStyle.hint, style: { margin: 0 }, children: "\u652F\u6301 PNG / JPG / GIF / WEBP \u683C\u5F0F\uFF08\u9009\u62E9\u56FE\u7247\u540E\u5F39\u51FA\u786E\u8BA4\u4E0E\u6253\u6807\u5F39\u7A97\uFF0C\u514D\u5F3A\u5236\u6253\u6807\uFF09" })] }), _jsxs("div", { className: `napcat-face-gallery ${faceStyle.gallery}`, children: [_jsxs("div", { className: faceStyle.galleryHead, children: [_jsxs("h4", { className: faceStyle.galleryTitle, children: ["\u5DF2\u6536\u5F55\u8868\u60C5\u5305\u8D44\u4EA7 (", faces.length, ")"] }), _jsx("p", { className: faceStyle.gallerySub, children: "\u514D\u4EBA\u5DE5\u5BA1\u6279 \u00B7 \u5373\u5077\u5373\u7528 \u00B7 \u70B9\u51FB\u94C5\u7B14\u56FE\u6807\u53EF\u76F4\u63A5\u4E8C\u6B21\u7F16\u8F91\u6807\u7B7E \u00B7 \u6DD8\u6C70\u8868\u60C5\u4FDD\u7559 7 \u5929\u540E\u6094\u671F" })] }), faces.length === 0 ? (_jsxs("div", { className: `napcat-face-empty ${faceStyle.empty}`, children: [_jsx(IconBan, { size: 36 }), _jsx("p", { className: faceStyle.emptyText, children: facesLoading ? '正在加载表情库...' : '暂未收录表情包，点击上方「上传表情」即可添加' })] })) : (_jsx("div", { className: `napcat-face-grid ${faceStyle.grid}`, children: faces.map((f) => (_jsxs("div", { className: faceStyle.card, children: [_jsx("div", { className: faceStyle.cardPreview, children: _jsx("img", { src: f.preview_url, className: faceStyle.cardImg, alt: f.id }) }), _jsx("div", { className: faceStyle.cardTitle, title: f.tags.join(', ') || f.id, children: f.tags.length > 0 ? f.tags.join(', ') : f.id }), _jsxs("div", { className: faceStyle.cardActions, children: [_jsx("button", { type: "button", className: `napcat-face-edit-btn ${faceStyle.actionBtn}`, title: "\u7F16\u8F91\u8868\u60C5\u6807\u7B7E\u4E0E\u60C5\u7EEA", onClick: () => {
                                                        if (editingFaceId === f.id) {
                                                            setEditingFaceId(null);
                                                        }
                                                        else {
                                                            setEditingFaceId(f.id);
                                                            setEditingTags(f.tags.join(', '));
                                                            setEditingMood(f.mood || '');
                                                        }
                                                    }, children: _jsx(IconEdit, { size: 12 }) }), _jsx("button", { type: "button", className: `napcat-face-delete-btn ${faceStyle.actionBtn} ${faceStyle.actionDelete}`, title: "\u5220\u9664\u8868\u60C5\u5305 (\u4FDD\u7559 7 \u5929\u540E\u6094\u671F)", onClick: () => handleDeleteFace(f.id), children: _jsx(IconTrash, { size: 12 }) })] }), editingFaceId === f.id && (_jsxs("div", { className: `napcat-face-inline-editor ${faceStyle.inlineEditor}`, children: [_jsx("input", { type: "text", className: fieldStyle.input, value: editingTags, onChange: (e) => setEditingTags(e.target.value), placeholder: "\u65B0\u6807\u7B7E (\u9017\u53F7\u5206\u9694)", style: {
                                                        height: '24px',
                                                        fontSize: '11px',
                                                        padding: '2px 6px',
                                                        width: '100%',
                                                        boxSizing: 'border-box',
                                                    } }), _jsx("input", { type: "text", className: fieldStyle.input, value: editingMood, onChange: (e) => setEditingMood(e.target.value), placeholder: "\u65B0\u60C5\u7EEA (\u9009\u586B)", style: {
                                                        height: '24px',
                                                        fontSize: '11px',
                                                        padding: '2px 6px',
                                                        width: '100%',
                                                        boxSizing: 'border-box',
                                                    } }), _jsxs("div", { style: { display: 'flex', gap: '4px', marginTop: '2px' }, children: [_jsx("button", { type: "button", className: `napcat-face-save-edit-btn ${cardStyle.save}`, onClick: () => handleSaveEditFace(f.id), style: {
                                                                flex: 1,
                                                                height: '24px',
                                                                padding: '0 4px',
                                                                fontSize: '11px',
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                            }, children: "\u4FDD\u5B58" }), _jsx("button", { type: "button", className: cardStyle.discard, onClick: () => setEditingFaceId(null), style: {
                                                                height: '24px',
                                                                padding: '0 6px',
                                                                fontSize: '11px',
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                            }, children: "\u53D6\u6D88" })] })] }))] }, f.id))) }))] }), pendingUpload && (_jsx("div", { className: faceStyle.modalOverlay, onClick: () => setPendingUpload(null), children: _jsxs("div", { className: faceStyle.modalPanel, onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: faceStyle.modalHead, children: [_jsx("h3", { className: faceStyle.modalTitle, children: "\u4E0A\u4F20\u65B0\u8868\u60C5\u5305" }), _jsx("button", { type: "button", className: faceStyle.modalClose, onClick: () => setPendingUpload(null), title: "\u5173\u95ED", children: "\u2715" })] }), _jsx("div", { className: faceStyle.modalBody, children: _jsx("div", { className: faceStyle.modalPreviewBox, children: _jsx("img", { src: pendingUpload.previewUrl, className: faceStyle.modalPreviewImg, alt: "\u8868\u60C5\u5927\u56FE\u9884\u89C8" }) }) }), _jsxs("div", { className: faceStyle.modalFooterRow, children: [_jsx("input", { type: "text", className: fieldStyle.input, placeholder: "\u6807\u7B7E (\u9009\u586B\uFF0C\u9017\u53F7\u5206\u9694\uFF0C\u5982: \u732B\u732B, \u53F9\u6C14)", value: uploadTags, onChange: (e) => setUploadTags(e.target.value), style: { flex: 1, minWidth: '120px', height: '32px', fontSize: '12px' } }), _jsx("input", { type: "text", className: fieldStyle.input, placeholder: "\u60C5\u7EEA (\u9009\u586B)", value: uploadMood, onChange: (e) => setUploadMood(e.target.value), style: { width: '80px', flexShrink: 0, height: '32px', fontSize: '12px' } }), _jsx("button", { type: "button", className: cardStyle.discard, onClick: () => setPendingUpload(null), style: { height: '32px', padding: '0 12px', fontSize: '12px', whiteSpace: 'nowrap', flexShrink: 0 }, children: "\u53D6\u6D88" }), _jsx("button", { type: "button", className: `napcat-face-modal-submit-btn ${cardStyle.save}`, onClick: submitPendingUpload, disabled: uploading, style: { height: '32px', padding: '0 14px', fontSize: '12px', whiteSpace: 'nowrap', flexShrink: 0 }, children: uploading ? '上传中...' : '提交表情' })] })] }) }))] }))] }));
}
//# sourceMappingURL=FaceTab.js.map