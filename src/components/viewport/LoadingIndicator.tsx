import { useProgress } from "@react-three/drei";
import { useTranslation } from "react-i18next";

// Shown while three.js loaders are fetching models. useProgress counts files, not bytes, and each
// model is a single .glb, so a percentage would only ever jump from 0 to 100: the spinner has none.
export default function LoadingIndicator() {
    const { t } = useTranslation();
    const active = useProgress(state => state.active);

    if (!active) return null;

    return (
        <div className="loading-indicator" role="status" aria-live="polite">
            <span className="loading-spinner" aria-hidden="true"></span>
            {t("viewport.loading")}
        </div>
    );
}
