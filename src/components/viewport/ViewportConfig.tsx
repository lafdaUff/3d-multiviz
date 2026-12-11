import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    GRID_SIZES,
    type DimensionSettings,
    type GridSettings,
    type LengthUnit,
    type ReferenceKind,
    type ScaleSettings,
    type ViewportSettings,
} from "./viewportSettings";

// Each language is named in itself, so it can be found whatever language is active
const LANGUAGES = [
    { code: 'pt', label: 'Português' },
    { code: 'en', label: 'English' },
];

const UNITS: LengthUnit[] = ['cm', 'in'];
const REFERENCE_KINDS: ReferenceKind[] = ['card', 'coin', 'can'];
const DIMENSIONS: (keyof Omit<DimensionSettings, 'visible'>)[] = ['height', 'width', 'depth'];

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
    return (
        <button className="viewport-config-switch" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
            {label}
            <span className="switch-track" aria-hidden="true"></span>
        </button>
    );
}

interface ChoiceOption<T> {
    value: T;
    label: string;
    lang?: string;
}

// One choice among several, or with multiple, any number of them
function Choices<T extends string | number>({ label, options, isSelected, onSelect }: {
    label: string;
    options: ChoiceOption<T>[];
    isSelected: (value: T) => boolean;
    onSelect: (value: T) => void;
}) {
    return (
        <div className="mode-selector" role="group" aria-label={label}>
            {options.map(option => (
                <button
                    key={option.value}
                    lang={option.lang}
                    className={`mode-button${isSelected(option.value) ? ' selected' : ''}`}
                    aria-pressed={isSelected(option.value)}
                    onClick={() => onSelect(option.value)}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

interface ViewportConfigProps {
    settings: ViewportSettings;
    onChange: (settings: ViewportSettings) => void;
}

export default function ViewportConfig({ settings, onChange }: ViewportConfigProps) {
    const { t, i18n } = useTranslation();
    const [isOpen, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();

    const { grid, scale } = settings;
    const setGrid = (patch: Partial<GridSettings>) => onChange({ ...settings, grid: { ...grid, ...patch } });
    const setScale = (patch: Partial<ScaleSettings>) => onChange({ ...settings, scale: { ...scale, ...patch } });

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
                        <Switch label={t("advanced.showGrid")} checked={grid.visible} onChange={visible => setGrid({ visible })} />
                        {grid.visible && (
                            <div className="viewport-config-options">
                                <p className="viewport-config-label">{t("advanced.gridSize")}</p>
                                <Choices
                                    label={t("advanced.gridSize")}
                                    options={GRID_SIZES}
                                    isSelected={size => grid.size === size}
                                    onSelect={size => setGrid({ size })}
                                />
                            </div>
                        )}
                    </div>

                    <div className="viewport-config-section">
                        <p className="viewport-config-heading">{t("advanced.scale.title")}</p>

                        <div className="viewport-config-options">
                            <p className="viewport-config-label">{t("advanced.scale.unit")}</p>
                            <Choices
                                label={t("advanced.scale.unit")}
                                options={UNITS.map(unit => ({ value: unit, label: t(`units.${unit}`) }))}
                                isSelected={unit => scale.unit === unit}
                                onSelect={unit => setScale({ unit })}
                            />
                        </div>

                        <Switch label={t("advanced.scale.ruler")} checked={scale.ruler} onChange={ruler => setScale({ ruler })} />

                        <Switch
                            label={t("advanced.scale.dimensions")}
                            checked={scale.dimensions.visible}
                            onChange={visible => setScale({ dimensions: { ...scale.dimensions, visible } })}
                        />
                        {scale.dimensions.visible && (
                            <div className="viewport-config-options">
                                <Choices
                                    label={t("advanced.scale.dimensions")}
                                    options={DIMENSIONS.map(key => ({ value: key, label: t(`advanced.scale.${key}`) }))}
                                    isSelected={key => scale.dimensions[key]}
                                    onSelect={key => setScale({ dimensions: { ...scale.dimensions, [key]: !scale.dimensions[key] } })}
                                />
                            </div>
                        )}

                        <Switch
                            label={t("advanced.scale.reference")}
                            checked={scale.reference.visible}
                            onChange={visible => setScale({ reference: { ...scale.reference, visible } })}
                        />
                        {scale.reference.visible && (
                            <div className="viewport-config-options">
                                <Choices
                                    label={t("advanced.scale.reference")}
                                    options={REFERENCE_KINDS.map(kind => ({ value: kind, label: t(`advanced.scale.${kind}`) }))}
                                    isSelected={kind => scale.reference.kind === kind}
                                    onSelect={kind => setScale({ reference: { ...scale.reference, kind } })}
                                />
                            </div>
                        )}

                        <Switch label={t("advanced.scale.bar")} checked={scale.bar} onChange={bar => setScale({ bar })} />
                    </div>

                    <div className="viewport-config-section">
                        <p className="viewport-config-label">{t("advanced.language")}</p>
                        <Choices
                            label={t("advanced.language")}
                            options={LANGUAGES.map(({ code, label }) => ({ value: code, label, lang: code }))}
                            isSelected={code => i18n.language === code}
                            onSelect={code => i18n.changeLanguage(code)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
