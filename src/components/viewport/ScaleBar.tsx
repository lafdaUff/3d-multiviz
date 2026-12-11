export default function ScaleBar({ ref }: { ref: React.Ref<HTMLDivElement> }) {
    return (
        <div className="scale-bar" ref={ref} style={{ visibility: 'hidden' }}>
            <span className="scale-bar-label"></span>
            <span className="scale-bar-line"></span>
        </div>
    );
}
