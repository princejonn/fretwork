import { DownloadStatusBar } from "@fretwork/ui";
import { useNavigate } from "react-router-dom";
import { useDownload } from "../download/DownloadProvider";

/** The bottom-right download status widget — shown while there's any un-cleared download history
 *  (in flight, failed, or completed), click → the Downloads page. Mounted at the app root (outside
 *  the router) beside the MiniPlayer. */
export const DownloadStatusBarContainer = () => {
  const navigate = useNavigate();
  const {
    snackbarVisible,
    snackbarActive,
    snackbarFailed,
    snackbarDone,
    dismissSnackbar,
  } = useDownload();
  if (!snackbarVisible) return null;
  return (
    <DownloadStatusBar
      active={snackbarActive}
      failed={snackbarFailed}
      done={snackbarDone}
      onOpen={() => navigate("/downloads")}
      onClose={dismissSnackbar}
    />
  );
};
