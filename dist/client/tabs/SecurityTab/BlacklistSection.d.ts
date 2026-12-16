import React from 'react';
import type { BridgePluginConfig } from '../../../types/index.js';
export interface BlacklistSectionProps {
    draft: Partial<BridgePluginConfig>;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
}
export declare function BlacklistSection(props: BlacklistSectionProps): React.JSX.Element;
