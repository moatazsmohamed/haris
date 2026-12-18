export default function Loading() {
    return (
        <div className="shell" aria-busy="true" aria-label="بنتحمّل">
            <aside className="sidebar" />
            <div className="main">
                <div className="skeleton" style={{ height: 30, width: 220, marginBottom: 18 }} />
                <div className="stats">
                    {[0, 1, 2].map((item) => (
                        <div key={item} className="skeleton" style={{ height: 82 }} />
                    ))}
                </div>
                <div className="grid grid-2">
                    {[0, 1, 2, 3].map((item) => (
                        <div key={item} className="skeleton" style={{ height: 190 }} />
                    ))}
                </div>
            </div>
        </div>
    );
}
