import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const ROUTE_NAMES = {
  'financial-year': 'Financial Year',
  subdivisions: 'Business Units',
  'work-orders': 'Work Orders',
  agreements: 'Agreements',
  billing: 'Billing',
  'fmd-sd': 'FMD / SD Custody',
};

export default function Breadcrumbs() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  return (
    <nav className="flex items-center gap-1.5 text-xs text-ink-muted min-w-0" aria-label="Breadcrumb">
      <Link
        to="/work-orders"
        className="hover:text-ink transition-colors shrink-0 hidden sm:inline font-medium text-ink-secondary"
      >
        TenderFlow ERP
      </Link>

      {pathnames.length === 0 ? (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-ink-faint shrink-0 hidden sm:block" />
          <span className="font-semibold text-ink truncate">Work Orders</span>
        </>
      ) : (
        pathnames.map((segment, index) => {
          const isLast = index === pathnames.length - 1;
          const displayName = ROUTE_NAMES[segment] || segment.replace(/-/g, ' ');

          return (
            <React.Fragment key={segment}>
              <ChevronRight className="h-3.5 w-3.5 text-ink-faint shrink-0 hidden sm:block" />
              {isLast ? (
                <span
                  className="font-semibold text-ink capitalize truncate max-w-[180px] sm:max-w-none"
                  title={displayName}
                >
                  {displayName}
                </span>
              ) : (
                <Link
                  to={`/${pathnames.slice(0, index + 1).join('/')}`}
                  className="hover:text-ink transition-colors capitalize truncate max-w-[120px] sm:max-w-none"
                  title={displayName}
                >
                  {displayName}
                </Link>
              )}
            </React.Fragment>
          );
        })
      )}
    </nav>
  );
}
