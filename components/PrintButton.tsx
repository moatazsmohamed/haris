'use client';

import { IconDownload } from './icons';

export function PrintButton({ label = 'اطبع / PDF' }: { label?: string }) {
    return (
        <button type="button" className="btn btn-ghost no-print" onClick={() => window.print()}>
            <IconDownload size={16} />
            {label}
        </button>
    );
}
