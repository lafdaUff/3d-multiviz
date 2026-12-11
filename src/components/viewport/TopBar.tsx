import { useContext } from "react";
import ModeSelector from "./ModeSelector";
import ViewportConfig from "./ViewportConfig";
import { type ViewportSettings } from "./viewportSettings";
import ModeContext from "../../ModeContext";
import { useTranslation } from "react-i18next";
import { useDataFile } from "../../dev/useDataManager";

interface CollectionConfig {
  nome?: string;
  autoria?: string;
}

interface TopBarProps {
  toggleInfoScreen?: () => void;
  toggleLock: () => void;
  isCameraLocked?: boolean;
  settings: ViewportSettings;
  onSettingsChange: (settings: ViewportSettings) => void;
}

export default function TopBar({toggleInfoScreen, toggleLock, isCameraLocked, settings, onSettingsChange} : TopBarProps) {

  function handleFullscreen() {
    const viewport = document.getElementById('viewport');
    if (viewport) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        viewport.requestFullscreen();
      }
    }
  }
  const { t } = useTranslation();
  const { currentMode } = useContext(ModeContext);
  const { data: config } = useDataFile<CollectionConfig>('collectionconfig');

  return (
    <div className="viewportTop flex">
      <div className="viewportTitle">
            <h5 id="objectName">{config?.nome || t("collection.name")}</h5>
            <p id="objectDesc">{config?.autoria || t("collection.desc")}</p>
      </div>
      <div className="viewportInteraction flex">
        {currentMode === 'mode1' && <ViewportConfig settings={settings} onChange={onSettingsChange} />}
        <ModeSelector />
        <p id="help-mode-btn" className="viewportBtn" onClick={toggleInfoScreen}>
            <i className="fa-solid fa-circle-question"></i>
        </p>
        <p className="viewportBtn">
            <i id="fullscreenBtn" className="fa-solid fa-up-right-and-down-left-from-center" onClick={handleFullscreen}></i>
        </p>
      </div>
    </div>
  );
}
