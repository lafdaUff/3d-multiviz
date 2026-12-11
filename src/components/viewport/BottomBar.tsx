export default function BottomBar({ children }: { children?: React.ReactNode }) {
    return (
    <div className="viewportBottom flex">
        <div>
            {children}
        </div>
        <img src="MultiVizLogo.png" alt="" />
    </div>)
}
