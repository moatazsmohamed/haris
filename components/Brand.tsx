export function Brand({ height = 30 }: { height?: number }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element -- local brand artwork with intentional intrinsic sizing.
        <img
            src="/brand/haris-horizontal.png"
            alt="حارس"
            height={height}
            style={{ height, width: 'auto', display: 'block' }}
        />
    );
}

export function BrandTile({ size = 30 }: { size?: number }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element -- local brand artwork with intentional intrinsic sizing.
        <img
            src="/brand/haris-app-icon.png"
            alt=""
            width={size}
            height={size}
            style={{ width: size, height: size, borderRadius: 8, display: 'block' }}
        />
    );
}

export function BrandLockup({ size = 30, light = false }: { size?: number; light?: boolean }) {
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <BrandTile size={size} />
            <span style={{ fontWeight: 600, fontSize: size * 0.62, color: light ? '#fff' : 'var(--forest)' }}>حارس</span>
        </span>
    );
}
