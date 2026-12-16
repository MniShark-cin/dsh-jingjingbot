import React from 'react';
export interface ValueFieldProps {
    id: string;
    label: string;
    hint?: string;
    placeholder?: string;
    value: string;
    disabled?: boolean;
    numeric?: boolean;
    overridden?: boolean;
    onReset?: () => void;
    onChange: (value: string) => void;
}
export declare function ValueField(props: ValueFieldProps): React.JSX.Element;
export interface TextAreaFieldProps {
    id: string;
    label: string;
    hint?: string;
    placeholder?: string;
    value: string;
    disabled?: boolean;
    overridden?: boolean;
    onReset?: () => void;
    onChange: (value: string) => void;
}
export declare function TextAreaField(props: TextAreaFieldProps): React.JSX.Element;
export interface SwitchFieldProps {
    id: string;
    label: string;
    hint?: string;
    checked: boolean;
    disabled?: boolean;
    overridden?: boolean;
    onReset?: () => void;
    onChange: (checked: boolean) => void;
}
export declare function SwitchField(props: SwitchFieldProps): React.JSX.Element;
