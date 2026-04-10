// src/components/pages/Docs/DocsComponents.jsx
import React from 'react';

export function Step({ num, title, children }) {
  return (
    <div className="doc-step">
      <div className="doc-step-num">{num}</div>
      <div className="doc-step-body">
        <h4 className="doc-step-title">{title}</h4>
        <div className="doc-step-content">{children}</div>
      </div>
    </div>
  );
}

export function Code({ children }) {
  return <code className="doc-code-block">{children}</code>;
}

export function Callout({ type = 'info', children }) {
  const icons = { info: 'ℹ️', tip: '💡', warning: '⚠️', success: '✅' };
  return (
    <div className={`doc-callout doc-callout-${type}`}>
      <span className="doc-callout-icon">{icons[type]}</span>
      <div>{children}</div>
    </div>
  );
}