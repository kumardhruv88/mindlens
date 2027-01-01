export const sessionRisk = (s) => (s.messages.some((m) => m.risk === 'active') ? 'active' : s.messages.some((m) => m.risk === 'passive') ? 'passive' : 'none');
export const RISK_LABEL = { active: 'Crisis language', passive: 'Possible risk', none: 'No risk language found' };
