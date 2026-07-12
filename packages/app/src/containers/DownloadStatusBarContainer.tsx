import { DownloadStatusBar } from "@fretwork/ui";
import { useNavigate } from "react-router-dom";
import { useDownload } from "../download/DownloadProvider";

/** The bottom-right download status widget — shown while downloads are in flight or failed, click →
 *  the Downloads page. Mounted at the app root (outside the router) beside the MiniPlayer. */
export const DownloadStatusBarContainer = () => {
  const navigate = useNavigate();
  const { visible, active, failed } = useDownload();
  if (!visible) return null;
  return (
    <DownloadStatusBar
      active={active}
      failed={failed}
      onOpen={() => navigate("/downloads")}
    />
  );
};
