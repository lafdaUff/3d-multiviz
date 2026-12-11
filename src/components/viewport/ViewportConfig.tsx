import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GRID_SIZES, type GridSettings } from "./gridSettings";

// Each language is named in itself, so it can be found whatever language is active
const LANGUAGES = [
    { code: 'pt', label: 'Português' },
    { code: 'en', label: 'English' },
];

interface ViewportConfigProps {
    grid: GridSettings;
    onGridChange: (grid: GridSettings) => void;
}

export default function ViewportConfig({ grid, onGridChange }: ViewportConfigProps) {
    const { t, i18n } = useTranslation();
    const [isOpen, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();

    useEffect(() => {
        if (!isOpen) return;

        function handlePointerDown(event: PointerEvent) {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key !== 'Escape') return;
            setOpen(false);
            toggleRef.current?.focus();
        }

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    return (
        <div className="viewport-config" ref={rootRef}>
            <button
                ref={toggleRef}
                className="viewportBtn viewport-config-toggle"
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-label={t("advanced.title")}
                title={t("advanced.title")}
                onClick={() => setOpen(open => !open)}
            >
                <i className="fa-solid fa-gear" aria-hidden="true"></i>
            </button>

            {isOpen && (
                <div className="viewport-config-panel" id={panelId}>
                    <p className="viewport-config-title">{t("advanced.title")}</p>

                    <div className="viewport-config-section">
                        <button
                            className="viewport-config-switch"
                            role="switch"
                            aria-checked={grid.visible}
                            onClick={() => onGridChange({ ...grid, visible: !grid.visible })}
                        >
                            {t("advanced.showGrid")}
                            <span className="switch-track" aria-hidden="true"></span>
                        </button>
                    </div>

                    <div className="viewport-config-section">
                        <p className="viewport-config-label">{t("advanced.gridSize")}</p>
                        <div className="mode-selector" role="group" aria-label={t("advanced.gridSize")}>
                            {GRID_SIZES.map(({ value, label }) => (
                                <button
                                    key={value}
                                    className={`mode-button${grid.size === value ? ' selected' : ''}`}
                                    aria-pressed={grid.size === value}
                                    disabled={!grid.visible}
                                    onClick={() => onGridChange({ ...grid, size: value })}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="viewport-config-section">
                        <p className="viewport-config-label">{t("advanced.language")}</p>
                        <div className="mode-selector" role="group" aria-label={t("advanced.language")}>
                            {LANGUAGES.map(({ code, label }) => (
                                <button
                                    key={code}
                                    lang={code}
                                    className={`mode-button${i18n.language === code ? ' selected' : ''}`}
                                    aria-pressed={i18n.language === code}
                                    onClick={() => i18n.changeLanguage(code)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
