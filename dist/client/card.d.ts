import React from 'react';
import type { BridgePluginConfig } from '../types/index.js';
import { SETTINGS_TABS, type SettingsTabId, type TabItem, type CardController, type CardProps, type SettingsSectionProps } from './types.js';
export { DEFAULT_BASE_CONFIG, SETTINGS_TABS, type SettingsTabId, type TabItem, type CardController, type CardProps, type SettingsSectionProps };
declare const DEFAULT_BASE_CONFIG: Partial<BridgePluginConfig>;
export declare function NapCatSettingsCard(props: CardProps): React.JSX.Element;
export declare function NapCatSettingsSection(props: SettingsSectionProps): React.JSX.Element;
