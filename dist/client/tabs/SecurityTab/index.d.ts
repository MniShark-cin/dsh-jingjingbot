import React from 'react';
import { BlacklistSection } from './BlacklistSection.js';
import { SessionPermissionSection } from './SessionPermissionSection.js';
import { CodingToolsSection } from './CodingToolsSection.js';
import type { BridgePluginConfig } from '../../../types/index.js';
import type { NapCatFormModel } from '../../model.js';
export interface SecurityTabProps {
    active: boolean;
    draft: Partial<BridgePluginConfig>;
    model: NapCatFormModel;
    saving: boolean;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
    onResetField: (key: keyof BridgePluginConfig) => void;
}
export declare function SecurityTab(props: SecurityTabProps): React.JSX.Element;
export { BlacklistSection, SessionPermissionSection, CodingToolsSection };
