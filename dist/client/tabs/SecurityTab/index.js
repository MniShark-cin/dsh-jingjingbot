import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cardStyle } from '../../card-styles.js';
import { BlacklistSection } from './BlacklistSection.js';
import { SessionPermissionSection } from './SessionPermissionSection.js';
import { CodingToolsSection } from './CodingToolsSection.js';
export function SecurityTab(props) {
    const { active, draft, model, saving, onFieldChange, onResetField } = props;
    return (_jsxs("div", { id: "napcat-tabpanel-security", "data-testid": "napcat-tabpanel-security", role: "tabpanel", "aria-labelledby": "napcat-tab-security", hidden: !active, className: [
            cardStyle.tabPanel,
            !active ? cardStyle.tabPanelHidden : '',
        ].filter(Boolean).join(' '), style: !active ? { display: 'none' } : undefined, children: [_jsx(BlacklistSection, { draft: draft, onFieldChange: onFieldChange }), _jsx(SessionPermissionSection, { draft: draft, saving: saving, onFieldChange: onFieldChange }), _jsx(CodingToolsSection, { draft: draft, model: model, saving: saving, onFieldChange: onFieldChange, onResetField: onResetField })] }));
}
export { BlacklistSection, SessionPermissionSection, CodingToolsSection };
//# sourceMappingURL=index.js.map