import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import FolderIcon from "@mui/icons-material/FolderOutlined";
import {
  Box,
  Button,
  FormControlLabel,
  IconButton,
  Radio,
  Stack,
  Typography,
} from "@mui/material";
import type { FC } from "react";
import { useTranslation } from "react-i18next";

/** A library (songs) folder row. Exactly one folder is the default download target. */
export interface LibraryFolderItem {
  path: string;
  isDefault: boolean;
}

export interface LibraryFoldersProps {
  folders: LibraryFolderItem[];
  /** Open the native folder picker to add a folder. */
  onAdd: () => void;
  onRemove: (path: string) => void;
  /** Mark this folder as the default download target. */
  onSetDefault: (path: string) => void;
}

/** Presentational list of Clone Hero library folders — add via the OS picker, remove, and pick which
 *  one is the default download target (the radio). Props in, callbacks out; no IO. */
export const LibraryFolders: FC<LibraryFoldersProps> = ({
  folders,
  onAdd,
  onRemove,
  onSetDefault,
}) => {
  const { t } = useTranslation();
  return (
    <Stack spacing={1.5}>
      {folders.length === 0 ? (
        <Typography
          variant="body2"
          color="text.secondary"
        >
          {t("settings.library.empty")}
        </Typography>
      ) : (
        <Stack spacing={1}>
          {folders.map((folder) => (
            <Stack
              key={folder.path}
              direction="row"
              spacing={1}
              sx={{ alignItems: "center" }}
            >
              <FolderIcon color="action" />
              <Typography sx={{ flex: 1, minWidth: 0, wordBreak: "break-all" }}>
                {folder.path}
              </Typography>
              <FormControlLabel
                sx={{ flexShrink: 0, mr: 0 }}
                control={
                  <Radio
                    size="small"
                    checked={folder.isDefault}
                    onChange={() => onSetDefault(folder.path)}
                  />
                }
                label={t("settings.library.default")}
              />
              <IconButton
                size="small"
                aria-label={t("settings.remove")}
                onClick={() => onRemove(folder.path)}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      )}
      <Box>
        <Button
          variant="outlined"
          startIcon={<FolderIcon />}
          onClick={onAdd}
        >
          {t("settings.library.add")}
        </Button>
      </Box>
    </Stack>
  );
};
