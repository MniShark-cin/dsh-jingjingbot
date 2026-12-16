import React from 'react';
import type { BridgePluginConfig } from '../../types/index.js';
import type { NapCatFormModel } from '../model.js';
export interface MemoryTabProps {
    active: boolean;
    draft: Partial<BridgePluginConfig>;
    model: NapCatFormModel;
    saving: boolean;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
    onResetField: (key: keyof BridgePluginConfig) => void;
}
export declare function MemoryTab(props: MemoryTabProps): React.JSX.Element;
