// The left side holds what reads the view, such as the scale bar
export default function BottomBar({ children }: { children?: React.ReactNode }) {
    return (
    <div className="viewportBottom flex">
        <div>
            {children}
        </div>
        <img src="MultiVizLogo.png" alt="" />
    </div>)
}
