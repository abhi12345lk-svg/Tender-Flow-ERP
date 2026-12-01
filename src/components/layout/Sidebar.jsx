import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarRange,
  FileSpreadsheet,
  FileSignature,
  Receipt,
  Building2,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const WORKSPACE_ITEMS = [
  {
    name: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    end: true,
  },
];

// Core Business Modules ordered logically along the Works & Contract Lifecycle
const MODULE_ITEMS = [
  {
    name: 'Financial Year',
    path: '/financial-year',
    icon: CalendarRange,
    badgeKey: 'financialYears',
  },
  {
    name: 'Business Units',
    path: '/subdivisions',
    icon: Building2,
    badgeKey: 'subdivisions',
  },
  {
    name: 'Work Orders',
    path: '/work-orders',
    icon: FileSpreadsheet,
    badgeKey: 'workOrders',
  },
  {
    name: 'Agreements',
    path: '/agreements',
    icon: FileSignature,
    badgeKey: 'agreements',
  },
  {
    name: 'Billing',
    path: '/billing',
    icon: Receipt,
    badgeKey: 'billingList',
  },
  {
    name: 'FMD / SD',
    path: '/fmd-sd',
    icon: ShieldCheck,
    badgeKey: 'fmdList',
  },
];

function BrandMark() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-white shadow-hairline">
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="16" height="3.2" rx="1.2" fill="#FFFFFF" />
        <rect x="4" y="10.4" width="11.5" height="3.2" rx="1.2" fill="#60A5FA" />
        <rect x="4" y="15.8" width="8" height="3.2" rx="1.2" fill="#FFFFFF" />
        <circle cx="17.2" cy="17.4" r="2.2" fill="#3B82F6" />
      </svg>
    </div>
  );
}

export default function Sidebar({ collapsed, onToggle, onNavigate }) {
  const context = useApp();

  const handleNavClick = () => {
    if (onNavigate) {
      onNavigate();
    }
  };

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const count = item.badgeKey ? context[item.badgeKey]?.length || 0 : null;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.end}
        onClick={handleNavClick}
        title={collapsed ? (count !== null ? `${item.name} (${count})` : item.name) : undefined}
        className={({ isActive }) =>
          `group relative flex items-center rounded-lg transition-all duration-150 ${
            collapsed ? 'justify-center h-9 w-full' : 'gap-2.5 px-2.5 py-2 text-[13px]'
          } ${
            isActive
              ? 'bg-cobalt-50/90 text-cobalt-700 font-semibold border border-cobalt-200/80 shadow-hairline'
              : 'text-ink-secondary hover:bg-surface-hover hover:text-ink border border-transparent'
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && !collapsed && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-cobalt-600" />
            )}

            <Icon
              className={`h-4 w-4 shrink-0 stroke-[1.8] transition-colors ${
                isActive ? 'text-cobalt-600' : 'text-ink-muted group-hover:text-ink'
              }`}
            />

            {!collapsed && (
              <>
                <span className="truncate flex-1">{item.name}</span>
                {count !== null && (
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                      isActive
                        ? 'bg-white/90 text-cobalt-700 font-semibold'
                        : count > 0
                        ? 'text-ink-muted'
                        : 'text-ink-faint'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex flex-col bg-rail border-r border-hairline transition-[width] duration-200 ease-out ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`flex h-14 items-center border-b border-hairline shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <div
          className={`flex items-center gap-2.5 overflow-hidden ${
            collapsed ? 'justify-center cursor-pointer' : ''
          }`}
          onClick={collapsed ? onToggle : undefined}
          title={collapsed ? 'Expand sidebar' : undefined}
        >
          <BrandMark />

          {!collapsed && (
            <div className="truncate">
              <span className="block text-[13.5px] font-semibold tracking-tight text-ink leading-none">
                TenderFlow <span className="text-cobalt-600 font-semibold">ERP</span>
              </span>
              <span className="block text-[10.5px] text-ink-muted mt-1 leading-none">
                Works &amp; Contract Suite
              </span>
            </div>
          )}
        </div>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={onToggle}
          className="flex md:hidden h-8 w-8 items-center justify-center rounded-md text-ink-secondary hover:bg-surface-hover hover:text-ink transition-colors"
          aria-label="Close navigation drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Primary Navigation">
        <div className="space-y-0.5">
          {!collapsed && (
            <div className="px-2.5 pb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Overview
              </span>
            </div>
          )}
          {WORKSPACE_ITEMS.map(renderNavItem)}
        </div>

        <div className="space-y-0.5">
          {!collapsed && (
            <div className="px-2.5 pb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                ERP Modules
              </span>
            </div>
          )}
          {MODULE_ITEMS.map(renderNavItem)}
        </div>
      </nav>

      {/* Sidebar Footer: Active FY Context & Rail Toggle */}
      <div className="border-t border-hairline p-2.5 space-y-2 shrink-0 bg-surface-subtle/60">
        {!collapsed ? (
          <div className="px-2.5 py-1.5 rounded-md bg-surface border border-hairline flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
              <span className="text-ink-secondary font-medium truncate font-mono">
                FY {context.activeFY || '2024-2025'}
              </span>
            </div>
            <span className="font-mono text-[10px] text-ink-muted shrink-0">Offline Ready</span>
          </div>
        ) : (
          <div
            className="flex justify-center py-1"
            title={`Active FY ${context.activeFY || '2024-2025'} • Offline Ready`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
          </div>
        )}

        <button
          type="button"
          onClick={onToggle}
          className={`hidden md:flex w-full items-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors py-1.5 text-[12px] ${
            collapsed ? 'justify-center px-0' : 'gap-2 px-2.5'
          }`}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 stroke-[1.75]" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 stroke-[1.75]" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
