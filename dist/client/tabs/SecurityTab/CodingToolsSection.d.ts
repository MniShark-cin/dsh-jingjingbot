import React from 'react';
import type { BridgePluginConfig } from '../../../types/index.js';
import type { NapCatFormModel } from '../../model.js';
export interface CodingToolsSectionProps {
    draft: Partial<BridgePluginConfig>;
    model: NapCatFormModel;
    saving: boolean;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
    onResetField: (key: keyof BridgePluginConfig) => void;
}
export declare function CodingToolsSection(props: CodingToolsSectionProps): React.JSX.Element;
