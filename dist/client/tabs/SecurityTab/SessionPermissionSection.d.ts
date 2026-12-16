import React from 'react';
import type { BridgePluginConfig } from '../../../types/index.js';
export interface SessionPermissionSectionProps {
    draft: Partial<BridgePluginConfig>;
    saving: boolean;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
}
export declare function SessionPermissionSection(props: SessionPermissionSectionProps): React.JSX.Element;
