// Map-style scale bar. Its length and text are written by useScaleBar, from inside the canvas,
// on every frame the camera changes, so it stays hidden until the first one
export default function ScaleBar({ ref }: { ref: React.Ref<HTMLDivElement> }) {
    return (
        <div className="scale-bar" ref={ref} style={{ visibility: 'hidden' }}>
            <span className="scale-bar-label"></span>
            <span className="scale-bar-line"></span>
        </div>
    );
}
