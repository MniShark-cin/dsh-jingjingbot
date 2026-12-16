import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
export class SectionErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }
    componentDidCatch(error, info) {
        console.error('[dsh-napcat-bridge] Section render error:', error, info);
    }
    render() {
        if (this.state.hasError) {
            return (_jsxs("div", { style: { padding: '24px', color: '#ff6b6b' }, children: [_jsx("h3", { children: "QQ NapCat \u8BBE\u7F6E\u52A0\u8F7D\u5F02\u5E38" }), _jsx("pre", { style: { whiteSpace: 'pre-wrap', fontSize: '12px' }, children: this.state.error?.stack || this.state.error?.message || String(this.state.error) })] }));
        }
        return this.props.children;
    }
}
//# sourceMappingURL=error-boundary.js.map