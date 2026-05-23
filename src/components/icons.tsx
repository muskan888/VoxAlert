"use client";
import React from "react";

const Icon = ({ d, size = 18, stroke = "currentColor", fill = "none" }: { d: React.ReactNode; size?: number; stroke?: string; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

export const ICON = {
  dashboard: <Icon d={<><rect x="3" y="3" width="7" height="9" rx="1.2"/><rect x="14" y="3" width="7" height="5" rx="1.2"/><rect x="14" y="12" width="7" height="9" rx="1.2"/><rect x="3" y="16" width="7" height="5" rx="1.2"/></>} />,
  themes: <Icon d={<><path d="M4 6h16M4 12h16M4 18h10"/></>} />,
  alerts: <Icon d={<><path d="M6 8a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/></>} />,
  integrations: <Icon d={<><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6h7M6 8.5v7M18 8.5v7M8.5 18h7"/></>} />,
  reports: <Icon d={<><path d="M4 4h12l4 4v12a0 0 0 0 1 0 0H4Z"/><path d="M8 13h8M8 17h5M8 9h4"/></>} />,
  settings: <Icon d={<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></>} />,
  search: <Icon d={<><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></>} />,
  arrowUp: <Icon size={14} d={<path d="M12 19V5m0 0-6 6m6-6 6 6"/>} />,
  arrowDown: <Icon size={14} d={<path d="M12 5v14m0 0 6-6m-6 6-6-6"/>} />,
  arrowRight: <Icon size={14} d={<path d="M5 12h14m0 0-6-6m6 6-6 6"/>} />,
  chevDown: <Icon size={14} d={<path d="m6 9 6 6 6-6"/>} />,
  chevRight: <Icon size={14} d={<path d="m9 6 6 6-6 6"/>} />,
  plus: <Icon d={<path d="M12 5v14M5 12h14"/>} />,
  close: <Icon d={<path d="M6 6l12 12M18 6 6 18"/>} />,
  check: <Icon d={<path d="M5 13l4 4L19 7"/>} />,
  sparkle: <Icon d={<path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8M5.6 18.4l2.8-2.8m7.2-7.2 2.8-2.8"/>} />,
  filter: <Icon d={<path d="M4 5h16l-6 8v6l-4-2v-4Z"/>} />,
  calendar: <Icon d={<><rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 9h18M8 3v4m8-4v4"/></>} />,
  bell: <Icon d={<><path d="M6 8a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/></>} />,
  message: <Icon d={<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.8-5.2A8 8 0 1 1 21 12Z"/>} />,
  user: <Icon d={<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>} />,
  external: <Icon size={14} d={<><path d="M14 4h6v6"/><path d="M10 14 20 4"/><path d="M20 14v6H4V4h6"/></>} />,
  copy: <Icon size={14} d={<><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></>} />,
  more: <Icon d={<><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>} />,
  flag: <Icon d={<path d="M5 21V4m0 0h10l-2 4 2 4H5"/>} />,
  send: <Icon size={14} d={<path d="M4 12 21 4l-7 17-3-8-7-1Z"/>} />,
  actions: <Icon d={<><path d="M13 2 3 14h9l-1 8 10-12h-9Z"/></>} />,
};
