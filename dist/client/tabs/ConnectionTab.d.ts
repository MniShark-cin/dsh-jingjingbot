import React from 'react';
import type { BridgePluginConfig } from '../../types/index.js';
import type { NapCatFormModel } from '../model.js';
export interface ConnectionTabProps {
    active: boolean;
    draft: Partial<BridgePluginConfig>;
    model: NapCatFormModel;
    saving: boolean;
    hasSecret: boolean;
    adminsInput: string;
    aliasesInput: string;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
    onResetField: (key: keyof BridgePluginConfig) => void;
    onAdminsChange: (raw: string) => void;
    onAliasesChange: (raw: string) => void;
}
export declare function ConnectionTab(props: ConnectionTabProps): React.JSX.Element;
