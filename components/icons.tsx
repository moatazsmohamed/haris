import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...props }: IconProps) {
    return {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        'aria-hidden': true,
        ...props,
    };
}

export function IconShield(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M12 3l7 2.5v5.2c0 4.3-2.9 7.6-7 9.3-4.1-1.7-7-5-7-9.3V5.5L12 3z" />
            <path d="M9.2 12.1l2 2 3.6-3.9" />
        </svg>
    );
}

export function IconGrid(props: IconProps) {
    return (
        <svg {...base(props)}>
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
    );
}

export function IconPlus(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

export function IconGlobe(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M3.5 12h17M12 3.5c2.2 2.4 3.3 5.3 3.3 8.5S14.2 18.1 12 20.5c-2.2-2.4-3.3-5.3-3.3-8.5S9.8 5.9 12 3.5z" />
        </svg>
    );
}

export function IconClock(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 1.8" />
        </svg>
    );
}

export function IconAlert(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M12 4.5l8 14.5H4L12 4.5z" />
            <path d="M12 10v4M12 16.6v.1" />
        </svg>
    );
}

export function IconKey(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="8" cy="15.5" r="3.5" />
            <path d="M10.6 13l7-7M15.4 5.8l2.6 2.6M13 8.2l2.6 2.6" />
        </svg>
    );
}

export function IconSettings(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="3" />
            <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4L6 18M18 18l-1.6-1.6M7.6 7.6L6 6" />
        </svg>
    );
}

export function IconArrow(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
    );
}

export function IconCheck(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M5 12.5l4.5 4.5L19 7" />
        </svg>
    );
}

export function IconLock(props: IconProps) {
    return (
        <svg {...base(props)}>
            <rect x="4.5" y="10" width="15" height="10" rx="2" />
            <path d="M8 10V7.5a4 4 0 018 0V10" />
        </svg>
    );
}

export function IconCopy(props: IconProps) {
    return (
        <svg {...base(props)}>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M15 6.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7a2 2 0 002 2h.5" />
        </svg>
    );
}

export function IconChevron(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M6 9.5l6 6 6-6" />
        </svg>
    );
}

export function IconEye(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

export function IconEyeOff(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M4 4l16 16" />
            <path d="M9.9 6.1A9.8 9.8 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 01-3 3.9M6.3 7.5A17.4 17.4 0 002.5 12S6 18.5 12 18.5a9.7 9.7 0 004.2-.9" />
            <path d="M9.9 9.9a3 3 0 004.2 4.2" />
        </svg>
    );
}

export function IconDownload(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" />
            <path d="M5 19.5h14" />
        </svg>
    );
}

export function IconLogout(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M14 5.5H6.5a2 2 0 00-2 2v9a2 2 0 002 2H14" />
            <path d="M17 8.5l3.5 3.5L17 15.5M20 12h-8" />
        </svg>
    );
}

export function IconUser(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20c.6-3.4 3.4-5.5 7-5.5s6.4 2.1 7 5.5" />
        </svg>
    );
}

export function IconMail(props: IconProps) {
    return (
        <svg {...base(props)}>
            <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
            <path d="M4.5 7l7.5 5.5L19.5 7" />
        </svg>
    );
}

export function IconCheckCircle(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M8.3 12.3l2.5 2.5 4.9-5.2" />
        </svg>
    );
}

export function IconX(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M6 6l12 12M18 6L6 18" />
        </svg>
    );
}

export function IconRefresh(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M20 11a8 8 0 10-2.3 6.3" />
            <path d="M20 5v6h-6" />
        </svg>
    );
}

export function IconFileText(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M6 3.5h8l4 4v13H6z" />
            <path d="M14 3.5v4h4M9 12h6M9 15.5h6" />
        </svg>
    );
}
