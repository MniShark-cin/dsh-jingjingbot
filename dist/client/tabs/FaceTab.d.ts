import React from 'react';
import type { BridgePluginConfig } from '../../types/index.js';
import type { NapCatFormModel } from '../model.js';
export interface FaceItem {
    id: string;
    tags: string[];
    mood?: string;
    format: string;
    preview_url: string;
    use_count?: number;
}
export interface PendingUpload {
    file: File;
    previewUrl: string;
    base64Data: string;
    format: string;
}
export interface FaceTabProps {
    active: boolean;
    draft: Partial<BridgePluginConfig>;
    model: NapCatFormModel;
    saving: boolean;
    onFieldChange: (key: keyof BridgePluginConfig, val: any) => void;
    onResetField: (key: keyof BridgePluginConfig) => void;
    onError?: (msg: string | null) => void;
}
export declare function FaceTab(props: FaceTabProps): React.JSX.Element;
