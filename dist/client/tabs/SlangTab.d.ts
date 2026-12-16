import React from 'react';
import type { BridgePluginConfig } from '../../types/index.js';
import type { NapCatFormModel } from '../model.js';
export interface SlangEntry {
    term: string;
    tags?: string;
    definition: string;
    example?: string;
    query_count?: number;
}
export interface SlangTabProps {
    active: boolean;
    draft: Partial<BridgePluginConfig>;
    model: NapCatFormModel;
    saving: boolean;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
    onResetField: (key: keyof BridgePluginConfig) => void;
    onError?: (msg: string | null) => void;
}
export declare function SlangTab(props: SlangTabProps): React.JSX.Element;
