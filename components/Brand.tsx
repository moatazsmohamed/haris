import { IconShield } from './icons';

export function Brand({ light = false }: { light?: boolean }) {
    return (
        <span className="brand" style={light ? { color: '#fff' } : undefined}>
            <IconShield size={22} />
            <span>حارس</span>
        </span>
    );
}
