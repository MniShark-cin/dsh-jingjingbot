/**
 * dsh-napcat-bridge Client WebUI Plugin Entry Point
 * Injects NapCat settings card into the DSH Web UI settings.section extension slot.
 */
import { NapCatSettingsSection, NapCatSettingsCard } from './card.js';
export declare const name = "dsh-napcat-bridge";
export declare const inject: string[];
export declare function apply(ctx: any): void;
export { NapCatSettingsSection, NapCatSettingsCard };
